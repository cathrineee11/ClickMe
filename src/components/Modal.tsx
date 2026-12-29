import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/utils/cn";

type ModalProps = {
  kicker: string;
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
};

/**
 * A small, accessible pop-up used by the party arcade. Closes on Escape,
 * backdrop click or the X button, and locks page scrolling while open.
 */
export function Modal({ kicker, title, onClose, children, className }: ModalProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[80] overflow-y-auto overscroll-contain">
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-[#030a15]/80 backdrop-blur-md modal-fade"
        onClick={onClose}
      />
      <div className="relative flex min-h-full items-center justify-center p-4 py-6 sm:p-6">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="arcade-modal-title"
          className={cn("modal-panel", className)}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="eyebrow text-skyblue-300/80">{kicker}</p>
              <h2
                id="arcade-modal-title"
                className="mt-2 font-display text-[1.9rem] leading-[1.05] font-medium tracking-[-0.02em] text-cream sm:text-4xl"
              >
                {title}
              </h2>
            </div>
            <button
              type="button"
              autoFocus
              onClick={onClose}
              aria-label="Close pop-up"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.05] text-skyblue-200/80 transition hover:border-white/25 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-skyblue-300"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
