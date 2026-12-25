import { useEffect, useState } from "react";
import { Check, Copy, X } from "lucide-react";
import { CLIENT_PATHS } from "@/config/paths";
import { buildShareUrl } from "@/utils/share";
import { qrMatrix } from "../utils/qr";

interface Props {
  roomCode: string;
  isPublic: boolean;
  onClose: () => void;
}

export const RoomShareSheet = ({ roomCode, isPublic, onClose }: Props) => {
  const [copied, setCopied] = useState(false);
  const link = buildShareUrl(`/${CLIENT_PATHS.ROOMS}/${roomCode}`);
  const matrix = qrMatrix(link);
  const size = matrix.length;
  const cell = 4;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const copy = async () => {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-overlay/65 backdrop-blur-sm p-4 sm:items-center"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Chia sẻ phòng"
        onClick={(event) => event.stopPropagation()}
        className="relative overflow-hidden bg-popover/95 text-popover-foreground backdrop-blur-2xl border border-border/75 shadow-floating w-full max-w-sm rounded-3xl"
      >
        <div
          aria-hidden="true"
          className="h-0.5 w-full bg-gradient-to-r from-transparent via-primary/55 to-transparent"
        />
        <div className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-base font-bold tracking-tight text-foreground">
              Chia sẻ phòng
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-2 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Đóng"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
          <div className="mx-auto mb-4 w-fit rounded-2xl bg-media-fg p-3 ring-1 ring-border/60 shadow-raised">
            <svg
              width={size * cell}
              height={size * cell}
              viewBox={`0 0 ${size} ${size}`}
              role="img"
              aria-label="Mã QR phòng"
            >
              {matrix.flatMap((row, y) =>
                row.map((dark, x) =>
                  dark ? (
                    <rect
                      key={`${x}-${y}`}
                      x={x}
                      y={y}
                      width="1"
                      height="1"
                      className="fill-media-bg"
                    />
                  ) : null,
                ),
              )}
            </svg>
          </div>
          <p className="rounded-xl bg-surface-1 border border-border/60 py-2.5 text-center font-mono tabular-nums text-2xl font-bold tracking-[0.28em] text-foreground">
            {roomCode}
          </p>
          <p className="mt-2.5 text-center text-xs text-muted-foreground leading-relaxed">
            {isPublic
              ? "Gửi link hoặc mã phòng. Mật khẩu không nằm trong link."
              : "Phòng riêng: gửi link kèm mật khẩu riêng, không dán mật khẩu vào đường dẫn."}
          </p>
          <button
            type="button"
            onClick={() => void copy()}
            className="pressable mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground shadow-brand hover:bg-primary/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {copied ? (
              <Check className="size-4" aria-hidden="true" />
            ) : (
              <Copy className="size-4" aria-hidden="true" />
            )}
            {copied ? "Đã chép link" : "Chép link phòng"}
          </button>
        </div>
      </div>
    </div>
  );
};
