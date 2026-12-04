import { Link, Outlet, useSearchParams } from "react-router-dom";
import authIntroImage from "../../assets/auth-intro.jpg";
import { Icon } from "../../components/common/Icon/Icon";
import { Logo } from "../../components/Logo/Logo";
import { BENEFITS } from "../../data/authBenefits";

export function AuthShell() {
  const [params] = useSearchParams();
  const returnTo = params.get("returnTo");
  const homeLink =
    returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//")
      ? returnTo
      : "/";

  return (
    <div className="min-h-screen bg-page">
      <div className="lg:grid lg:min-h-screen lg:grid-cols-[45fr_55fr]">
        <aside aria-label="Giới thiệu ReMarket" className="hidden bg-brand-soft px-5 py-5 text-[#073f24] lg:block xl:px-8">
          <div className="mx-auto max-w-[560px]">
            <div className="px-2">
              <Logo />
            </div>
            <p className="mt-4 px-1 text-[clamp(2.5rem,4vw,3.125rem)] font-extrabold leading-[1.08] tracking-[-0.045em]">
              Món đồ cũ.<br />
              Giá trị mới.
            </p>
            <img
              src={authIntroImage}
              alt="Máy ảnh cổ, áo len và túi vải trên bàn gỗ"
              width={1200}
              height={400}
              loading="lazy"
              className="mt-4 aspect-[20/7] w-full rounded-card bg-surface-subtle object-cover"
            />
            <ul className="mt-5 space-y-3 px-2">
              {BENEFITS.map(({ icon, title, description }) => (
                <li key={title} className="flex items-center gap-3.5">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-card bg-[#cde8cc]">
                    <Icon name={icon} size={24} />
                  </span>
                  <div>
                    <p className="text-base font-bold leading-5">{title}</p>
                    <p className="text-[13px] leading-5 text-ink">{description}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-3 px-2 t-meta text-ink">ReMarket — nền tảng trao đổi đồ đã qua sử dụng.</p>
          </div>
        </aside>

        {/* Form column */}
        <div className="flex flex-col px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
          <div className="mx-auto mb-5 w-full max-w-[420px] lg:hidden">
            <Logo />
          </div>
          <main className="rm-card-panel mx-auto w-full max-w-[420px] rounded-modal border border-line bg-surface p-5 shadow-subtle sm:p-6 lg:p-8">
            <Outlet />
          </main>
          <div className="mx-auto mt-4 w-full max-w-[420px]">
            <Link
              to={homeLink}
              className="inline-flex min-h-touch items-center t-label text-brand hover:underline"
            >
              ← Quay lại khám phá
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
