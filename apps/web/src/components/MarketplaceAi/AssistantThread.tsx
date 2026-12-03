import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ASSISTANT_MESSAGE_LIMIT, createAssistantConversation } from "@remarket/api-client/assistant";
import type { AssistantDrafts } from "@remarket/api-client/assistant";
import { API_BASE_URL } from "../../config/environment";
import { assistantHeaders } from "../../services/assistantSession";
import { Button } from "../common/Button/Button";
import { Textarea } from "../common/Input/Input";
import { Spinner } from "../common/Spinner/Spinner";
import { AssistantError, AssistantResult } from "./AssistantResult";

const SUGGESTED_QUESTION = "Tìm iPhone 13 dưới 8 triệu ở TP.HCM";

export function AssistantThread({ open, threadId, userId, drafts, onCompleted }: {
  open: boolean;
  threadId: string;
  userId: string;
  drafts: AssistantDrafts;
  onCompleted: () => void;
}) {
  const conversation = useMemo(() => createAssistantConversation({
    apiUrl: API_BASE_URL,
    threadId,
    getHeaders: () => assistantHeaders(userId),
    drafts,
  }), [threadId, userId, drafts]);
  const { messages, draft, ready, busy, stoppable, stopping, notice, cancelled } =
    useSyncExternalStore(conversation.subscribe, conversation.getSnapshot, conversation.getSnapshot);
  const disclaimerId = useId();
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const [followLatest, setFollowLatest] = useState(true);

  useEffect(() => {
    void conversation.connect();
    return conversation.disconnect;
  }, [conversation]);

  useEffect(() => {
    const element = list.current;
    if (open && element && followLatest) element.scrollTop = element.scrollHeight;
  }, [open, messages, busy, followLatest]);

  async function send() {
    if (!ready || busy || !draft.trim()) return;
    setFollowLatest(true);
    input.current?.focus();
    if (await conversation.send()) onCompleted();
  }

  return (
    <>
      <div
        ref={list}
        role="log"
        aria-label="Lịch sử cuộc trò chuyện"
        aria-busy={busy}
        tabIndex={0}
        className="rm-assistant-history min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-3 focus-visible:-outline-offset-2"
        onScroll={(event) => {
          if (!open) return;
          const element = event.currentTarget;
          setFollowLatest(element.scrollHeight - element.clientHeight - element.scrollTop < 80);
        }}
      >
        {messages.map((message) => message.role === "tool"
          ? <AssistantResult key={message.id} content={message.content} />
          : <p key={message.id} className={`w-fit max-w-[92%] whitespace-pre-wrap break-words rounded-card px-3 py-2 text-sm ${message.role === "user" ? "ml-auto bg-brand-soft" : "bg-surface-subtle"}`}>
              <span className="sr-only">{message.role === "user" ? "Bạn" : "Trợ lý ReMarket"}: </span>
              {message.content}
            </p>)}
        {ready && !busy && messages.length === 0 && (
          <div className="space-y-2 rounded-card border border-line p-3 text-sm">
            <p className="font-semibold">Bạn cần tìm gì?</p>
            <p className="text-muted">Tìm đồ cũ, tra hướng dẫn hoặc xem số liệu tài khoản.</p>
            <Button variant="secondary" onClick={() => { conversation.setDraft(SUGGESTED_QUESTION); input.current?.focus(); }}>{SUGGESTED_QUESTION}</Button>
          </div>
        )}
      </div>
      <div className="shrink-0 space-y-2 border-t border-line p-3">
        {!followLatest && <Button variant="ghost" onClick={() => setFollowLatest(true)}>Đến tin nhắn mới nhất</Button>}
        {busy && <p role="status" className="flex items-center gap-2 text-sm text-muted"><Spinner />{ready ? "Đang trả lời…" : "Đang mở cuộc trò chuyện…"}</p>}
        {notice && (cancelled ? <p role="status" className="text-sm text-muted">{notice}</p> : <AssistantError message={notice} />)}
        {notice && !busy && !ready && <Button variant="secondary" onClick={() => void conversation.connect()}>Tải lại cuộc trò chuyện</Button>}
        <form className="flex items-end gap-2" onSubmit={(event) => { event.preventDefault(); void send(); }}>
          <Textarea
            ref={input}
            aria-label="Câu hỏi cho Trợ lý ReMarket"
            aria-describedby={disclaimerId}
            placeholder="Tìm món đồ hoặc hỏi số liệu tài khoản…"
            value={draft}
            maxLength={ASSISTANT_MESSAGE_LIMIT}
            readOnly={!ready || busy}
            onChange={(event) => conversation.setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                void send();
              }
            }}
            rows={2}
            className="min-w-0 !min-h-touch max-h-32 flex-1"
          />
          {stoppable
            ? <Button variant="secondary" loading={stopping} onClick={() => { input.current?.focus(); void conversation.stop(); }}>Dừng trả lời</Button>
            : <Button type="submit" disabled={!ready || busy || !draft.trim()}>Gửi</Button>}
        </form>
        <p id={disclaimerId} className="t-meta text-muted">Đừng nhập email, số điện thoại hoặc địa chỉ chi tiết.</p>
      </div>
    </>
  );
}
