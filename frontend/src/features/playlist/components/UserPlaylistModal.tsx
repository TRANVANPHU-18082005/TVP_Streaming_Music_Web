import { useEffect, useMemo, memo, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Plus,
  Loader2,
  Globe,
  Lock,
  Link as LinkIcon,
  CheckCircle2,
  Type,
  Music2,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { acquireScrollLock } from "@/utils/scrollLock";
import React from "react";
import { usePlaylistMutations } from "../hooks/usePlaylistMutations";

const LABEL_CLASS =
  "text-overline text-muted-foreground flex items-center gap-1.5 w-fit mb-2";

const MODAL_SPRING = {
  type: "spring",
  stiffness: 400,
  damping: 32,
} as const;

const TITLE_SUGGESTIONS = [
  "Chill đêm khuya",
  "Tập trung làm việc",
  "Nhạc đi đường",
  "Ballad buồn",
] as const;

const VISIBILITY_OPTIONS = [
  {
    id: "public",
    label: "Công khai",
    desc: "Mọi người đều có thể nghe",
    icon: Globe,
    token: "--success",
  },
  {
    id: "private",
    label: "Riêng tư",
    desc: "Chỉ mình bạn xem được",
    icon: Lock,
    token: "--warning",
  },
  {
    id: "unlisted",
    label: "Bảo mật link",
    desc: "Chỉ ai có link mới xem",
    icon: LinkIcon,
    token: "--info",
  },
] as const;

type VisibilityId = (typeof VISIBILITY_OPTIONS)[number]["id"];

interface UserPlaylistModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit?: (data: { title?: string; visibility?: string }) => Promise<void>;
  isPending?: boolean;
}

interface FormValues {
  title: string;
  visibility: VisibilityId;
}

const SectionBlock = memo(
  ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="space-y-3">
      <h4 className="text-overline text-muted-foreground">{title}</h4>
      {children}
    </div>
  ),
);
SectionBlock.displayName = "SectionBlock";

const VisibilityCard = memo(
  ({
    option,
    isSelected,
    onSelect,
  }: {
    option: (typeof VISIBILITY_OPTIONS)[number];
    isSelected: boolean;
    onSelect: (id: string) => void;
  }) => {
    const Icon = option.icon;

    return (
      <button
        type="button"
        role="radio"
        aria-checked={isSelected}
        onClick={() => onSelect(option.id)}
        className={cn(
          "relative flex flex-col gap-2.5 p-3 rounded-2xl border-2 text-left w-full",
          "transition-all duration-200 select-none",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          isSelected
            ? "shadow-raised"
            : "border-border/60 bg-surface-1/60 hover:border-border-strong hover:bg-surface-2",
        )}
        style={
          isSelected
            ? {
                background: `hsl(var(${option.token}) / 0.10)`,
                borderColor: `hsl(var(${option.token}) / 0.45)`,
              }
            : undefined
        }
      >
        <div className="flex items-center justify-between w-full">
          <div
            className={cn(
              "p-2 rounded-xl transition-all duration-200",
              !isSelected && "bg-surface-2 text-muted-foreground",
            )}
            style={
              isSelected
                ? {
                    background: `hsl(var(${option.token}) / 0.16)`,
                    color: `hsl(var(${option.token}))`,
                  }
                : undefined
            }
          >
            <Icon className="size-4" aria-hidden="true" />
          </div>

          <div
            className={cn(
              "size-5 rounded-full border-2 flex items-center justify-center transition-all shrink-0",
              !isSelected && "border-muted-foreground/30",
            )}
            style={
              isSelected
                ? {
                    borderColor: `hsl(var(${option.token}))`,
                    background: `hsl(var(${option.token}))`,
                  }
                : undefined
            }
          >
            {isSelected && (
              <CheckCircle2
                className="size-3 text-primary-foreground"
                aria-hidden="true"
              />
            )}
          </div>
        </div>

        <div className="space-y-0.5">
          <span
            className={cn(
              "text-xs font-bold block leading-tight transition-colors",
              !isSelected && "text-foreground",
            )}
            style={
              isSelected ? { color: `hsl(var(${option.token}))` } : undefined
            }
          >
            {option.label}
          </span>
          <span className="text-[10px] text-muted-foreground font-medium block leading-snug">
            {option.desc}
          </span>
        </div>
      </button>
    );
  },
);
VisibilityCard.displayName = "VisibilityCard";

