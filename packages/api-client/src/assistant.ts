import { EventType, HttpAgent, PROTOCOL_VERSION, randomUUID } from "@ag-ui/client";
import type { AgentSubscriber, BaseEvent, Message, RunAgentInput, RunFinishedEvent, RunStartedEvent } from "@ag-ui/client";
import { Observable } from "rxjs";

export { parseAssistantResult } from "./assistant-result.js";

export const ASSISTANT_MESSAGE_LIMIT = 1_200;
const AGENT = "marketplace";
const HISTORY_ERROR = "Chưa thể mở lịch sử cuộc trò chuyện.";
const STREAM_ERROR = "Chưa thể nhận phản hồi. Bạn có thể thử gửi lại.";

function streamNotice(code?: string) {
  if (code === "AI_CANCELLED") return "Đã dừng trả lời.";
  if (code === "AI_TIMEOUT") return "Trợ lý phản hồi quá lâu. Hãy thử lại.";
  return STREAM_ERROR;
}

class MarketplaceAgent extends HttpAgent {
  protected override connect(input: RunAgentInput) {
    const stream = super.run(input);
    return new Observable<BaseEvent>((subscriber) => {
      let history: BaseEvent | undefined;
      let active = false;
      return stream.subscribe({
        next(event) {
          if (!active && event.type === EventType.MESSAGES_SNAPSHOT) {
            history = event;
            return;
          }
          subscriber.next(event);
          if (event.type === EventType.RUN_STARTED) {
            active = true;
            if (history) subscriber.next(history);
            history = undefined;
          }
        },
        error: (error: unknown) => subscriber.error(error),
        complete() {
          if (history) {
            // ReMarket sends a bare snapshot for idle threads. The AG-UI
            // reducer expects a run envelope even for read-only history.
            const { threadId, runId } = input;
            const start: RunStartedEvent = { type: EventType.RUN_STARTED, threadId, runId, protocolVersion: PROTOCOL_VERSION };
            const finish: RunFinishedEvent = { type: EventType.RUN_FINISHED, threadId, runId };
            subscriber.next(start);
            subscriber.next(history);
            subscriber.next(finish);
          }
          subscriber.complete();
        },
      });
    });
  }

  override run(input: RunAgentInput) {
    // The server reconstructs the trusted conversation. Only send the new question.
    return super.run({ ...input, messages: input.messages.slice(-1) });
  }
}

type ChatMessage = Extract<Message, { role: "assistant" | "user" | "tool" }> & { content: string };
function isChatMessage(message: Message): message is ChatMessage {
  return (message.role === "user" || message.role === "assistant" || message.role === "tool") &&
    typeof message.content === "string" && message.content.length > 0;
}

interface AssistantSnapshot {
  messages: ChatMessage[];
  draft: string;
  ready: boolean;
  busy: boolean;
  stoppable: boolean;
  stopping: boolean;
  notice: string;
  cancelled: boolean;
}

interface AssistantOptions {
  apiUrl: string;
  threadId: string;
  getHeaders: () => Promise<Record<string, string>>;
  fetcher?: (url: string, init: RequestInit) => Promise<Response>;
  drafts?: AssistantDrafts;
}

export type AssistantDrafts = Map<string, { text: string; retryRunId?: string }>;

interface Operation {
  abort: AbortController;
  runId?: string;
}

