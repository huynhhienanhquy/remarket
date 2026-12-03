import plugin from "tailwindcss/plugin.js";
import tokens from "../../packages/shared/ui-tokens.json";

const { color, radius, layout, typography, spacing, shadow, breakpoint, layer, motion } = tokens;
const px = (value) => `${value}px`;
const kebab = (key) => key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
const names = (group, values) => Object.fromEntries(Object.keys(values).map((key) => [kebab(key), `var(--rm-${group}-${kebab(key)})`]));
const declarations = (group, values, serialize = (value) => value) => Object.fromEntries(
  Object.entries(values).map(([key, value]) => [`--rm-${group}-${kebab(key)}`, serialize(value)]),
);
const colorValue = (key) => `rgb(var(--rm-color-${kebab(key)}) / <alpha-value>)`;
const colorChannels = (hex) => [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16)).join(" ");
const typeSize = (size, line) => ({ size: px(size), line: px(line) });
const typeProperties = Object.assign({}, ...Object.entries(typography).map(([key, value]) => declarations(`type-${kebab(key)}`, {
  ...typeSize(value.size, value.line), weight: value.weight, track: `${value.tracking ?? 0}em`,
})));
const desktopTypeProperties = Object.assign({}, ...Object.entries(typography)
  .filter(([, value]) => value.desktopSize !== undefined)
  .map(([key, value]) => declarations(`type-${kebab(key)}`, typeSize(value.desktopSize, value.desktopLine))));
const fontFamily = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  future: { hoverOnlyWhenSupported: true },
  theme: {
    screens: Object.fromEntries(Object.entries(breakpoint).map(([key, value]) => [key, px(value)])),
    extend: {
      colors: {
        page: colorValue("page"),
        surface: colorValue("surface"),
        "surface-subtle": colorValue("subtle"),
        ink: colorValue("ink"),
        muted: colorValue("muted"),
        brand: { DEFAULT: colorValue("brand"), hover: colorValue("brandHover"), soft: colorValue("brandSoft") },
        line: colorValue("line"),
        "input-line": colorValue("inputLine"),
        accent: colorValue("accent"),
        "warning-bg": colorValue("warningBg"),
        danger: { DEFAULT: colorValue("danger"), bg: colorValue("dangerBg") },
        info: { DEFAULT: colorValue("info"), bg: colorValue("infoBg") },
        focus: colorValue("info"),
      },
      spacing: {
        "mobile-header": "var(--rm-mobile-header)",
        "mobile-nav": "var(--rm-mobile-nav)",
        touch: "var(--rm-touch-target)",
        1: "var(--rm-space-xs)",
        2: "var(--rm-space-sm)",
        3: "var(--rm-space-md)",
        4: "var(--rm-space-lg)",
        6: "var(--rm-space-xl)",
        8: "var(--rm-space-2xl)",
        12: "var(--rm-space-3xl)",
      },
      maxWidth: { marketplace: "var(--rm-marketplace-width)" },
      fontFamily: { sans: "var(--rm-font-sans)" },
      borderRadius: names("radius", radius),
      zIndex: names("z", layer),
      boxShadow: names("shadow", shadow),
      transitionDuration: { DEFAULT: "var(--rm-transition-duration)" },
      keyframes: {
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "slide-up": {
          from: { opacity: "0", transform: "translateY(var(--rm-space-xs))" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-in": "fade-in var(--rm-entrance-duration) ease-out",
        "slide-up": "slide-up var(--rm-entrance-duration) ease-out",
      },
    },
  },
  plugins: [plugin(({ addBase }) => {
    addBase({
      ":root": {
        ...declarations("color", color, colorChannels),
        ...declarations("space", spacing, (value) => `${value / 16}rem`),
        ...declarations("radius", radius, px),
        ...declarations("z", layer, String),
        ...declarations("shadow", shadow, ({ offset, blur, opacity }) => `0 ${px(offset)} ${px(blur)} rgb(var(--rm-color-ink) / ${opacity})`),
        ...typeProperties,
        "--rm-font-sans": fontFamily,
        "--rm-mobile-header": px(layout.header),
        "--rm-mobile-nav": px(layout.tabBar),
        "--rm-touch-target": px(layout.touchTarget),
        "--rm-marketplace-width": px(layout.maxWidth),
        "--rm-transition-duration": `${motion.transition}ms`,
        "--rm-entrance-duration": `${motion.entrance}ms`,
        "--rm-control-duration": `${motion.control}ms`,
        "--rm-card-duration": `${motion.card}ms`,
        "--rm-interaction-ease": motion.ease,
      },
      "@screen lg": { ":root": desktopTypeProperties },
    });
  })],
};
