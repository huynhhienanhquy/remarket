import { afterEach, expect, it, vi } from "vitest";
import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { createMemberPageHarness } from "../../tests/renderMemberPage";
import { httpContext } from "../../tests/http-context";
import { member, timestamp } from "../../tests/test-data";
import { useSession } from "../../contexts/SessionContext";
import { updateSessionUser } from "../../stores/sessionStore";
import { MarketplaceAiLauncher } from "./MarketplaceAiLauncher";
import "./MarketplaceAi";

const thread = { id: "6b73781e-2309-4fc0-8ff5-1aabecc3a93b", updated_at: timestamp, expires_at: timestamp };
const agent = "/ai/copilotkit/agent/marketplace";
const harness = createMemberPageHarness();

afterEach(() => {
  harness.cleanup();
  vi.unstubAllGlobals();
});

function stream(...events: object[]) {
  return new Response(events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join(""), {
    headers: { "Content-Type": "text/event-stream" },
  });
}

it("keeps separate drafts across conversations and navigation until sign-out", async () => {
  const context = httpContext(member);
  const other = { ...thread, id: "6947b944-7557-46a0-834b-808944d8c5fe" };
  context.reply("GET", "/ai/threads", [thread, other]);
  context.on("POST", `${agent}/connect`, () => stream({ type: "MESSAGES_SNAPSHOT", messages: [] }));
  function Page() {
    const [show, setShow] = useState(true);
    const { viewer } = useSession();
    return <>
      <button type="button" onClick={() => setShow((previous) => !previous)}>Đổi trang</button>
      {show && viewer && <MarketplaceAiLauncher key={viewer.id} userId={viewer.id} />}
    </>;
  }
  harness.show(<Page />);

  const user = userEvent.setup();
  const open = async () => {
    await user.click(await screen.findByRole("button", { name: "Trợ lý ReMarket" }));
    return screen.findByRole("dialog", { name: "Trợ lý ReMarket" });
  };
  const panel = await open();
  const select = await within(panel).findByRole("combobox", { name: "Cuộc trò chuyện" });
  const input = async () => {
    const textbox = await screen.findByRole("textbox", { name: "Câu hỏi cho Trợ lý ReMarket" });
    await waitFor(() => expect(textbox).not.toHaveAttribute("readonly"));
    return textbox;
  };
  await user.type(await input(), "Tìm bàn");
  await user.selectOptions(select, other.id);
  expect(await input()).toHaveValue("");
  await user.type(await input(), "Tìm ghế");
  await user.selectOptions(select, thread.id);
  expect(await input()).toHaveValue("Tìm bàn");
  await user.selectOptions(select, other.id);
  expect(await input()).toHaveValue("Tìm ghế");

  const switchPage = screen.getByRole("button", { name: "Đổi trang" });
  await user.click(switchPage);
  expect(screen.queryByRole("dialog", { name: "Trợ lý ReMarket" })).not.toBeInTheDocument();
  await user.click(switchPage);
  await open();
  expect(await input()).toHaveValue("Tìm bàn");

  act(() => updateSessionUser(null));
  expect(screen.queryByRole("button", { name: "Trợ lý ReMarket" })).not.toBeInTheDocument();
  act(() => updateSessionUser(member));
  await open();
  expect(await input()).toHaveValue("");
}, 10_000);

it("creates a conversation, restores its draft on reopen, streams a response, and confirms deletion", async () => {
  const context = httpContext(member);
  let threads: (typeof thread)[] = [];
  context.on("GET", "/ai/threads", () => threads);
  context.on("POST", "/ai/threads", () => { threads = [thread]; return thread; });
  context.on("DELETE", `/ai/threads/${thread.id}`, () => { threads = []; return { deleted: true }; });
  context.on("POST", `${agent}/connect`, () => stream({ type: "MESSAGES_SNAPSHOT", messages: [] }));
  context.on("POST", `${agent}/run`, ({ body }) => {
    const { runId } = body as { runId: string };
    return stream(
      { type: "RUN_STARTED", runId, threadId: thread.id, protocolVersion: "1.0" },
      { type: "MESSAGES_SNAPSHOT", messages: [
        { id: "sent", role: "user", content: "Tìm bàn" },
        { id: "reply", role: "assistant", content: "Bạn có thể tìm trên ReMarket." },
        { id: "sources", role: "tool", toolCallId: "faq", content: JSON.stringify({ kind: "faq", sources: [
          { id: "RM-F1", title: "Tìm sản phẩm", href: "/products", version: "1" },
        ] }) },
      ] },
      { type: "RUN_FINISHED", runId, threadId: thread.id },
    );
  });

  harness.show(<MarketplaceAiLauncher userId={member.id} />);
  const user = userEvent.setup();
  const launcher = await screen.findByRole("button", { name: "Trợ lý ReMarket" });
  expect(context.requests("GET", "/ai/threads")).toHaveLength(0);
  await user.click(launcher);
  const panel = await screen.findByRole("dialog", { name: "Trợ lý ReMarket" }, { timeout: 4_000 });
  expect(panel).toHaveAttribute("id", launcher.getAttribute("aria-controls"));
  expect(within(panel).getByRole("heading", { name: "Trợ lý ReMarket" })).toHaveFocus();
  await user.click(await within(panel).findByRole("button", { name: "Bắt đầu trò chuyện" }));
  const composer = await within(panel).findByRole("textbox", { name: "Câu hỏi cho Trợ lý ReMarket" });
  await waitFor(() => expect(composer).not.toHaveAttribute("readonly"));
  await user.type(composer, "Tìm bàn");
  await user.keyboard("{Escape}");
  expect(launcher).toHaveFocus();
  expect(panel).not.toBeVisible();

  await user.click(launcher);
  expect(composer).toHaveValue("Tìm bàn");
  await user.type(composer, "{Enter}");
  expect(await within(panel).findByText("Bạn có thể tìm trên ReMarket.")).toBeInTheDocument();
  expect(within(panel).getByRole("link", { name: "Tìm sản phẩm · RM-F1" })).toHaveAttribute("href", "/products");
  expect(context.requests("POST", `${agent}/run`)).toHaveLength(1);

  const remove = within(panel).getByRole("button", { name: "Xóa phiên" });
  await user.click(remove);
  const confirmation = screen.getByRole("dialog", { name: "Xóa cuộc trò chuyện?" });
  expect(panel).toHaveAttribute("inert");
  await user.keyboard("{Escape}");
  expect(remove).toHaveFocus();
  expect(panel).not.toHaveAttribute("inert");
  expect(context.requests("DELETE", `/ai/threads/${thread.id}`)).toHaveLength(0);
  await user.click(remove);
  expect(confirmation).not.toBeInTheDocument();
  await user.click(within(screen.getByRole("dialog", { name: "Xóa cuộc trò chuyện?" })).getByRole("button", { name: "Xóa phiên" }));
  expect(await within(panel).findByRole("button", { name: "Bắt đầu trò chuyện" })).toBeInTheDocument();
  expect(context.requests("DELETE", `/ai/threads/${thread.id}`)).toHaveLength(1);
}, 15_000);
