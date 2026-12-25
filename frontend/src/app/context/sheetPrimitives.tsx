import { memo, useEffect } from "react";
import { motion, type Variants, type PanInfo } from "framer-motion";
import { cn } from "@/lib/utils";

// SPRING PRESETS & VARIANTS (shared across sheets)
export const SP = {
  snappy: { type: "spring", stiffness: 440, damping: 28 } as const,
  pop: { type: "spring", stiffness: 520, damping: 24 } as const,
  sheet: { type: "spring", stiffness: 300, damping: 28, mass: 0.65 } as const,
  item: { type: "spring", stiffness: 380, damping: 30 } as const,
} as const;

const SHEET_VARIANTS: Variants = {
  hidden: { y: "100%", opacity: 0 },
  show: { y: 0, opacity: 1 },
  exit: { y: "100%", opacity: 0 },
};

// Shared: sheet backdrop
export const SheetBackdrop = memo(
  ({ onClick, zIndex = 90 }: { onClick: () => void; zIndex?: number }) => (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 bg-overlay/65 backdrop-blur-sm"
      style={{ zIndex }}
      onClick={onClick}
      aria-hidden="true"
    />
  ),
);
SheetBackdrop.displayName = "SheetBackdrop";

// Shared: handle bar
export const HandleBar = memo(() => (
  <div className="flex justify-center pt-3 pb-1 shrink-0">
    <motion.div
      className="h-1 rounded-full bg-muted-foreground/30"
      style={{ width: 36 }}
      whileHover={{
        width: 48,
        backgroundColor: "hsl(var(--muted-foreground) / 0.5)",
      }}
      transition={{ duration: 0.15 }}
      aria-hidden="true"
    />
  </div>
));
HandleBar.displayName = "HandleBar";

// Shared: action button row
export interface ActionItem {
  icon: React.ElementType;
  label: string;
  onClick: () => void;
  variant?: "default" | "danger" | "active";
  disabled?: boolean;
}

export const ActionButton = memo(
  ({
    icon: Icon,
    label,
    onClick,
    variant = "default",
    disabled,
  }: ActionItem) => (
    <motion.button
      type="button"
      whileTap={{ scale: 0.985 }}
      transition={SP.snappy}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "group w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl",
        "transition-colors text-left",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        "disabled:opacity-40 disabled:pointer-events-none",
        variant === "default" &&
          "text-foreground/90 hover:text-foreground hover:bg-surface-1/80",
        variant === "danger" && "text-destructive hover:bg-destructive/10",
        variant === "active" &&
          "text-primary bg-primary/[0.06] hover:bg-primary/10",
      )}
    >
      <span
        className={cn(
          "size-9 rounded-xl flex items-center justify-center shrink-0 transition-colors",
          variant === "default" &&
            "bg-surface-1/90 text-muted-foreground group-hover:bg-accent group-hover:text-foreground",
          variant === "danger" && "bg-destructive/10 text-destructive",
          variant === "active" && "bg-primary/15 text-primary",
        )}
      >
        <Icon className="size-4.5 shrink-0" aria-hidden="true" />
      </span>
      <span
        className={cn(
          "text-sm leading-snug truncate",
          variant === "active" ? "font-semibold" : "font-medium",
        )}
      >
        {label}
      </span>
    </motion.button>
  ),
);
ActionButton.displayName = "ActionButton";

// Shared: cancel footer
export const CancelFooter = memo(({ onClose }: { onClose: () => void }) => (
  <div className="border-t border-border/50 px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] shrink-0">
    <motion.button
      type="button"
      whileTap={{ scale: 0.97 }}
      transition={SP.snappy}
      onClick={onClose}
      className="w-full py-2.5 rounded-xl bg-secondary text-secondary-foreground text-sm font-semibold hover:bg-secondary/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      Hủy
    </motion.button>
  </div>
));
CancelFooter.displayName = "CancelFooter";

// Shared: sheet wrapper
interface SheetWrapperProps {
  ariaLabel: string;
  zIndex?: number;
  className?: string;
  disableEscape?: boolean;
  children: React.ReactNode;
  onClose: () => void;
}

export const SheetWrapper = memo(
  ({
    ariaLabel,
    zIndex = 91,
    className,
    disableEscape = false,
    children,
    onClose,
  }: SheetWrapperProps) => {
    useEffect(() => {
      if (disableEscape) return;
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") onClose();
      };
      document.addEventListener("keydown", onKeyDown);
      return () => document.removeEventListener("keydown", onKeyDown);
    }, [disableEscape, onClose]);

    return (
      <motion.div
        key="sheet"
        variants={SHEET_VARIANTS}
        initial="hidden"
        animate="show"
        exit="exit"
        transition={SP.sheet}
        className={cn(
          "fixed bottom-0 inset-x-0 mx-auto w-full sm:max-w-md sm:bottom-4 bg-popover/95 text-popover-foreground backdrop-blur-2xl border-t sm:border border-border/75 rounded-t-3xl sm:rounded-3xl shadow-floating overflow-hidden",
          className,
        )}
        style={{ zIndex }}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.28 }}
        dragMomentum={false}
        onDragEnd={(_event: unknown, info: PanInfo) => {
          if (info.offset.y > 60 || info.velocity.y > 400) onClose();
        }}
      >
        <div
          aria-hidden="true"
          className="h-0.5 w-full bg-gradient-to-r from-transparent via-primary/55 to-transparent shrink-0"
        />
        {children}
      </motion.div>
    );
  },
);
SheetWrapper.displayName = "SheetWrapper";

// Queue sheet primitives
export const QS_BACKDROP_Z = 94;
export const QS_SHEET_Z = 95;

export const QsBackdrop = memo(({ onClick }: { onClick: () => void }) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.2 }}
    className="absolute inset-0 bg-overlay/65 backdrop-blur-sm"
    style={{ zIndex: QS_BACKDROP_Z }}
    onClick={onClick}
    aria-hidden="true"
  />
));
QsBackdrop.displayName = "QsBackdrop";

export const QsHandleBar = memo(() => (
  <div className="flex justify-center pt-3 pb-1 shrink-0">
    <motion.div
      className="h-1 rounded-full bg-muted-foreground/30"
      style={{ width: 36 }}
      whileHover={{
        width: 48,
        backgroundColor: "hsl(var(--muted-foreground) / 0.5)",
      }}
      transition={{ duration: 0.15 }}
      aria-hidden="true"
    />
  </div>
));
QsHandleBar.displayName = "QsHandleBar";

export default {} as const;
