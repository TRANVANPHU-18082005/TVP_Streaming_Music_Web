import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { TRACK_STATUS_OPTIONS, TrackStatus } from "../schemas/track.schema";

export type BulkActionType =
  | "delete"
  | "retry_transcode"
  | "retry_lyrics"
  | "retry_karaoke"
  | "retry_mood"
  | "retry_full"
  | "retry_ai"
  | "public"
  | "explicit"
  | "status"
  | "custom_retry";

export interface BulkActionConfig {
  type: BulkActionType;
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  isDestructive?: boolean;
}

const STATUS_META: Record<
  TrackStatus,
  { label: string; dotClass: string }
> = {
  pending: { label: "Chờ xử lý", dotClass: "bg-warning" },
  processing: { label: "Đang xử lý", dotClass: "bg-info" },
  ready: { label: "Sẵn sàng", dotClass: "bg-success" },
  failed: { label: "Thất bại", dotClass: "bg-destructive" },
};

interface BulkActionConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (data?: { status: TrackStatus; errorReason?: string }) => void;
  config: BulkActionConfig | null;
  count: number;
  isPending: boolean;
}

export const BulkActionConfirmModal: React.FC<BulkActionConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  config,
  count,
  isPending,
}) => {
  const [status, setStatus] = useState<TrackStatus>("ready");
  const [errorReason, setErrorReason] = useState("");

  useEffect(() => {
    if (isOpen) {
      setStatus("ready");
      setErrorReason("");
    }
  }, [isOpen]);

  if (!config) return null;

  const handleConfirm = () => {
    if (config.type === "status") {
      onConfirm({
        status,
        errorReason: status === "failed" ? errorReason.trim() : undefined,
      });
    } else {
      onConfirm();
    }
  };

  const renderContent = () => {
    if (config.type === "status") {
      return (
        <div className="space-y-4 py-4">
          <p className="text-sm text-muted-foreground">
            Chọn trạng thái mới cho{" "}
            <strong className="text-foreground font-mono">{count}</strong> bài
            hát đã chọn:
          </p>
          <div className="space-y-2">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Trạng thái xử lý
            </Label>
            <Select
              value={status}
              onValueChange={(val) => setStatus(val as TrackStatus)}
            >
              <SelectTrigger className="w-full h-11 rounded-xl bg-surface-1/60 border-border/70 font-semibold">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border shadow-floating rounded-xl z-[200]">
                {TRACK_STATUS_OPTIONS.map((opt) => (
                  <SelectItem key={opt} value={opt}>
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "size-2 rounded-full shrink-0",
                          STATUS_META[opt].dotClass,
                        )}
                      />
                      <span>{STATUS_META[opt].label}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {status === "failed" && (
            <div className="space-y-2 animate-fade-up animation-fill-both">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Lý do lỗi (Tùy chọn)
              </Label>
              <Textarea
                value={errorReason}
                onChange={(e) => setErrorReason(e.target.value)}
                placeholder="Nhập lý do lỗi để hiển thị..."
                maxLength={500}
                className="min-h-[88px] rounded-xl bg-surface-1/60 border-border/70 resize-none"
              />
              <p className="text-[11px] font-mono text-muted-foreground text-right tabular-nums">
                {errorReason.length}/500
              </p>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="space-y-4 py-4">
        {config.description ? (
          config.description
        ) : (
          <p className="text-sm text-muted-foreground">
            Bạn có chắc chắn muốn thực hiện hành động này cho{" "}
            <strong className="text-foreground font-mono">{count}</strong> bài
            hát đã chọn?
          </p>
        )}
        {config.isDestructive && (
          <div className="bg-destructive/10 p-3 rounded-xl border border-destructive/25 flex items-start gap-2.5 text-destructive">
            <AlertTriangle className="size-4 shrink-0 mt-0.5" />
            <span className="font-medium text-xs leading-relaxed">
              Cảnh báo: Hành động này không thể hoàn tác. Vui lòng kiểm tra kỹ
              trước khi xác nhận.
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => !isPending && !open && onClose()}
    >
      <DialogContent className="w-[95vw] sm:max-w-[460px] p-0 overflow-hidden bg-background border-border/70 shadow-floating rounded-2xl z-[100]">
        <DialogHeader className="px-6 py-4 border-b border-border/60 bg-card shrink-0">
          <DialogTitle className="font-display text-lg font-extrabold text-foreground">
            {config.title}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Đang áp dụng cho{" "}
            <span className="font-mono font-semibold text-foreground">
              {count}
            </span>{" "}
            bài hát.
          </DialogDescription>
        </DialogHeader>

        <div className="px-6">{renderContent()}</div>

        <DialogFooter className="px-6 py-4 border-t border-border/60 bg-card gap-2.5 flex-col-reverse sm:flex-row">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isPending}
            className="font-bold rounded-xl w-full sm:w-auto h-10"
          >
            Hủy bỏ
          </Button>
          <Button
            type="button"
            onClick={handleConfirm}
            disabled={
              isPending ||
              (config.type === "status" &&
                status === "failed" &&
                errorReason.length > 500)
            }
            variant={config.isDestructive ? "destructive" : "default"}
            className={cn(
              "font-bold rounded-xl px-6 w-full sm:w-auto h-10",
              !config.isDestructive && "shadow-brand",
            )}
          >
            {isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
            {config.confirmLabel || "Xác nhận"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