export function createAssistantConversation({ apiUrl, threadId, getHeaders, fetcher = (url, init) => fetch(url, init), drafts }: AssistantOptions) {
  const endpoint = `${apiUrl.replace(/\/$/, "")}/ai/copilotkit/agent/${AGENT}`;
  const savedDraft = drafts?.get(threadId);
  let snapshot: AssistantSnapshot = {
    messages: [], draft: savedDraft?.text ?? "", ready: false, busy: true, stoppable: false, stopping: false, notice: "", cancelled: false,
  };
  let messages: Message[] = [];
  let operation: Operation | undefined;
  let retryRunId = savedDraft?.retryRunId;
  const listeners = new Set<() => void>();

  function update(patch: Partial<AssistantSnapshot>) {
    if (patch.draft !== undefined) {
      if (patch.draft) drafts?.set(threadId, { text: patch.draft, retryRunId });
      else drafts?.delete(threadId);
    }
    snapshot = { ...snapshot, ...patch };
    listeners.forEach((notify) => notify());
  }

  function run(mode: "connect" | "run", question?: { text: string; runId: string }) {
    if (operation) return Promise.resolve(false);
    const current: Operation = { abort: new AbortController() };
    operation = current;
    const previous = messages;
    let historyReceived = false;
    let finished = false;
    let errorCode: string | undefined;
    const requestId = question?.runId ?? randomUUID();
    const agent = new MarketplaceAgent({
      url: `${endpoint}/${mode}`,
      agentId: AGENT,
      threadId,
      initialMessages: question ? [...previous, { id: question.runId, role: "user", content: question.text }] : [],
      fetch: async (url, init) => {
        const headers = await getHeaders();
        if (current.abort.signal.aborted) throw Object.assign(new Error("Request aborted"), { name: "AbortError" });
        return fetcher(url, { ...init, credentials: "omit", signal: current.abort.signal, headers: { ...init.headers, ...headers } });
      },
    });
    const subscriber: AgentSubscriber = {
      onMessagesSnapshotEvent: () => { historyReceived = true; },
      onMessagesChanged: ({ messages: next }) => {
        if (operation !== current) return;
        messages = [...next];
        update({ messages: messages.filter(isChatMessage) });
      },
      onRunStartedEvent: ({ event }) => {
        if (operation !== current || (mode === "connect" && event.runId === requestId)) return;
        current.runId = event.runId;
        update({ stoppable: true });
      },
      onRunFinishedEvent: ({ event }) => { finished = event.runId === (question?.runId ?? current.runId); },
      onRunErrorEvent: ({ event }) => { errorCode = event.code ?? "AI_STREAM_ERROR"; },
    };
    update({
      busy: true, notice: "", cancelled: false,
      ...(question ? { draft: "", messages: agent.messages.filter(isChatMessage) } : {}),
    });

    async function settle() {
      try {
        if (question) await agent.runAgent({ runId: requestId }, subscriber);
        else await agent.connectAgent({ runId: requestId }, subscriber);
      } catch {
        // The terminal event and snapshot determine whether the stream succeeded.
      }
      if (operation !== current) return false;
      operation = undefined;
      const status = { busy: false, stoppable: false, stopping: false };
      const cancelled = errorCode === "AI_CANCELLED";
      if (question) {
        if (finished) {
          retryRunId = undefined;
          messages = [...agent.messages];
          update({ ...status, messages: messages.filter(isChatMessage) });
          return true;
        }
        messages = previous;
        retryRunId = cancelled ? undefined : question.runId;
        update({ ...status, messages: messages.filter(isChatMessage), draft: question.text, notice: streamNotice(errorCode), cancelled });
      } else if (historyReceived) {
        const interrupted = current.runId && !finished;
        if (interrupted) {
          // Reconnect yielded optimistic messages for a turn that did not finish.
          // Reload the committed history before permitting another question.
          messages = previous;
        }
        update({ ...status, ready: !interrupted, messages: messages.filter(isChatMessage),
          notice: interrupted || errorCode ? streamNotice(errorCode) : "", cancelled });
      } else {
        messages = previous;
        update({ ...status, ready: false, messages: previous.filter(isChatMessage), notice: HISTORY_ERROR });
      }
      return false;
    }

    return settle();
  }

  return {
    getSnapshot: () => snapshot,
    subscribe: (notify: () => void) => {
      listeners.add(notify);
      return () => { listeners.delete(notify); };
    },
    connect: () => run("connect"),
    disconnect: () => {
      const current = operation;
      operation = undefined;
      current?.abort.abort();
    },
    setDraft: (draft: string) => {
      if (snapshot.draft.trim() !== draft.trim()) retryRunId = undefined;
      update({ draft });
    },
    send: () => {
      const text = snapshot.draft.trim();
      if (!snapshot.ready || operation || !text || text.length > ASSISTANT_MESSAGE_LIMIT) return Promise.resolve(false);
      return run("run", { text, runId: retryRunId ?? randomUUID() });
    },
    stop: async () => {
      const current = operation;
      if (!current?.runId || snapshot.stopping) return;
      update({ stopping: true });
      try {
        const headers = await getHeaders();
        if (operation !== current) return;
        const response = await fetcher(`${endpoint}/stop/${encodeURIComponent(threadId)}`, {
          method: "POST",
          credentials: "omit",
          signal: current.abort.signal,
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({ runId: current.runId }),
        });
        if (!response.ok || (await response.json() as { stopped?: unknown }).stopped !== true) {
          throw new Error("The active run could not be stopped");
        }
      } catch {
        if (operation === current) update({ stopping: false, notice: "Chưa thể dừng trả lời. Hãy thử lại." });
      }
    },
  };
}
