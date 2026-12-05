import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion, type TargetAndTransition } from "framer-motion";
import { cn } from "../lib/cn";
import { EASE_OUT } from "../lib/motion";

/*
 * Accessible dialog: focus moves inside on open and is trapped there, Esc closes,
 * focus returns to whatever opened it, and the page behind doesn't scroll.
 * Nested dialogs work: only the topmost one reacts to Esc / Tab.
 * variant="drawer" slides in from the right and keeps the page visible (live preview).
 */

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), iframe, video[controls], [tabindex]:not([tabindex="-1"])';

const openStack: number[] = [];
let nextId = 0;

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  /** id of the element that names the dialog (usually its heading). */
  labelledBy?: string;
  /** Used instead of labelledBy when there's no visible heading. */
  label?: string;
  variant?: "center" | "drawer";
  size?: "sm" | "md" | "lg" | "xl";
  children: ReactNode;
}

const SIZES = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-5xl",
};

export function Modal(props: ModalProps) {
  return createPortal(<AnimatePresence>{props.open ? <ModalPanel key="modal" {...props} /> : null}</AnimatePresence>, document.body);
}

function ModalPanel({ onClose, labelledBy, label, variant = "center", size = "lg", children }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  const reduce = useReducedMotion() ?? false;
  const drawer = variant === "drawer";

  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const id = ++nextId;
    openStack.push(id);
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    const first = panel?.querySelector<HTMLElement>("[data-autofocus]") ?? panel?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? panel)?.focus({ preventScroll: true });

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (openStack[openStack.length - 1] !== id || !panel) return;
      if (e.key === "Escape") {
        e.preventDefault();
        closeRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.getClientRects().length > 0);
      if (items.length === 0) {
        e.preventDefault();
        panel.focus();
        return;
      }
      const firstEl = items[0];
      const lastEl = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === firstEl || active === panel)) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && active === lastEl) {
        e.preventDefault();
        firstEl.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      const index = openStack.indexOf(id);
      if (index >= 0) openStack.splice(index, 1);
      if (openStack.length === 0) document.body.style.overflow = previousOverflow;
      opener?.focus({ preventScroll: true });
    };
  }, []);

  const panelMotion: { initial: TargetAndTransition; animate: TargetAndTransition; exit: TargetAndTransition } = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : drawer
      ? { initial: { x: "100%" }, animate: { x: 0 }, exit: { x: "100%", transition: { duration: 0.22, ease: EASE_OUT } } }
      : {
          initial: { opacity: 0, y: 16, scale: 0.98 },
          animate: { opacity: 1, y: 0, scale: 1 },
          exit: { opacity: 0, y: 8, scale: 0.98, transition: { duration: 0.16 } },
        };

  return (
    <div className="fixed inset-0 z-[100] flex" role="presentation">
      <motion.div
        aria-hidden="true"
        className={cn("absolute inset-0", drawer ? "bg-black/25" : "bg-black/60 backdrop-blur-sm")}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.15 } }}
        onClick={() => closeRef.current()}
      />
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-label={labelledBy ? undefined : label}
        tabIndex={-1}
        className={cn(
          "glass-strong relative flex flex-col overflow-hidden outline-none",
          drawer
            ? "ml-auto h-full w-full max-w-md sm:rounded-l-3xl"
            : cn("m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] rounded-3xl", SIZES[size]),
        )}
        transition={{ duration: 0.35, ease: EASE_OUT }}
        {...panelMotion}
      >
        {children}
      </motion.div>
    </div>
  );
}
