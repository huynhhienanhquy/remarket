import type { AdminProductItem, CategoryNode, ProductStatus } from "@remarket/shared";
import { CONDITION_LABELS, DELIVERY_LABELS, PRODUCT_STATUS_LABELS, formatDateTime, formatVnd, provinceLabel } from "@remarket/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { AdminDataTable as DataTable } from "../../components/admin/AdminDataTable/AdminDataTable";
import { AdminPagination } from "../../components/admin/AdminPagination/AdminPagination";
import { AdminHeading } from "../../components/admin/AdminHeading/AdminHeading";
import { AdminAvatar, AdminPill } from "../../components/admin/AdminSummary/AdminSummary";
import { AdminAdvancedFilters, AdminToolbar, ToolbarField } from "../../components/admin/AdminToolbar/AdminToolbar";
import { QueryErrorAlert } from "../../components/admin/QueryErrorAlert/QueryErrorAlert";
import { RowAction } from "../../components/admin/RowAction/RowAction";
import type { DataTableColumn } from "../../components/common/DataTable/DataTable";
import { ApiImage } from "../../components/common/ApiImage/ApiImage";
import { ConfirmDialog } from "../../components/common/Dialog/Dialog";
import { Drawer } from "../../components/common/Drawer/Drawer";
import { EmptyState } from "../../components/common/EmptyState/EmptyState";
import { Icon } from "../../components/common/Icon/Icon";
import { Input, Select } from "../../components/common/Input/Input";
import { SearchInput } from "../../components/common/SearchInput/SearchInput";
import { SectionCard } from "../../components/common/SectionCard/SectionCard";
import { Tabs } from "../../components/common/Tabs/Tabs";
import { useToast } from "../../components/common/Toast/Toast";
import { queryKeys } from "../../config/queryClient";
import { invalidateAdminResources, patchAdminRows } from "../../helpers/adminCache";
import { errorDescription, isVersionConflict } from "../../helpers/adminErrors";
import { isApiError } from "../../helpers/errors";
import { useAdminParams } from "../../hooks/useAdminParams";
import { useAdminQueueCounts } from "../../hooks/useAdminSummary";
import { exportAdminCsv } from "../../helpers/exportAdminCsv";
import { api, apiForQuery } from "../../services/api";
import { readPage } from "../../utils/adminParams";

const TABS = [
  { value: "PENDING", label: "Chờ duyệt" },
  { value: "ACTIVE", label: "Đang bán" },
  { value: "REJECTED", label: "Bị từ chối" },
  { value: "RESERVED", label: "Đang được giữ" },
  { value: "SOLD", label: "Đã bán" },
  { value: "INACTIVE", label: "Đã ẩn" },
  { value: "BLOCKED", label: "Bị hạn chế" },
  { value: "ALL", label: "Tất cả" },
];

function flattenCategories(nodes: CategoryNode[]): CategoryNode[] {
  return nodes.flatMap((node) => [node, ...(node.children ?? [])]);
}

function ProductStatusView({ product }: { product: AdminProductItem }) {
  const meta = PRODUCT_STATUS_LABELS[product.status];
  return <div className="flex flex-wrap gap-1"><AdminPill tone={meta.tone} dot>{meta.label}</AdminPill>{product.is_blocked && <AdminPill tone="danger">Bị hạn chế</AdminPill>}</div>;
}

