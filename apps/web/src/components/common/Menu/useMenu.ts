import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

export function useMenu() {
  const [open, setOpen] = useState(false);
  const id = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const entry = useRef<"first" | "last">("first");

  function items() {
    return Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled):not([aria-disabled="true"])') ?? []);
  }

  function close() {
    triggerRef.current?.focus({ preventScroll: true });
    setOpen(false);
  }

  function show(edge: "first" | "last") {
    if (open) items().at(edge === "first" ? 0 : -1)?.focus();
    else {
      entry.current = edge;
      setOpen(true);
    }
  }

  useEffect(() => {
    if (!open) return;
    items().at(entry.current === "first" ? 0 : -1)?.focus();
    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", dismissOutside);
    return () => document.removeEventListener("pointerdown", dismissOutside);
  }, [open]);

  return {
    open, close, containerRef,
    buttonProps: {
      ref: triggerRef,
      id: `${id}-button`,
      "aria-haspopup": "menu" as const,
      "aria-expanded": open,
      "aria-controls": open ? id : undefined,
      onClick: () => { if (open) close(); else show("first"); },
      onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          show(event.key === "ArrowDown" ? "first" : "last");
        } else if (open && event.key === "Escape") {
          event.preventDefault();
          close();
        }
      },
    },
    menuProps: {
      ref: menuRef,
      id,
      role: "menu",
      "aria-labelledby": `${id}-button`,
      onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.key === "Escape" || event.key === "Tab") {
          if (event.key === "Escape") event.preventDefault();
          close();
          return;
        }
        const options = items();
        if (options.length === 0) return;
        const index = options.findIndex((option) => option === document.activeElement);
        const count = options.length;
        const next = event.key === "ArrowDown" ? (index + 1) % count
          : event.key === "ArrowUp" ? (index + count - 1) % count
            : event.key === "Home" ? 0 : event.key === "End" ? count - 1 : undefined;
        if (next === undefined) return;
        event.preventDefault();
        options[next]?.focus();
      },
    },
  };
}
