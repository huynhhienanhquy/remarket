import type { ReactNode, SVGProps } from "react";

/** Stroke icon set: 24px viewBox rendered at 20px, 1.75 stroke, currentColor. */
export interface IconProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

function Glyph({ size = 20, children, ...rest }: IconProps & { children: ReactNode }) {
  // Icon-only controls carry their own aria-label; decorative icons stay hidden.
  const labelled = rest["aria-label"] !== undefined || rest["aria-labelledby"] !== undefined;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={labelled ? undefined : true}
      role={labelled ? "img" : undefined}
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

export function HeartIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </Glyph>
  );
}

export function StarIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M12 2.5l2.94 5.96 6.58.96-4.76 4.64 1.12 6.55L12 17.52l-5.88 3.09 1.12-6.55L2.48 9.42l6.58-.96z" />
    </Glyph>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.35-4.35" />
    </Glyph>
  );
}

export function XIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </Glyph>
  );
}

export function ChevronLeftIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="m15 18-6-6 6-6" />
    </Glyph>
  );
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="m9 18 6-6-6-6" />
    </Glyph>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M20 6 9 17l-5-5" />
    </Glyph>
  );
}

export function AlertTriangleIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </Glyph>
  );
}

export function InfoIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </Glyph>
  );
}

export function CameraIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h3l1.6-2.4h6.8L17 7h3a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13.5" r="3.5" />
    </Glyph>
  );
}

export function ImageIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <path d="m21 15-5-5L5 21" />
    </Glyph>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </Glyph>
  );
}

function TrashIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M3 6h18" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </Glyph>
  );
}

function EditIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4z" />
    </Glyph>
  );
}

function MoreVerticalIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <circle cx="12" cy="5" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="12" cy="19" r="1.6" fill="currentColor" stroke="none" />
    </Glyph>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M3 6h18" />
      <path d="M3 12h18" />
      <path d="M3 18h18" />
    </Glyph>
  );
}

export function BellIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </Glyph>
  );
}

export function ChatIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8A8.5 8.5 0 0 1 12.5 3h.5a8.48 8.48 0 0 1 8 8z" />
    </Glyph>
  );
}

export function CartIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <circle cx="9" cy="20" r="1.4" />
      <circle cx="18" cy="20" r="1.4" />
      <path d="M2 3h3l2.4 12.1a1.6 1.6 0 0 0 1.6 1.3h8.6a1.6 1.6 0 0 0 1.6-1.3L21 7H6" />
    </Glyph>
  );
}

export function UserIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </Glyph>
  );
}

export function HomeIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <path d="M9 22V12h6v10" />
    </Glyph>
  );
}

export function FilterIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M22 3H2l8 9.46V19l4 2v-8.54z" />
    </Glyph>
  );
}

function ArrowLeftIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M19 12H5" />
      <path d="m12 19-7-7 7-7" />
    </Glyph>
  );
}

function CopyIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </Glyph>
  );
}

function ExternalLinkIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
    </Glyph>
  );
}

export function InboxIcon(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M22 12h-6l-2 3h-4l-2-3H2" />
      <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
    </Glyph>
  );
}

const CATEGORY_PATHS: Record<string, string> = {
  "dien-tu": "M4 5h16v11H4zM9 20h6M12 16v4",
  "thoi-trang": "M8 4l4 2 4-2 4 4-3 2v10H7V10L4 8z",
  "noi-that": "M5 10V7a3 3 0 013-3h8a3 3 0 013 3v3M4 10h16v6H4zM7 16v3M17 16v3",
  "sach-van-phong": "M4 5a2 2 0 012-2h12v18H6a2 2 0 00-2-2zM8 7h7",
  "xe-co": "M5 16h14M6 16l1.5-6h9L18 16M7 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM17 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3z",
  "gia-dung": "M6 4h12l-1 16H7zM6 9h12",
};

export const categorySymbols = {
  category: "M4 6h6v6H4zM14 14h6v6h-6zM16 3l4 7h-8z",
  headphones: "M4 14v-3a8 8 0 0 1 16 0v3M4 13h4v7H6a2 2 0 0 1-2-2zM20 13h-4v7h2a2 2 0 0 0 2-2z",
  smartphone: "M7 3h10v18H7zM11 17h2",
  laptop: "M5 4h14v12H5zM3 20h18M5 16l-2 4m16-4 2 4",
  devices: CATEGORY_PATHS["dien-tu"],
  checkroom: "M10 8a2 2 0 1 1 2 2v2m0 0 9 6H3z",
  two_wheeler: "M9 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm12 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM6 17l5-7 5 7m-7-7h5m1-4h4l3 6",
  weekend: CATEGORY_PATHS["noi-that"],
  menu_book: CATEGORY_PATHS["sach-van-phong"],
  electrical_services: "M5 3v5m4-5v5M3 8h8v2a4 4 0 0 1-4 4v3a3 3 0 0 0 6 0v-4a3 3 0 0 1 6 0v4m-2 0h4",
};

export function CategoryIcon({ slug, symbol, ...props }: IconProps & { slug: string; symbol?: string | null }) {
  const symbolPath = symbol && Object.hasOwn(categorySymbols, symbol) ? categorySymbols[symbol as keyof typeof categorySymbols] : undefined;
  const slugPath = Object.hasOwn(CATEGORY_PATHS, slug) ? CATEGORY_PATHS[slug] : undefined;
  return (
    <Glyph {...props}>
      <path d={symbolPath ?? slugPath ?? "M4 7l8-4 8 4v10l-8 4-8-4zM12 3v18"} />
    </Glyph>
  );
}

function strokeIcon(path: string) {
  return function StrokeIcon(props: IconProps) {
    return <Glyph {...props}><path d={path} /></Glyph>;
  };
}

