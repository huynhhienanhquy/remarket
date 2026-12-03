import { describe, expect, it, vi } from "vitest";
import { createAssistantConversation } from "./assistant.js";
import type { AssistantDrafts } from "./assistant.js";

const threadId = "6b73781e-2309-4fc0-8ff5-1aabecc3a93b";
const history = [{ id: "saved", role: "assistant", content: "Tin đã lưu" }];
const snapshot = { type: "MESSAGES_SNAPSHOT", messages: history };
const sse = (event: object) => `data: ${JSON.stringify(event)}\n\n`;
const headers = { "Content-Type": "text/event-stream" };
const stream = (...events: object[]) => new Response(events.map(sse).join(""), { headers });
const started = (runId: string) => ({ type: "RUN_STARTED", threadId, runId, protocolVersion: "1.0" });
const finished = (runId: string) => ({ type: "RUN_FINISHED", threadId, runId });

function request(init: RequestInit): { runId: string; messages: Array<{ id: string; role: string; content: string }> } {
  return JSON.parse(String(init.body));
}

function setup(fetcher: (url: string, init: RequestInit) => Promise<Response>, drafts?: AssistantDrafts) {
  return createAssistantConversation({
    apiUrl: "https://api.example.test/v1/",
    threadId,
    getHeaders: async () => ({ Authorization: "Bearer test" }),
    fetcher,
    drafts,
  });
}

