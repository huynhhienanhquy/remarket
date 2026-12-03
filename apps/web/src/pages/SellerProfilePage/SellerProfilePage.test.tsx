import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SellerProfilePage } from "@/pages/SellerProfilePage/SellerProfilePage";
import { httpContext, page } from "@/tests/http-context";
import { member, product, seller } from "@/tests/test-data";
import { createMemberPageHarness } from "@/tests/renderMemberPage";

let context: ReturnType<typeof httpContext>;
const harness = createMemberPageHarness();
beforeEach(() => {
  context = httpContext(member);
  context.reply("GET", `/users/${seller.id}`, { seller });
  context.reply("GET", `/users/${seller.id}/products`, page([]));
  context.reply("GET", `/users/${seller.id}/reviews`, page([]));
});
afterEach(() => { harness.cleanup(); vi.unstubAllGlobals(); });

describe("seller-profile permissions and tabs", () => {
  it.each([
    ["?page=1.5", "products"],
    ["?tab=reviews&page=Infinity", "reviews"],
  ])("loads the first page for an invalid page in %s", async (search, section) => {
    harness.show(<SellerProfilePage />, `/users/${seller.id}${search}`, "/users/:id");
    const path = `/users/${seller.id}/${section}`;
    await waitFor(() => expect(context.requests("GET", path)).toHaveLength(1));
    expect(context.requests("GET", path)[0]?.url.searchParams.get("page")).toBe("1");
  });

  it("updates the seller's product card after adding or removing a favorite", async () => {
    let saved = false;
    const favoritePath = `/favorites/${product.id}`;
    context.on("GET", `/users/${seller.id}/products`, () => page([{ ...product, is_favorited: saved }]));
    context.on("PUT", favoritePath, () => { saved = true; return { is_favorited: saved }; });
    context.on("DELETE", favoritePath, () => { saved = false; return { is_favorited: saved }; });
    harness.show(<SellerProfilePage />, `/users/${seller.id}`, "/users/:id");

    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: `Lưu ${product.title}` }));
    const remove = await screen.findByRole("button", { name: `Bỏ lưu ${product.title}` });
    expect(remove).toHaveAttribute("aria-pressed", "true");
    await user.click(remove);
    expect(await screen.findByRole("button", { name: `Lưu ${product.title}` })).toHaveAttribute("aria-pressed", "false");
    expect(context.requests("PUT", favoritePath)).toHaveLength(1);
    expect(context.requests("DELETE", favoritePath)).toHaveLength(1);
  });

  it("loads only the active tab and resets pagination when switching to reviews", async () => {
    harness.show(<SellerProfilePage />, `/users/${seller.id}?page=3`, "/users/:id");
    await screen.findByRole("heading", { name: seller.name });
    await waitFor(() => expect(context.requests("GET", `/users/${seller.id}/products`)).toHaveLength(1));
    expect(context.requests("GET", `/users/${seller.id}/reviews`)).toHaveLength(0);
    const products = screen.getByRole("tab", { name: "Đang bán" });
    const reviews = screen.getByRole("tab", { name: "Đánh giá" });
    expect(screen.getByRole("tabpanel", { name: "Đang bán" })).toHaveAttribute("id", products.getAttribute("aria-controls"));
    products.focus();
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(() => expect(context.requests("GET", `/users/${seller.id}/reviews`)).toHaveLength(1));
    expect(context.requests("GET", `/users/${seller.id}/reviews`)[0]?.url.searchParams.get("page")).toBe("1");
    expect(reviews).toHaveFocus();
    expect(reviews).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel", { name: "Đánh giá" })).toHaveAttribute("id", reviews.getAttribute("aria-controls"));
  });

  it("redirects guests to login before opening a report", async () => {
    context.viewer = null;
    harness.show(<SellerProfilePage />, `/users/${seller.id}`, "/users/:id");
    const trigger = await screen.findByRole("button", { name: "Tùy chọn hồ sơ" });
    trigger.focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Báo cáo người dùng" })).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(trigger).toHaveFocus();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    await userEvent.keyboard("{ArrowUp}{Enter}");
    expect(await screen.findByRole("heading", { name: "Đăng nhập để tiếp tục" })).toBeInTheDocument();
    expect(context.requests("POST", "/reports")).toHaveLength(0);
  });
});
