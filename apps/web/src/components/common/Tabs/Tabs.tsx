import { useId, useRef } from "react";
import type { KeyboardEvent, ReactNode } from "react";

interface TabItem<Value extends string> {
  value: Value;
  label: ReactNode;
}

interface TabStripProps<Value extends string> {
  tabs: readonly TabItem<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  ariaLabel?: string;
  className?: string;
}

type TabsProps<Value extends string> = TabStripProps<Value> & (
  | { mode?: "panels"; children: ReactNode }
  | { mode: "filters"; children?: never }
);

export function Tabs<Value extends string>({
  tabs,
  value,
  onChange,
  ariaLabel = "Điều hướng tab",
  className,
  mode = "panels",
  children,
}: TabsProps<Value>) {
  const id = useId();
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeIndex = Math.max(0, tabs.findIndex((tab) => tab.value === value));
  const controlsPanels = mode === "panels";

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (tabs.length === 0) return;
    const focused = refs.current.findIndex((node) => node === event.target);
    const from = focused >= 0 ? focused : activeIndex;
    let next: number | null = null;
    if (event.key === "ArrowRight") next = (from + 1) % tabs.length;
    else if (event.key === "ArrowLeft") next = (from - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    if (next === null) return;
    const tab = tabs[next];
    if (!tab) return;
    event.preventDefault();
    onChange(tab.value);
    refs.current[next]?.focus();
  }

  return (
    <>
      <div
        role={controlsPanels ? "tablist" : "toolbar"}
        aria-label={ariaLabel}
        onKeyDown={handleKeyDown}
        className={[
          "flex gap-1 overflow-x-auto border-b border-line",
          controlsPanels ? "" : "rm-tab-filters",
          className ?? "",
        ].join(" ")}
      >
        {tabs.map((tab, index) => {
          const active = index === activeIndex;
          return (
            <button
              key={tab.value}
              ref={(node) => {
                refs.current[index] = node;
              }}
              type="button"
              id={controlsPanels ? `${id}-tab-${index}` : undefined}
              role={controlsPanels ? "tab" : undefined}
              aria-selected={controlsPanels ? active : undefined}
              aria-pressed={controlsPanels ? undefined : active}
              aria-controls={controlsPanels ? `${id}-panel-${index}` : undefined}
              tabIndex={active ? 0 : -1}
              onClick={() => onChange(tab.value)}
              className={[
                "-mb-px min-h-touch shrink-0 whitespace-nowrap border-b-2 px-4 py-3 text-sm transition-colors focus-visible:-outline-offset-2",
                active
                  ? "border-brand font-semibold text-brand"
                  : "border-transparent font-medium text-muted hover:text-ink",
              ].join(" ")}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      {controlsPanels && tabs.map((tab, index) => (
        <div key={tab.value} id={`${id}-panel-${index}`} role="tabpanel" aria-labelledby={`${id}-tab-${index}`} hidden={index !== activeIndex} tabIndex={index === activeIndex ? 0 : undefined}>
          {index === activeIndex ? children : null}
        </div>
      ))}
    </>
  );
}
