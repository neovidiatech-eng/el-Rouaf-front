import { ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, MoreVertical } from "lucide-react";

export interface ActionItem {
  key: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
  loading?: boolean;
  /** Draws a divider above this item. */
  divider?: boolean;
}

interface Props {
  items: ActionItem[];
  isRtl: boolean;
  /** Visual style of the trigger: "overlay" sits on top of an image, "plain" sits in a table row. */
  variant?: "overlay" | "plain";
  label?: string;
}

const MENU_WIDTH = 190;
const GAP = 6;

/**
 * Three-dots menu rendered in a portal, so it is never clipped by a card's
 * `overflow-hidden` or a table's horizontal scroll container.
 */
export default function ActionsMenu({ items, isRtl, variant = "plain", label = "Actions" }: Props) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const place = () => {
      const rect = triggerRef.current!.getBoundingClientRect();
      const menuHeight = menuRef.current?.offsetHeight ?? 0;
      // Align the menu's inline-start edge with the trigger's inline-start edge.
      let left = isRtl ? rect.right - MENU_WIDTH : rect.left;
      left = Math.min(Math.max(8, left), window.innerWidth - MENU_WIDTH - 8);
      // Open downwards, or upwards when there is not enough room below.
      let top = rect.bottom + GAP;
      if (menuHeight && top + menuHeight > window.innerHeight - 8) top = Math.max(8, rect.top - GAP - menuHeight);
      setPosition({ top, left });
    };
    place();
    // A second pass once the menu has rendered and its height is known.
    const frame = requestAnimationFrame(place);
    return () => cancelAnimationFrame(frame);
  }, [open, isRtl]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      close();
    };
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && close();
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  const triggerClass =
    variant === "overlay"
      ? `bg-white/95 shadow-sm backdrop-blur hover:bg-white ${open ? "ring-2 ring-primary/40" : ""}`
      : `hover:bg-gray-100 ${open ? "bg-gray-100" : ""}`;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(event) => {
          event.stopPropagation();
          setOpen((value) => !value);
        }}
        className={`flex h-8 w-8 items-center justify-center rounded-lg text-gray-700 transition-colors ${triggerClass}`}
      >
        <MoreVertical className="h-4 w-4" />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            dir={isRtl ? "rtl" : "ltr"}
            onClick={(event) => event.stopPropagation()}
            style={{ top: position?.top ?? -9999, left: position?.left ?? -9999, width: MENU_WIDTH }}
            className="fixed z-[100] rounded-xl border border-gray-100 bg-white p-1 shadow-xl animate-in fade-in zoom-in-95 duration-100"
          >
            {items.map((item) => (
              <MenuRow key={item.key} item={item} onDone={() => setOpen(false)} />
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}

function MenuRow({ item, onDone }: { item: ActionItem; onDone: () => void }): ReactNode {
  const Icon = item.loading ? Loader2 : item.icon;
  return (
    <>
      {item.divider && <div className="my-1 h-px bg-gray-100" />}
      <button
        type="button"
        role="menuitem"
        disabled={item.disabled || item.loading}
        onClick={() => {
          onDone();
          item.onClick();
        }}
        className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-start text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
          item.danger ? "text-red-600 hover:bg-red-50" : "text-gray-700 hover:bg-gray-50"
        }`}
      >
        <Icon className={`h-4 w-4 shrink-0 ${item.loading ? "animate-spin" : item.danger ? "" : "text-gray-400"}`} />
        <span className="truncate">{item.label}</span>
      </button>
    </>
  );
}
