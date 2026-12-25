import React from "react";
import { Mic2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ModalHeaderProps {
  title: string;
  subtitle?: string;
  isDirty?: boolean;
  onClose: () => void;
}

const ModalHeader: React.FC<ModalHeaderProps> = ({
  title,
  subtitle,
  isDirty,
  onClose,
}) => (
  <div className="shrink-0 px-5 sm:px-6 py-4 border-b border-border/60 flex justify-between items-center gap-3 bg-card z-20">
    <div className="flex items-center gap-3 min-w-0">
      <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 border border-primary/20 text-primary shrink-0">
        <Mic2 className="size-5" aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h3 className="font-display text-base sm:text-lg font-bold text-foreground leading-tight truncate">
            {title}
          </h3>
          {isDirty && (
            <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-warning/15 text-warning border border-warning/30 shrink-0">
              Chưa lưu thay đổi
            </span>
          )}
        </div>
        {subtitle && (
          <p className="text-xs text-muted-foreground truncate mt-0.5">
            {subtitle}
          </p>
        )}
      </div>
    </div>
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={onClose}
      aria-label="Đóng cửa sổ"
      className="size-9 rounded-full hover:bg-surface-2 text-muted-foreground hover:text-foreground shrink-0"
    >
      <X className="size-5" aria-hidden="true" />
    </Button>
  </div>
);

export default ModalHeader;
