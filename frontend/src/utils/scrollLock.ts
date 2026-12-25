export interface ScrollLockOptions {
  /** Also lock `document.body.style.touchAction = "none"` (e.g. prevent iOS bounce). */
  lockTouchAction?: boolean;
  /** Compensate desktop scrollbar width via `document.body.style.paddingRight`. */
  compensateScrollbar?: boolean;
}

interface ScrollLockEntry {
  source: string;
  lockTouchAction: boolean;
  compensateScrollbar: boolean;
}

const activeLocks = new Map<number, ScrollLockEntry>();
let nextLockId = 1;

let savedOverflow = "";
let savedTouchAction = "";
let savedPaddingRight = "";
let measuredScrollbarWidth = 0;

function syncBodyStyles(): void {
  if (typeof document === "undefined") return;

  if (activeLocks.size === 0) {
    document.body.style.overflow = savedOverflow;
    document.body.style.touchAction = savedTouchAction;
    document.body.style.paddingRight = savedPaddingRight;
    savedOverflow = "";
    savedTouchAction = "";
    savedPaddingRight = "";
    measuredScrollbarWidth = 0;
    return;
  }

  let anyTouchLock = false;
  let anyCompensate = false;
  for (const entry of activeLocks.values()) {
    if (entry.lockTouchAction) anyTouchLock = true;
    if (entry.compensateScrollbar) anyCompensate = true;
  }

  document.body.style.overflow = "hidden";
  document.body.style.touchAction = anyTouchLock ? "none" : savedTouchAction;
  document.body.style.paddingRight =
    anyCompensate && measuredScrollbarWidth > 0
      ? `${measuredScrollbarWidth}px`
      : savedPaddingRight;
}

/**
 * Acquire a reference-counted scroll lock on `document.body`.
 * Returns an idempotent `release()` function. Safe with nested overlays,
 * out-of-order unmount/exit animations, and React StrictMode double-mounts.
 */
export function acquireScrollLock(
  source: string,
  options: ScrollLockOptions = {},
): () => void {
  if (typeof document === "undefined") {
    return () => {};
  }

  const id = nextLockId++;
  const wasEmpty = activeLocks.size === 0;

  if (wasEmpty) {
    const currentOverflow = document.body.style.overflow;
    const currentTouchAction = document.body.style.touchAction;
    // Normalize stale locked values so releasing the last lock always unlocks scroll.
    savedOverflow = currentOverflow === "hidden" ? "" : currentOverflow;
    savedTouchAction = currentTouchAction === "none" ? "" : currentTouchAction;
    savedPaddingRight = document.body.style.paddingRight;
    measuredScrollbarWidth =
      typeof window !== "undefined"
        ? Math.max(0, window.innerWidth - document.documentElement.clientWidth)
        : 0;
  }

  activeLocks.set(id, {
    source,
    lockTouchAction: Boolean(options.lockTouchAction),
    compensateScrollbar: Boolean(options.compensateScrollbar),
  });

  syncBodyStyles();

  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeLocks.delete(id);
    syncBodyStyles();
  };
}

export function getActiveScrollLockCount(): number {
  return activeLocks.size;
}

export function resetAllScrollLocks(): void {
  activeLocks.clear();
  syncBodyStyles();
}
