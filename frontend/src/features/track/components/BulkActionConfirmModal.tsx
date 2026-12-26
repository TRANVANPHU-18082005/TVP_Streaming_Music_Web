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
import {
  AlertTriangle,
  AudioWaveform,
  Check,
  FileText,
  Film,
  Globe,
  Loader2,
  Lock,
  Mic2,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from "lucide-react";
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

export interface BulkActionConfirmPayload {
  status?: TrackStatus;
  errorReason?: string;
  isPublic?: boolean;
  isExplicit?: boolean;
  tasks?: string[];
}

export interface BulkActionConfig {
  type: BulkActionType;
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  isDestructive?: boolean;
}

const STATUS_META: Record<TrackStatus, { label: string; dotClass: string }> = {
  pending: { label: "Chờ xử lý", dotClass: "bg-warning" },
  processing: { label: "Đang xử lý", dotClass: "bg-info" },
  ready: { label: "Sẵn sàng", dotClass: "bg-success" },
  failed: { label: "Thất bại", dotClass: "bg-destructive" },
};

const CUSTOM_TASK_OPTIONS = [
  {
    id: "ai",
    label: "Phân tích AI Metadata",
    desc: "Cảm xúc, nhịp độ, từ khóa tương đồng",
    Icon: Sparkles,
  },
  {
    id: "lyrics",
    label: "Lấy lời bài hát",
    desc: "Tìm và đồng bộ lời từ LRCLIB",
    Icon: FileText,
  },
  {
    id: "mood",
    label: "Video nền (Mood)",
    desc: "Ghép video nền phù hợp tâm trạng",
    Icon: Film,
  },
  {
    id: "karaoke",
    label: "Căn nhịp Karaoke",
    desc: "Tạo mốc thời gian hát karaoke",
    Icon: Mic2,
  },
  {
    id: "transcode",
    label: "Xử lý âm thanh (HLS)",
    desc: "Mã hóa lại playlist AAC 10s",
    Icon: AudioWaveform,
  },
] as const;

const SUGGESTED_CUSTOM_TASKS = ["ai", "lyrics", "mood"];

function getHeaderIcon(type: BulkActionType, isDestructive?: boolean) {
  if (isDestructive || type === "delete") {
    return {
      Icon: Trash2,
      boxClass: "bg-destructive/10 text-destructive border-destructive/25",
    };
  }
  switch (type) {
    case "public":
      return {
        Icon: Globe,
        boxClass: "bg-success/10 text-success border-success/25",
      };
    case "explicit":
      return {
        Icon: ShieldCheck,
        boxClass: "bg-warning/10 text-warning border-warning/25",
      };
    case "status":
      return {
        Icon: SlidersHorizontal,
        boxClass: "bg-info/10 text-info border-info/25",
      };
    case "custom_retry":
    case "retry_ai":
    case "retry_mood":
      return {
        Icon: Sparkles,
        boxClass: "bg-primary/10 text-primary border-primary/25",
      };
    default:
      return {
        Icon: RefreshCw,
        boxClass: "bg-primary/10 text-primary border-primary/25",
      };
  }
}

interface BulkActionConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (data?: BulkActionConfirmPayload) => void;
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
  const [isPublic, setIsPublic] = useState<boolean>(true);
  const [isExplicit, setIsExplicit] = useState<boolean>(true);
  const [selectedTasks, setSelectedTasks] = useState<string[]>(
    SUGGESTED_CUSTOM_TASKS,
  );

  useEffect(() => {
    if (isOpen) {
      setStatus("ready");
      setErrorReason("");
      setIsPublic(true);
      setIsExplicit(true);
      setSelectedTasks(SUGGESTED_CUSTOM_TASKS);
    }
  }, [isOpen]);

  if (!config) return null;

  const { Icon: HeaderIcon, boxClass } = getHeaderIcon(
    config.type,
    config.isDestructive,
  );

  const toggleTask = (taskId: string) => {
    setSelectedTasks((prev) =>
      prev.includes(taskId)
        ? prev.filter((id) => id !== taskId)
        : [...prev, taskId],
    );
  };

  const handleConfirm = () => {
    switch (config.type) {
      case "status":
        onConfirm({
          status,
          errorReason: status === "failed" ? errorReason.trim() : undefined,
        });
        break;
      case "public":
        onConfirm({ isPublic });
        break;
      case "explicit":
        onConfirm({ isExplicit });
        break;
      case "custom_retry":
        if (selectedTasks.length === 0) return;
        onConfirm({ tasks: selectedTasks });
        break;
      default:
        onConfirm();
    }
  };

  const isConfirmDisabled =
    isPending ||
    (config.type === "status" &&
      status === "failed" &&
      errorReason.length > 500) ||
    (config.type === "custom_retry" && selectedTasks.length === 0);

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
              <SelectContent className="bg-popover border-border shadow-floating rounded-xl z-[140]">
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

    if (config.type === "public") {
      return (
        <div className="space-y-3 py-4">
          <p className="text-sm text-muted-foreground">
            Chọn chế độ hiển thị cho{" "}
            <strong className="text-foreground font-mono">{count}</strong> bài
            hát đã chọn:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <ChoiceCard
              active={isPublic}
              onClick={() => setIsPublic(true)}
              icon={<Globe className="size-4" />}
              title="Công khai"
              desc="Hiển thị với mọi người nghe"
              activeTone="bg-success/10 border-success/40 text-success"
            />
            <ChoiceCard
              active={!isPublic}
              onClick={() => setIsPublic(false)}
              icon={<Lock className="size-4" />}
              title="Riêng tư"
              desc="Ẩn khỏi danh sách công khai"
              activeTone="bg-warning/10 border-warning/40 text-warning"
            />
          </div>
        </div>
      );
    }

    if (config.type === "explicit") {
      return (
        <div className="space-y-3 py-4">
          <p className="text-sm text-muted-foreground">
            Cập nhật nhãn nội dung 18+ cho{" "}
            <strong className="text-foreground font-mono">{count}</strong> bài
            hát đã chọn:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <ChoiceCard
              active={isExplicit}
              onClick={() => setIsExplicit(true)}
              icon={<ShieldCheck className="size-4" />}
              title="Gắn nhãn 18+"
              desc="Đánh dấu nội dung nhạy cảm"
              activeTone="bg-destructive/10 border-destructive/40 text-destructive"
            />
            <ChoiceCard
              active={!isExplicit}
              onClick={() => setIsExplicit(false)}
              icon={<ShieldOff className="size-4" />}
              title="Gỡ nhãn 18+"
              desc="Nội dung phổ thông mọi lứa tuổi"
              activeTone="bg-success/10 border-success/40 text-success"
            />
          </div>
        </div>
      );
    }

    if (config.type === "custom_retry") {
      return (
        <div className="space-y-3.5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">
              Tối ưu chỉ tải audio một lần ·{" "}
              <strong className="font-mono text-foreground">
                {selectedTasks.length}/{CUSTOM_TASK_OPTIONS.length}
              </strong>{" "}
              bước đã chọn
            </p>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelectedTasks(SUGGESTED_CUSTOM_TASKS)}
                className="h-7 px-2.5 rounded-lg text-[11px] font-semibold"
              >
                Gợi ý (AI + Lời + Mood)
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  setSelectedTasks(CUSTOM_TASK_OPTIONS.map((t) => t.id))
                }
                className="h-7 px-2.5 rounded-lg text-[11px] font-semibold"
              >
                Chọn tất cả
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2">
            {CUSTOM_TASK_OPTIONS.map(({ id, label, desc, Icon }) => {
              const checked = selectedTasks.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => toggleTask(id)}
                  className={cn(
                    "flex items-center gap-3 p-3 rounded-xl border text-left transition-all",
                    checked
                      ? "bg-primary/10 border-primary/40 shadow-sm"
                      : "bg-card border-border/60 hover:bg-surface-1 hover:border-border",
                  )}
                >
                  <div
                    className={cn(
                      "size-9 rounded-lg flex items-center justify-center shrink-0 border",
                      checked
                        ? "bg-primary/15 border-primary/30 text-primary"
                        : "bg-surface-2 border-border/50 text-muted-foreground",
                    )}
                  >
                    <Icon className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground leading-tight">
                      {label}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                      {desc}
                    </p>
                  </div>
                  <div
                    className={cn(
                      "size-5 rounded-md border flex items-center justify-center shrink-0 transition-colors",
                      checked
                        ? "bg-primary border-primary text-primary-foreground"
                        : "border-border bg-surface-1",
                    )}
                  >
                    {checked && <Check className="size-3.5 stroke-[2.5]" />}
                  </div>
                </button>
              );
            })}
          </div>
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
      <DialogContent className="w-[95vw] sm:max-w-[490px] max-h-[90dvh] flex flex-col gap-0 p-0 overflow-hidden bg-background border-border/70 shadow-floating rounded-2xl z-[100]">
        <DialogHeader className="px-6 py-4 border-b border-border/60 bg-card shrink-0">
          <div className="flex items-center gap-3 text-left">
            <div
              className={cn(
                "size-10 rounded-xl border flex items-center justify-center shrink-0",
                boxClass,
              )}
            >
              <HeaderIcon className="size-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="font-display text-lg font-extrabold text-foreground leading-tight">
                {config.title}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Đang áp dụng cho{" "}
                <span className="font-mono font-semibold text-foreground">
                  {count}
                </span>{" "}
                bài hát.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="px-6 flex-1 min-h-0 overflow-y-auto scrollbar-thin">
          {renderContent()}
        </div>

        <DialogFooter className="px-6 py-4 border-t border-border/60 bg-card gap-2.5 shrink-0 flex-col-reverse sm:flex-row">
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
            disabled={isConfirmDisabled}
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

const ChoiceCard = ({
  active,
  onClick,
  icon,
  title,
  desc,
  activeTone,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
  desc: string;
  activeTone: string;
}) => (
  <button
    type="button"
    role="radio"
    aria-checked={active}
    onClick={onClick}
    className={cn(
      "flex flex-col gap-2 p-3.5 rounded-xl border text-left transition-all",
      active
        ? cn("shadow-sm", activeTone)
        : "bg-card border-border/60 text-foreground hover:bg-surface-1 hover:border-border",
    )}
  >
    <div className="flex items-center justify-between w-full">
      <div
        className={cn(
          "size-8 rounded-lg flex items-center justify-center",
          active ? "bg-background/70" : "bg-surface-2 text-muted-foreground",
        )}
      >
        {icon}
      </div>
      <div
        className={cn(
          "size-4 rounded-full border-2 flex items-center justify-center",
          active ? "border-current" : "border-border",
        )}
      >
        {active && <span className="size-2 rounded-full bg-current" />}
      </div>
    </div>
    <div>
      <p className="text-sm font-bold leading-tight text-foreground">{title}</p>
      <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
        {desc}
      </p>
    </div>
  </button>
);
