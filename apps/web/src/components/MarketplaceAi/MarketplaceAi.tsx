import { useEffect, useId, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { aiEndpoints } from "@remarket/api-client";
import type { AiThreadSummary } from "@remarket/shared";
import { http } from "../../services/api";
import { getSessionUser } from "../../stores/sessionStore";
import { useAssistantDrafts } from "../../contexts/SessionContext";
import { errorTitle } from "../../helpers/errors";
import { Button } from "../common/Button/Button";
import { IconButton } from "../common/Button/IconButton";
import { ConfirmDialog } from "../common/Dialog/Dialog";
import { XIcon } from "../common/Icon/Icon";
import { Select } from "../common/Input/Input";
import { AssistantError } from "./AssistantResult";
import { AssistantThread } from "./AssistantThread";

const ai = aiEndpoints(http);

export default function MarketplaceAi({ id, userId, open, onOpenChange }: {
  id: string;
  userId: string;
  open: boolean;
  onOpenChange: (value: boolean) => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const restoreHeading = useRef(false);
  const titleId = useId();
  const [selectedId, setSelectedId] = useState<string>();
  const [deleteId, setDeleteId] = useState<string>();
  const drafts = useAssistantDrafts();
  const client = useQueryClient();
  const queryKey = ["ai-threads", userId];
  const threads = useQuery({ queryKey, queryFn: ai.listThreads, enabled: open });
  const threadId = threads.data?.find(({ id }) => id === selectedId)?.id ?? threads.data?.[0]?.id;

  useEffect(() => {
    if (open) heading.current?.focus({ preventScroll: true });
    else setDeleteId(undefined);
  }, [open]);

  useEffect(() => {
    if (!restoreHeading.current || deleteId) return;
    restoreHeading.current = false;
    if (open) heading.current?.focus({ preventScroll: true });
  }, [open, deleteId, threadId]);

  const create = useMutation({
    mutationFn: ai.createThread,
    onSuccess: async (thread) => {
      await client.cancelQueries({ queryKey });
      if (getSessionUser()?.id !== userId) return;
      client.setQueryData<AiThreadSummary[]>(queryKey, (items) => [thread, ...(items ?? []).filter(({ id }) => id !== thread.id)]);
      restoreHeading.current = true;
      setSelectedId(thread.id);
    },
  });
  const remove = useMutation({
    mutationFn: ai.deleteThread,
    onSuccess: async (_data, id) => {
      await client.cancelQueries({ queryKey });
      if (getSessionUser()?.id !== userId) return;
      drafts.delete(id);
      client.setQueryData<AiThreadSummary[]>(queryKey, (items) => items?.filter((item) => item.id !== id));
      restoreHeading.current = true;
      setSelectedId(undefined);
      setDeleteId(undefined);
    },
    onError: () => {
      setDeleteId(undefined);
    },
  });
  const pending = create.isPending || remove.isPending;
  const error = create.error ?? remove.error ?? threads.error;
  const createThread = () => { remove.reset(); create.mutate(); };

  return (
    <>
      <section
        id={id}
        aria-labelledby={titleId}
        role="dialog"
        hidden={!open}
        onKeyDown={(event) => {
          if (event.key === "Escape" && !event.defaultPrevented) {
            event.stopPropagation();
            onOpenChange(false);
          }
        }}
        className={`rm-ai-panel flex flex-col overflow-x-hidden rounded-modal border border-line bg-surface shadow-pop animate-fade-in ${threadId ? "rm-ai-panel-thread" : ""}`}
      >
        <header className="shrink-0 space-y-2 border-b border-line bg-surface p-3">
          <div className="flex items-center justify-between gap-2">
            <h2 id={titleId} ref={heading} tabIndex={-1} className="t-h3 rounded-sm">Trợ lý ReMarket</h2>
            <IconButton className="text-muted hover:bg-surface-subtle hover:text-ink" aria-label="Đóng trợ lý" onClick={() => onOpenChange(false)}><XIcon /></IconButton>
          </div>
          {threadId && (
            <div className="flex flex-wrap items-center gap-1 text-sm">
              <Select
                aria-label="Cuộc trò chuyện"
                value={threadId}
                disabled={pending}
                className="min-w-0 flex-1 text-sm"
                onChange={(event) => { create.reset(); remove.reset(); setSelectedId(event.target.value); }}
              >
                {threads.data?.map((thread, index, items) => (
                  <option key={thread.id} value={thread.id}>
                    Phiên {items.length - index} · {new Date(thread.updated_at).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })}
                  </option>
                ))}
              </Select>
              <Button variant="ghost" className="!px-2 !text-brand" loading={create.isPending} disabled={remove.isPending} onClick={createThread}>Phiên mới</Button>
              <Button variant="ghost" className="!px-2 !text-danger" disabled={pending} onClick={() => setDeleteId(threadId)}>Xóa phiên</Button>
            </div>
          )}
          {error && <AssistantError message={errorTitle(error)} />}
        </header>
        {threadId ? (
          <AssistantThread
            key={threadId}
            open={open}
            threadId={threadId}
            userId={userId}
            drafts={drafts}
            onCompleted={() => {
              setSelectedId(threadId);
              void client.invalidateQueries({ queryKey });
            }}
          />
        ) : (
          <div className="p-3">
            {threads.isPending ? <p role="status">Đang tải cuộc trò chuyện…</p>
              : threads.isError ? <Button onClick={() => void threads.refetch()}>Thử lại</Button>
                : <Button loading={create.isPending} onClick={createThread}>Bắt đầu trò chuyện</Button>}
          </div>
        )}
      </section>
      {open && deleteId && (
        <ConfirmDialog
          title="Xóa cuộc trò chuyện?"
          description="Tin nhắn trong phiên này sẽ bị xóa khỏi lịch sử của bạn."
          confirmLabel="Xóa phiên"
          cancelLabel="Giữ lại"
          loading={remove.isPending}
          onConfirm={() => { create.reset(); remove.mutate(deleteId); }}
          onCancel={() => setDeleteId(undefined)}
        />
      )}
    </>
  );
}