const ICONS = {
  sort: strokeIcon("M8 20V4m-4 4 4-4 4 4m4-4v16m-4-4 4 4 4-4"),
  unfold: strokeIcon("m9 9 3-3 3 3m-6 6 3 3 3-3"),
  "check-circle": strokeIcon("M22 12a10 10 0 1 1-5-8.7M7 12l4 4 9-10"),
  "chat-square": strokeIcon("M3 4h18v13H8l-5 4z"),
  dashboard: strokeIcon("M3 3h8v10H3zM15 3h6v6h-6zM3 17h8v4H3zM15 13h6v8h-6z"),
  archive: strokeIcon("M4 8h16v13H4zM3 3h18v5H3zM9 12h6"),
  shapes: strokeIcon("m12 2 5 8H7zM3 14h7v7H3zM21 17.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0z"),
  users: strokeIcon("M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2zM16 4a4 4 0 0 1 0 8M22 21v-2a4 4 0 0 0-3-4M13 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0z"),
  "mail-check": strokeIcon("M11 19H3V5h18v6M3 6l9 7 9-7M14 17l3 3 5-6"),
  mail: strokeIcon("M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM2 7l10 7L22 7"),
  phone: strokeIcon("M21 16.5v3a2 2 0 0 1-2.2 2 18 18 0 0 1-8-2.8 17 17 0 0 1-5.5-5.5 18 18 0 0 1-2.8-8A2 2 0 0 1 4.5 3h3a2 2 0 0 1 2 1.7l.5 2.8a2 2 0 0 1-.5 2l-1.3 1.3a14 14 0 0 0 5 5l1.3-1.3a2 2 0 0 1 2-.5l2.8.5a2 2 0 0 1 1.7 2z"),
  "map-pin": strokeIcon("M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0zM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0z"),
  flag: strokeIcon("M4 22V3h10l1 3h6v11h-7l-1-3H4"),
  headset: strokeIcon("M4 13v-2a8 8 0 0 1 16 0v2M4 12h3v6H5a2 2 0 0 1-2-2v-2a2 2 0 0 1 1-2ZM20 12h-3v6h2a2 2 0 0 0 2-2v-2a2 2 0 0 0-1-2ZM18 18v1a2 2 0 0 1-2 2h-4"),
  history: strokeIcon("M3 12a9 9 0 1 1 2.6 6.4M3 3v6h6M12 7v5l4 2"),
  store: strokeIcon("M4 10v11h16V10M3 6l2-3h14l2 3 1 4c0 2-4 2-5 0-1 2-4 2-5 0-1 2-4 2-5 0-1 2-5 2-5 0zM8 3l-1 7M16 3l1 7M12 3v7"),
  logout: strokeIcon("M10 4H4v16h6M9 12h12m-4-4 4 4-4 4"),
  help: strokeIcon("M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9 9a3 3 0 1 1 4 2.8c-.7.3-1 1-1 1.7m0 3h.01"),
  refresh: strokeIcon("M20 10a8 8 0 1 0-.8 6M20 4v6h-6"),
  download: strokeIcon("M12 3v12m-4-4 4 4 4-4M4 15v5h16v-5"),
  sliders: strokeIcon("M3 5h6m4 0h8M9 2v6M3 12h11m4 0h3m-3-3v6M3 19h3m4 0h11M6 16v6"),
  shield: strokeIcon("M12 22c-7-3-8-7-8-16l8-4 8 4c0 9-1 13-8 16Zm-4-10 3 3 5-6"),
  eye: strokeIcon("M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"),
  clock: strokeIcon("M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 3"),
  "edit-square": strokeIcon("M11 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-6M8 16l1-4L19 2l3 3-10 10-4 1z"),
  "chat-bubbles": strokeIcon("M19 9.5c0 3.6-3.8 6.5-8.5 6.5-1.2 0-2.4-.2-3.5-.6L3 17l1.2-3.5A5.5 5.5 0 0 1 2 9.5C2 5.9 5.8 3 10.5 3S19 5.9 19 9.5zM20.5 10.5c1.6 1 2.5 2.5 2.5 4 0 1.3-.6 2.5-1.6 3.4l.6 3.1-3.4-1.4c-.9.3-2 .4-3.1.4-2.5 0-4.7-.8-6-2M7 9.5h.01m3.5 0h.01m3.5 0h.01"),
  "delivery-truck": strokeIcon("M7 6h9v11h-5m-4 0H5m11-8h3l3 4v4h-2m-4 0h1M7 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0Zm10 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0ZM3 10h5m-7 4h5"),
  heart: HeartIcon,
  star: StarIcon,
  search: SearchIcon,
  x: XIcon,
  "chevron-left": ChevronLeftIcon,
  "chevron-right": ChevronRightIcon,
  check: CheckIcon,
  "alert-triangle": AlertTriangleIcon,
  info: InfoIcon,
  camera: CameraIcon,
  image: ImageIcon,
  plus: PlusIcon,
  trash: TrashIcon,
  edit: EditIcon,
  "more-vertical": MoreVerticalIcon,
  menu: MenuIcon,
  bell: BellIcon,
  chat: ChatIcon,
  cart: CartIcon,
  user: UserIcon,
  home: HomeIcon,
  filter: FilterIcon,
  "arrow-left": ArrowLeftIcon,
  copy: CopyIcon,
  "external-link": ExternalLinkIcon,
  inbox: InboxIcon,
};

export type IconName = keyof typeof ICONS;

/** Native SVG icons; named components remain available for direct imports. */
export function Icon({ name, ...props }: IconProps & { name: IconName }) {
  const Component = ICONS[name];
  return <Component {...props} />;
}
