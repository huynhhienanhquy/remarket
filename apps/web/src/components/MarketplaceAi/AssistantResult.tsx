import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { aiEndpoints } from "@remarket/api-client";
import { parseAssistantResult } from "@remarket/api-client/assistant";
import { ACCOUNT_STATS_LABELS, formatDateTime, formatVnd } from "@remarket/shared";
import type { AiAccountStats, AiToolResult, AccountStatsTopic, ProductListItem } from "@remarket/shared";
import { api, http } from "../../services/api";
import { InlineAlert } from "../common/InlineAlert/InlineAlert";
import { ProductCard } from "../common/ProductCard/ProductCard";

const ai = aiEndpoints(http);
type SearchResult = Extract<AiToolResult, { kind: "search" }>;

export function AssistantError({ message }: { message: string }) {
  return (
    <InlineAlert tone="danger" title={message} className="p-2">
      <div className="flex flex-wrap gap-x-3 text-sm">
        <Link className="text-brand underline" to="/products">Tìm sản phẩm</Link>
        <Link className="text-brand underline" to="/support/new">Gửi yêu cầu hỗ trợ</Link>
      </div>
    </InlineAlert>
  );
}
function SearchCards({ result }: { result: SearchResult }) {
  const client = useQueryClient();
  const ids = result.product_ids;
  const queryKey = ["ai-products", ids];
  const products = useQuery({
    queryKey, queryFn: () => ai.resolveProducts(ids), enabled: ids.length > 0, refetchOnMount: "always",
  });
  const favorite = useMutation({
    mutationFn: ({ id, is_favorited }: ProductListItem) => api.favorites.set(id, !is_favorited),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["products"] });
      void client.invalidateQueries({ queryKey: ["ai-products"] });
    },
  });
  const filters = new URLSearchParams();
  for (const [key, value] of Object.entries(result.filters)) {
    if (value) filters.set(key, value);
  }
  return (
    <section className="rm-card-panel space-y-2 rounded-card border border-line bg-surface p-3 text-sm" aria-label="Kết quả tìm sản phẩm">
      <p className="font-semibold">{result.total ? `${result.total} tin phù hợp lúc tìm` : "Chưa có tin phù hợp"}</p>
      {!!result.labels.length && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Bộ lọc đã áp dụng">
          {result.labels.map((label, index) => <li key={index} className="rounded-full bg-surface-subtle px-2 py-1 text-xs">{label}</li>)}
        </ul>
      )}
      {result.total === 0 && <p>Bạn có thể hỏi tiếp để nới một điều kiện, chẳng hạn “Bỏ giới hạn địa điểm”.</p>}
      {products.isFetching && <p role="status">Đang tải tin đăng…</p>}
      {products.isError && <p role="status">Chưa thể tải các thẻ sản phẩm.</p>}
      {!products.isFetching && products.isSuccess && (
        products.data.length > 0
          ? <div className="grid grid-cols-2 gap-2">{products.data.map((product) =>
            <ProductCard key={product.id} product={product} onToggleFavorite={(item) => favorite.mutate(item)} />)}</div>
          : <p>Các tin trong kết quả này đã thay đổi.</p>
      )}
      {favorite.isError && <p role="status">Không thể cập nhật yêu thích. Hãy thử lại.</p>}
      <Link to={filters.size ? `/products?${filters}` : "/products"} className="font-semibold text-brand underline">
        {result.total ? "Xem tất cả" : "Mở bộ lọc tìm kiếm"}
      </Link>
    </section>
  );
}

const accountLinks: Record<AccountStatsTopic, { to: string; label: string }> = {
  sales: { to: "/sales", label: "Đơn bán" },
  purchases: { to: "/orders", label: "Đơn mua" },
  listings: { to: "/account/products", label: "Tin của tôi" },
  favorites: { to: "/favorites", label: "Tin đã lưu" },
  reviews: { to: "/account", label: "Tài khoản" },
  support: { to: "/support", label: "Hỗ trợ" },
};

function AccountNumbers({ result }: { result: AiAccountStats }) {
  return (
    <section className="rm-card-panel space-y-2 rounded-card border border-line bg-surface p-3 text-sm" aria-label="Số liệu tài khoản">
      <p className="font-semibold">{result.period_label}</p>
      <p className="text-xs text-muted">Ghi nhận lúc {formatDateTime(result.as_of)}</p>
      <dl className="divide-y divide-line">
        {result.rows.map(({ key, value }) => (
          <div key={key} className="flex items-baseline justify-between gap-3 py-1.5">
            <dt>{ACCOUNT_STATS_LABELS[key]}</dt>
            <dd className="shrink-0 text-right font-semibold tabular-nums">
              {value === null ? "Chưa có" : typeof value === "string" ? formatVnd(value) : value.toLocaleString("vi-VN")}
            </dd>
          </div>
        ))}
      </dl>
      <ul className="flex flex-wrap gap-x-3 gap-y-1">
        {result.topics.map((topic) => <li key={topic}>
          <Link className="text-brand underline" to={accountLinks[topic].to}>{accountLinks[topic].label}</Link>
        </li>)}
      </ul>
    </section>
  );
}

export function AssistantResult({ content }: { content: string }) {
  const result = parseAssistantResult(content);
  if (!result) return null;
  if (result.kind === "search") return <SearchCards result={result} />;
  if (result.kind === "clarify") return <p className="text-sm">{result.message}</p>;
  if (result.kind === "account_stats") return <AccountNumbers result={result} />;
  if (result.sources.length === 0) return <Link to="/support/new" className="text-brand underline">Gửi yêu cầu hỗ trợ</Link>;
  return (
    <ul className="space-y-1 border-l-2 border-brand/30 pl-3 text-sm" aria-label="Nguồn ReMarket">
      {result.sources.map((source) => <li key={source.id}><Link to={source.href} className="text-brand underline">{source.title} · {source.id}</Link></li>)}
    </ul>
  );
}