describe("assistant conversation", () => {
  it("restores history, sends only the new question, and displays streamed text and tool results", async () => {
    const fetcher = vi.fn(async (url: string, init: RequestInit) => {
      expect(new Headers(init.headers).get("Authorization")).toBe("Bearer test");
      expect(init.credentials).toBe("omit");
      if (url.endsWith("/connect")) return stream(snapshot);
      expect(url).toBe("https://api.example.test/v1/ai/copilotkit/agent/marketplace/run");
      const { runId, messages } = request(init);
      expect(messages).toEqual([{ id: runId, role: "user", content: "Tìm bàn" }]);
      return stream(
        started(runId),
        { type: "TEXT_MESSAGE_START", messageId: "reply", role: "assistant" },
        { type: "TEXT_MESSAGE_CONTENT", messageId: "reply", delta: "Có " },
        { type: "TEXT_MESSAGE_CONTENT", messageId: "reply", delta: "kết quả" },
        { type: "TEXT_MESSAGE_END", messageId: "reply" },
        { type: "TOOL_CALL_START", toolCallId: "tool", toolCallName: "search_products", parentMessageId: "reply" },
        { type: "TOOL_CALL_ARGS", toolCallId: "tool", delta: "{}" },
        { type: "TOOL_CALL_END", toolCallId: "tool" },
        { type: "TOOL_CALL_RESULT", toolCallId: "tool", messageId: "result", role: "tool", content: '{"kind":"clarify","message":"Ở đâu?"}' },
        finished(runId),
      );
    });
    const conversation = setup(fetcher);
    await conversation.connect();
    expect(conversation.getSnapshot()).toMatchObject({ ready: true, busy: false, messages: history });
    conversation.setDraft("  Tìm bàn  ");
    await expect(conversation.send()).resolves.toBe(true);
    expect(conversation.getSnapshot()).toMatchObject({ ready: true, busy: false, draft: "" });
    expect(conversation.getSnapshot().messages.map(({ content }) => content)).toEqual([
      "Tin đã lưu", "Tìm bàn", "Có kết quả", '{"kind":"clarify","message":"Ở đâu?"}',
    ]);
  });

  it("keeps a failed turn's draft and run ID when reopening the conversation, and clears it after a replay", async () => {
    const runIds: string[] = [];
    const drafts: AssistantDrafts = new Map();
    const fetcher = async (url: string, init: RequestInit) => {
      if (url.endsWith("/connect")) return stream(snapshot);
      const { runId } = request(init);
      runIds.push(runId);
      return runIds.length === 1
        ? stream(started(runId), { type: "RUN_ERROR", code: "AI_TIMEOUT", message: "Timeout" })
        : stream(started(runId), {
            type: "MESSAGES_SNAPSHOT",
            messages: [...history, { id: "replayed", role: "assistant", content: "Đã lưu phản hồi" }],
          }, finished(runId));
    };
    const conversation = setup(fetcher, drafts);
    await conversation.connect();
    conversation.setDraft("Tìm ghế");
    await expect(conversation.send()).resolves.toBe(false);
    expect(conversation.getSnapshot()).toMatchObject({ draft: "Tìm ghế", messages: history, notice: "Trợ lý phản hồi quá lâu. Hãy thử lại." });
    conversation.disconnect();
    const reopened = setup(fetcher, drafts);
    await reopened.connect();
    expect(reopened.getSnapshot().draft).toBe("Tìm ghế");
    await expect(reopened.send()).resolves.toBe(true);
    expect(runIds).toHaveLength(2);
    expect(runIds[1]).toBe(runIds[0]);
    expect(reopened.getSnapshot().messages.at(-1)?.content).toBe("Đã lưu phản hồi");
    expect(drafts.has(threadId)).toBe(false);
  });

  it("rejoins an active turn after the server sends its history snapshot", async () => {
    const runId = "feca7652-473e-43ae-bd08-168b3ebe2f95";
    const conversation = setup(async () => stream(
      { type: "MESSAGES_SNAPSHOT", messages: [...history, { id: runId, role: "user", content: "Tìm ghế" }] },
      started(runId),
      { type: "TEXT_MESSAGE_START", messageId: "reply", role: "assistant" },
      { type: "TEXT_MESSAGE_CONTENT", messageId: "reply", delta: "Đang có hàng" },
      { type: "TEXT_MESSAGE_END", messageId: "reply" },
      finished(runId),
    ));
    await conversation.connect();
    expect(conversation.getSnapshot()).toMatchObject({ ready: true, stoppable: false, notice: "" });
    expect(conversation.getSnapshot().messages.map(({ content }) => content)).toEqual(["Tin đã lưu", "Tìm ghế", "Đang có hàng"]);
  });

  it("stops an active run with its ID and restores the draft after cancellation", async () => {
    let responseStream: ReadableStreamDefaultController<Uint8Array> | undefined;
    let activeId: string | undefined;
    const encoder = new TextEncoder();
    const conversation = setup(async (url, init) => {
      if (url.endsWith("/connect")) return stream(snapshot);
      if (url.endsWith("/run")) {
        const { runId } = request(init);
        activeId = runId;
        return new Response(new ReadableStream<Uint8Array>({ start(controller) {
          responseStream = controller;
          controller.enqueue(encoder.encode(sse(started(runId))));
        } }), { headers });
      }
      expect(url).toMatch(new RegExp(`/stop/${threadId}$`));
      expect(activeId).toBeTruthy();
      expect(init.body).toBe(JSON.stringify({ runId: activeId }));
      responseStream?.enqueue(encoder.encode(sse({ type: "RUN_ERROR", code: "AI_CANCELLED", message: "Cancelled" })));
      responseStream?.close();
      return Response.json({ stopped: true });
    });
    await conversation.connect();
    conversation.setDraft("Tìm sách");
    const sending = conversation.send();
    await vi.waitFor(() => expect(conversation.getSnapshot().stoppable).toBe(true));
    await expect(conversation.send()).resolves.toBe(false);
    await conversation.stop();
    await sending;
    expect(conversation.getSnapshot()).toMatchObject({ busy: false, stopping: false, draft: "Tìm sách", messages: history, cancelled: true });
  });

  it("retries history loading and abandons authorization for a disconnected thread", async () => {
    let authorize: (() => void) | undefined;
    let delayed = false;
    const fetcher = vi.fn().mockResolvedValueOnce(stream()).mockResolvedValue(stream(snapshot));
    const conversation = createAssistantConversation({
      apiUrl: "/api/v1", threadId, fetcher,
      getHeaders: () => delayed
        ? new Promise((resolve) => { authorize = () => resolve({}); })
        : Promise.resolve({}),
    });
    await conversation.connect();
    expect(conversation.getSnapshot()).toMatchObject({ ready: false, busy: false, notice: "Chưa thể mở lịch sử cuộc trò chuyện." });
    delayed = true;
    const oldConnection = conversation.connect();
    await vi.waitFor(() => expect(authorize).toBeTypeOf("function"));
    conversation.disconnect();
    delayed = false;
    await conversation.connect();
    authorize?.();
    await oldConnection;
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(conversation.getSnapshot()).toMatchObject({ ready: true, busy: false, notice: "", messages: history });
  });
});