export function AdminProductsPage() {
  const { params, apply } = useAdminParams();
  const queryClient = useQueryClient();
  const toast = useToast();
  const pending = useAdminQueueCounts()?.pending_products;
  const page = readPage(params);
  const tab = TABS.some((item) => item.value === params.get("status")) ? params.get("status")! : "PENDING";
  const selectedId = params.get("selected");
  const [search, setSearch] = useState(params.get("q") ?? "");
  const [action, setAction] = useState<"approve" | "reject" | "block" | "unblock" | null>(null);
  const [reason, setReason] = useState("");
  useEffect(() => setSearch(params.get("q") ?? ""), [params]);

  const categories = useQuery({ queryKey: queryKeys.adminCategoryTree, queryFn: ({ signal }) => apiForQuery(signal).admin.categoryTree() });
  const allCategories = useMemo(() => flattenCategories(categories.data ?? []), [categories.data]);
  const queryInput = useMemo(() => ({
    ...(tab !== "ALL" ? { status: tab as ProductStatus | "BLOCKED" } : {}),
    ...(params.get("category_id") ? { category_id: params.get("category_id")! } : {}),
    ...(params.get("q") ? { q: params.get("q")! } : {}),
    ...(params.get("seller_id") ? { seller_id: params.get("seller_id")! } : {}),
    ...(params.get("handled_by") ? { handled_by: params.get("handled_by")! } : {}),
    ...(params.get("from") ? { from: params.get("from")! } : {}),
    ...(params.get("to") ? { to: params.get("to")! } : {}),
    page,
  }), [tab, params, page]);
  const query = useQuery({ queryKey: queryKeys.adminProducts(queryInput), queryFn: ({ signal }) => apiForQuery(signal).admin.products(queryInput) });
  const selected = query.data?.items.find((product) => product.id === selectedId) ?? null;

  const mutation = useMutation({
    mutationFn: async () => {
      if (!selected || !action) throw new Error("Thiếu tin đăng cần xử lý.");
      if (action === "approve") return api.admin.approveProduct(selected.id, selected.version);
      if (action === "reject") return api.admin.rejectProduct(selected.id, selected.version, reason);
      if (action === "block") return api.admin.blockProduct(selected.id, selected.version, reason);
      return api.admin.unblockProduct(selected.id, selected.version);
    },
    onSuccess: (product) => {
      patchAdminRows(queryClient, "products", product);
      void invalidateAdminResources(queryClient, "dashboard", "products", "tickets", "audit");
      toast.success(action === "approve" ? "Đã duyệt tin" : action === "reject" ? "Đã từ chối tin" : action === "block" ? "Đã hạn chế tin" : "Đã gỡ hạn chế");
      setAction(null); setReason("");
    },
    onError: (error) => {
      if (isVersionConflict(error) || (isApiError(error) && error.is("INVALID_ORDER_TRANSITION"))) {
        toast.error("Tin đăng đã thay đổi", { description: "Danh sách đang được tải lại. Hãy xem bản mới nhất trước khi duyệt." });
        setAction(null); setReason(""); void query.refetch();
      } else toast.error("Không thể xử lý tin đăng", { description: errorDescription(error) });
    },
  });

  const columns: Array<DataTableColumn<AdminProductItem>> = [
    { key: "title", header: "Tin đăng", width: "34%", render: (product) => (
      <div className="flex items-center gap-3.5">
        {product.image_url ? <ApiImage src={product.image_url} alt="" className="h-14 w-14 shrink-0 rounded-lg border border-line object-cover" /> : <span className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand"><Icon name="image" size={20} /></span>}
        <div className="min-w-0">
          <p className="line-clamp-2 font-semibold">{product.title}</p>
          <p className="mt-0.5 font-medium text-brand">{formatVnd(product.price)}</p>
          <p className="mt-0.5 truncate text-[11px] text-muted" title={product.id}>ID: {product.id.slice(0, 8)} · {provinceLabel(product.province_code) ?? product.province_code}</p>
        </div>
      </div>
    ) },
    { key: "seller", header: "Người bán", width: "18%", render: (product) => <div className="flex items-center gap-2"><AdminAvatar name={product.seller.name} src={product.seller.avatar_url} small />{product.seller.name}</div>, hideOnMobile: true },
    { key: "category_name", header: "Danh mục", render: (product) => <span className="rounded-md bg-brand-soft px-2 py-1">{product.category_name}</span>, hideOnMobile: true },
    { key: "status", header: "Trạng thái", render: (product) => <ProductStatusView product={product} /> },
    { key: "updated_at", header: "Cập nhật", render: (product) => <time className="text-muted" dateTime={product.updated_at}>{formatDateTime(product.updated_at)}</time>, hideOnMobile: true },
    { key: "id", header: "Thao tác", render: (product) => <RowAction className="admin-product-review" onClick={() => apply({ selected: product.id })}>Xem xét</RowAction> },
  ];

  const footer = selected ? <>
    {selected.is_blocked ? <button type="button" className="rm-button-secondary min-h-[44px] rounded-control border border-brand px-4 t-label text-brand" onClick={() => setAction("unblock")}>Gỡ hạn chế</button> : <button type="button" className="min-h-[44px] rounded-control border border-danger px-4 t-label text-danger" onClick={() => setAction("block")}>Hạn chế tin</button>}
    {selected.status === "PENDING" && !selected.is_blocked && <><button type="button" className="min-h-[44px] rounded-control border border-danger px-4 t-label text-danger" onClick={() => setAction("reject")}>Từ chối</button><button type="button" className="rm-button-primary min-h-[44px] rounded-control bg-brand px-4 t-label text-white" onClick={() => setAction("approve")}><span className="rm-button-content inline-block">Duyệt tin</span></button></>}
  </> : undefined;

  return <div className="admin-stack">
    <AdminHeading title="Sản phẩm" description="Xem đúng phiên bản tin, duyệt nội dung và áp dụng hạn chế khi cần."
      badge={!!pending && <AdminPill tone="brand">{pending} yêu cầu mới</AdminPill>}
      actions={<>
        <button type="button" className="admin-utility" disabled={query.isFetching} onClick={() => void query.refetch()}><Icon name="refresh" size={16} />Làm mới</button>
        <button type="button" className="admin-utility" title="Xuất các tin trên trang hiện tại" disabled={!query.data?.items.length} onClick={() => {
          exportAdminCsv("san-pham.csv", ["Mã tin", "Tiêu đề", "Giá (VND)", "Người bán", "Danh mục", "Trạng thái", "Cập nhật"],
            (query.data?.items ?? []).map(row => [row.id, row.title, row.price, row.seller.name, row.category_name, PRODUCT_STATUS_LABELS[row.status].label, row.updated_at]));
        }}><Icon name="download" size={16} />Xuất dữ liệu</button>
      </>} />
    <SectionCard className="admin-table-panel" bodyClassName="p-0 lg:p-0">
      <Tabs mode="filters" tabs={TABS.map(item => ({ ...item, label: item.value === "PENDING" && pending != null ? <span className="admin-inline-icon">{item.label}<span className="admin-tab-count" aria-hidden="true">{pending}</span></span> : item.label }))} value={tab} onChange={(value) => apply({ status: value === "PENDING" ? null : value })} ariaLabel="Trạng thái tin đăng" />
      <div><AdminToolbar>
        <SearchInput value={search} onValueChange={setSearch} onSubmit={() => apply({ q: search.trim() || null })} placeholder="Tìm theo tiêu đề" label="Tìm tin đăng" />
        <ToolbarField label="Danh mục" htmlFor="product-category"><Select id="product-category" value={params.get("category_id") ?? ""} onChange={(event) => apply({ category_id: event.target.value || null })}><option value="">Tất cả danh mục</option>{allCategories.map((category) => <option key={category.id} value={category.id}>{category.parent_id ? "— " : ""}{category.name}</option>)}</Select></ToolbarField>
        <AdminAdvancedFilters fields={["seller_id", "handled_by", "from", "to"]} summary={query.data && `Hiển thị ${query.data.items.length} trên ${query.data.meta.total} bản ghi`}>
        <ToolbarField label="Mã người bán" htmlFor="product-seller"><Input id="product-seller" value={params.get("seller_id") ?? ""} onChange={(event) => apply({ seller_id: event.target.value || null })} placeholder="UUID người bán" /></ToolbarField>
        <ToolbarField label="Người xử lý" htmlFor="product-handler"><Input id="product-handler" value={params.get("handled_by") ?? ""} onChange={(event) => apply({ handled_by: event.target.value || null })} placeholder="UUID quản trị viên" /></ToolbarField>
        <ToolbarField label="Từ ngày" htmlFor="product-from"><Input id="product-from" type="date" value={params.get("from") ?? ""} onChange={(event) => apply({ from: event.target.value || null })} /></ToolbarField>
        <ToolbarField label="Đến ngày" htmlFor="product-to"><Input id="product-to" type="date" value={params.get("to") ?? ""} onChange={(event) => apply({ to: event.target.value || null })} /></ToolbarField></AdminAdvancedFilters>
      </AdminToolbar>{query.isError && <QueryErrorAlert error={query.error} onRetry={() => query.refetch()} />}</div>
      {!query.isError && <DataTable columns={columns} rows={query.data?.items ?? []} rowKey={(row) => row.id} loading={query.isPending} onRowClick={(row) => apply({ selected: row.id })} empty={<EmptyState title="Không có tin đăng trong hàng đợi" description="Hãy chọn trạng thái hoặc bộ lọc khác." />} />}
      {query.data && <AdminPagination meta={query.data.meta} shown={query.data.items.length} onPageChange={(next) => apply({ page: String(next) })} />}
    </SectionCard>

    <div className="admin-product-guides">
      <div className="admin-panel"><span className="admin-metric-icon"><Icon name="shield" size={19} /></span><div><h2>Tiêu chuẩn kiểm duyệt</h2><p>Kiểm tra hình ảnh, nội dung và giá bán trước khi duyệt tin.</p></div></div>
      <div className="admin-panel"><span className="admin-metric-icon"><Icon name="flag" size={19} /></span><div><h2>Hạn chế vi phạm</h2><p>Ghi rõ lý do khi hạn chế tin. Có thể gỡ hạn chế sau khi xem xét.</p></div></div>
    </div>

    <Drawer open={selected !== null} onClose={() => apply({ selected: null }, { replace: true })} title="Xem xét tin đăng" widthClassName="max-w-[760px]" footer={footer}>
      {selected && <div className="grid gap-6 md:grid-cols-[45%_1fr]">
        <div className="space-y-3">{selected.images.length > 0 ? selected.images.map((image, index) => <ApiImage key={image.id} src={image.url} alt={`${selected.title} — ảnh ${index + 1}`} className="w-full rounded-card border border-line object-cover" />) : <div className="aspect-[4/3] rounded-card bg-surface-subtle" />}</div>
        <div className="space-y-5"><div><ProductStatusView product={selected} /><h2 className="mt-3 t-h2 text-ink">{selected.title}</h2><p className="mt-1 text-xl font-semibold text-brand">{formatVnd(selected.price)}</p></div>
          <dl className="grid grid-cols-2 gap-4 t-body"><div><dt className="t-meta text-muted">Người bán</dt><dd>{selected.seller.name}</dd></div><div><dt className="t-meta text-muted">Danh mục</dt><dd>{selected.category_name}</dd></div><div><dt className="t-meta text-muted">Tình trạng</dt><dd>{CONDITION_LABELS[selected.condition]}</dd></div><div><dt className="t-meta text-muted">Giao nhận</dt><dd>{DELIVERY_LABELS[selected.delivery_method]}</dd></div><div><dt className="t-meta text-muted">Đã dùng</dt><dd>{selected.usage_months === null ? "Không cung cấp" : `${selected.usage_months} tháng`}</dd></div><div><dt className="t-meta text-muted">Phí ship</dt><dd>{formatVnd(selected.shipping_fee)}</dd></div></dl>
          <div><p className="t-label text-ink">Mô tả</p><p className="mt-2 whitespace-pre-wrap t-body text-ink">{selected.description}</p></div>
          {(selected.rejection_reason || selected.block_reason) && <div className="rounded-card bg-danger-bg p-4"><p className="t-label text-danger">Lý do kiểm duyệt</p><p className="mt-1 t-body">{selected.block_reason ?? selected.rejection_reason}</p></div>}
          <div className="border-t border-line pt-4 t-meta text-muted"><p>Phiên bản đang xem: v{selected.version}</p><p>Cập nhật: {formatDateTime(selected.updated_at)}</p><p className="break-all">ID: {selected.id}</p></div>
        </div>
      </div>}
    </Drawer>

    {selected && action && <ConfirmDialog title={action === "approve" ? "Duyệt tin đăng?" : action === "reject" ? "Từ chối tin đăng?" : action === "block" ? "Hạn chế tin đăng?" : "Gỡ hạn chế tin đăng?"} description={action === "unblock" ? "Gỡ hạn chế không tự đăng lại tin. Người bán phải gửi duyệt lại nếu món chưa bán." : action === "approve" ? `Bạn đang duyệt phiên bản v${selected.version}.` : undefined} confirmLabel={action === "approve" ? "Duyệt tin" : action === "reject" ? "Từ chối" : action === "block" ? "Hạn chế tin" : "Gỡ hạn chế"} tone={action === "approve" || action === "unblock" ? "primary" : "danger"} loading={mutation.isPending} onConfirm={() => mutation.mutate()} onCancel={() => { setAction(null); setReason(""); }} reasonField={action === "reject" || action === "block" ? { label: action === "reject" ? "Lý do từ chối" : "Lý do hạn chế", required: true, value: reason, onChange: setReason, placeholder: "Nêu rõ lý do để người bán hiểu cách xử lý" } : undefined} />}
  </div>;
}