const UserPlaylistModal = memo<UserPlaylistModalProps>(
  ({ isOpen, onClose, onSubmit, isPending }) => {
    const { createQuickPlaylistAsync, isCreating } = usePlaylistMutations();

    const {
      register,
      handleSubmit,
      watch,
      setValue,
      reset,
      formState: { isSubmitting },
    } = useForm<FormValues>({
      defaultValues: { title: "", visibility: "public" },
    });

    const isWorking = useMemo(
      () => isPending || isCreating || isSubmitting,
      [isPending, isCreating, isSubmitting],
    );

    const currentVisibility = watch("visibility");

    useEffect(() => {
      if (!isOpen) reset();
    }, [isOpen, reset]);

    useEffect(() => {
      if (!isOpen) return;
      return acquireScrollLock("user-playlist-modal", {
        compensateScrollbar: true,
      });
    }, [isOpen]);

    useEffect(() => {
      if (!isOpen) return;
      const handler = (e: KeyboardEvent) => {
        if (e.key === "Escape" && !isWorking) onClose();
      };
      document.addEventListener("keydown", handler);
      return () => document.removeEventListener("keydown", handler);
    }, [isOpen, isWorking, onClose]);

    const handleVisibilitySelect = useCallback(
      (id: string) =>
        setValue("visibility", id as VisibilityId, { shouldDirty: true }),
      [setValue],
    );

    const onInternalSubmit = useCallback(
      async (data: FormValues) => {
        try {
          if (onSubmit) {
            await onSubmit({
              title: data.title || undefined,
              visibility: data.visibility,
            });
          } else {
            await createQuickPlaylistAsync({
              title: data.title || undefined,
              visibility: data.visibility,
            });
          }
          onClose();
        } catch {
          // Handled globally
        }
      },
      [onSubmit, onClose, createQuickPlaylistAsync],
    );

    if (typeof document === "undefined") return null;

    return createPortal(
      <AnimatePresence>
        {isOpen && (
          <div
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-6"
            role="presentation"
          >
            <motion.div
              key="upm-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 bg-overlay/75 backdrop-blur-sm"
              onClick={!isWorking ? onClose : undefined}
              aria-hidden="true"
            />

            <motion.div
              key="upm-content"
              initial={{ opacity: 0, scale: 0.97, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={MODAL_SPRING}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="upm-heading"
              className={cn(
                "relative z-[101] w-full sm:max-w-lg",
                "flex flex-col max-h-[92dvh] sm:max-h-[88vh]",
                "rounded-t-3xl sm:rounded-2xl",
                "bg-card border border-border/70 shadow-floating overflow-hidden",
              )}
            >
              {/* Drag handle (mobile) */}
              <div
                className="sm:hidden flex justify-center pt-3 pb-1 shrink-0"
                aria-hidden="true"
              >
                <div className="w-10 h-1 rounded-full bg-border" />
              </div>

              <header className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-border/60 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-primary/10 border border-primary/20 text-primary shrink-0">
                    <Music2 className="size-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3
                      id="upm-heading"
                      className="font-display text-base font-bold text-foreground leading-tight"
                    >
                      Tạo playlist nhanh
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Bắt đầu xây dựng không gian âm nhạc của riêng bạn.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  disabled={isWorking}
                  aria-label="Đóng cửa sổ"
                  className="size-8 flex items-center justify-center rounded-full shrink-0 text-muted-foreground hover:bg-surface-2 hover:text-foreground transition-colors disabled:opacity-40"
                >
                  <X className="size-4.5" aria-hidden="true" />
                </button>
              </header>

              <div className="flex-1 overflow-y-auto scrollbar-thin p-5 sm:p-6">
                <form
                  id="upm-form"
                  onSubmit={handleSubmit(onInternalSubmit)}
                  noValidate
                  className="space-y-6"
                >
                  <SectionBlock title="Thông tin playlist">
                    <div className="space-y-2.5">
                      <label htmlFor="upm-title-input" className={LABEL_CLASS}>
                        <Type className="size-3" aria-hidden="true" />
                        Tên playlist
                      </label>
                      <Input
                        id="upm-title-input"
                        {...register("title")}
                        placeholder="Để trống để hệ thống tự đặt tên…"
                        autoComplete="off"
                        className="h-11 text-sm rounded-xl bg-surface-1/60 border-border/70 font-medium"
                      />
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {TITLE_SUGGESTIONS.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() =>
                              setValue("title", s, { shouldDirty: true })
                            }
                            className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-surface-1 border border-border/60 text-muted-foreground hover:bg-primary/10 hover:text-primary hover:border-primary/30 transition-colors"
                          >
                            + {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  </SectionBlock>

                  <div className="h-px bg-border/60" role="separator" />

                  <SectionBlock title="Chế độ hiển thị">
                    <div
                      role="radiogroup"
                      aria-label="Chọn chế độ hiển thị"
                      className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
                    >
                      {VISIBILITY_OPTIONS.map((opt) => (
                        <VisibilityCard
                          key={opt.id}
                          option={opt}
                          isSelected={currentVisibility === opt.id}
                          onSelect={handleVisibilitySelect}
                        />
                      ))}
                    </div>
                  </SectionBlock>
                </form>
              </div>

              <footer className="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-t border-border/60 bg-surface-1/40 shrink-0">
                <p className="text-xs text-muted-foreground hidden sm:block">
                  Bạn có thể chỉnh sửa chi tiết sau.
                </p>

                <div className="flex items-center gap-2.5 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isWorking}
                    className="btn-ghost btn-sm flex-1 sm:flex-none rounded-xl h-10 px-5 disabled:opacity-40"
                  >
                    Hủy
                  </button>

                  <button
                    type="submit"
                    form="upm-form"
                    disabled={isWorking}
                    className="btn-primary btn-sm flex-1 sm:flex-none rounded-xl h-10 px-5 gap-2 disabled:opacity-50 disabled:pointer-events-none"
                  >
                    {isWorking ? (
                      <>
                        <Loader2
                          className="size-3.5 animate-spin"
                          aria-hidden="true"
                        />
                        Đang tạo…
                      </>
                    ) : (
                      <>
                        <Plus className="size-3.5" aria-hidden="true" />
                        Tạo playlist
                      </>
                    )}
                  </button>
                </div>
              </footer>
            </motion.div>
          </div>
        )}
      </AnimatePresence>,
      document.body,
    );
  },
);

UserPlaylistModal.displayName = "UserPlaylistModal";
export default UserPlaylistModal;
