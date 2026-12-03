import { Link, useNavigate, useSearchParams } from "react-router-dom";
import type { CategoryNode } from "@remarket/shared";
import { ChevronRightIcon, MenuIcon } from "../../common/Icon/Icon";
import { useMenu } from "../../common/Menu/useMenu";

/* ------------------------------------------------------------------ */
/* Category navigation                                                 */
/* ------------------------------------------------------------------ */
export function CategoryBar({ categories }: { categories: CategoryNode[] }) {
  const menu = useMenu();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const currentCategory = params.get("category_id");
  const roots = categories.filter((entry) => entry.status === "ACTIVE");

  function go(categoryId?: string) {
    menu.close();
    navigate(categoryId ? `/products?category_id=${categoryId}` : "/products");
  }

  return (
    <nav aria-label="Danh mục sản phẩm" className="hidden border-b border-line bg-surface lg:block">
      <div className="rm-container flex h-11 items-center gap-1">
        <div ref={menu.containerRef} className="relative">
          <button
            type="button"
            {...menu.buttonProps}
            className="flex h-11 items-center gap-2 whitespace-nowrap rounded-control px-3 text-sm font-semibold text-brand transition-colors hover:bg-brand-soft"
          >
            <MenuIcon size={17} />
            Tất cả danh mục
            <ChevronRightIcon className="rotate-90 text-muted" />
          </button>
          {menu.open && (
            <div
              {...menu.menuProps}
              className="absolute left-0 top-full z-header max-h-[70vh] w-72 overflow-y-auto rounded-card border border-line bg-surface p-1.5 shadow-pop"
            >
              <button
                type="button"
                role="menuitem"
                tabIndex={-1}
                onClick={() => go()}
                className="block w-full rounded-control px-3 py-2.5 text-left t-body font-semibold text-ink hover:bg-surface-subtle"
              >
                Tất cả sản phẩm
              </button>
              {/* Two levels maximum (ui-spec 3.1). */}
              {roots.map((root) => (
                <div key={root.id}>
                  <button
                    type="button"
                    role="menuitem"
                    tabIndex={-1}
                    onClick={() => go(root.id)}
                    className="block w-full rounded-control px-3 py-2.5 text-left t-body text-ink hover:bg-surface-subtle"
                  >
                    {root.name}
                  </button>
                  {(root.children ?? [])
                    .filter((child) => child.status === "ACTIVE")
                    .map((child) => (
                      <button
                        key={child.id}
                        type="button"
                        role="menuitem"
                        tabIndex={-1}
                        onClick={() => go(child.id)}
                        className="block w-full rounded-control py-2 pl-7 pr-3 text-left t-body text-muted hover:bg-surface-subtle hover:text-ink"
                      >
                        {child.name}
                      </button>
                    ))}
                </div>
              ))}
            </div>
          )}
        </div>

        <ul className="flex min-w-0 items-center gap-1 overflow-hidden">
          {roots.slice(0, 6).map((root) => (
            <li key={root.id}>
              <Link
                to={`/products?category_id=${root.id}`}
                aria-current={currentCategory === root.id ? "page" : undefined}
                className="rm-control flex h-11 items-center whitespace-nowrap rounded-control px-3 t-label text-muted hover:bg-surface-subtle hover:text-ink aria-[current=page]:bg-brand-soft aria-[current=page]:text-brand"
              >
                {root.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
