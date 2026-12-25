import React from "react";
import { ChevronLeft, ChevronRight, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ModalFooterProps {
  onClose: () => void;
  isPending: boolean;
  onPrevTab?: () => void;
  onNextTab?: () => void;
  submitLabel?: string;
}

const ModalFooter: React.FC<ModalFooterProps> = ({
  onClose,
  isPending,
  onPrevTab,
  onNextTab,
  submitLabel = "Lưu nghệ sĩ",
}) => (
  <div className="px-5 sm:px-6 py-3.5 flex items-center justify-between gap-3">
    <div className="flex items-center gap-2">
      {onPrevTab && (
        <Button
          variant="outline"
          type="button"
          onClick={onPrevTab}
          disabled={isPending}
          className="h-9 px-3 rounded-lg text-xs font-semibold border-border/60"
        >
          <ChevronLeft className="size-4 mr-1" aria-hidden="true" />
          <span className="hidden sm:inline">Bước trước</span>
        </Button>
      )}
      {onNextTab && (
        <Button
          variant="outline"
          type="button"
          onClick={onNextTab}
          disabled={isPending}
          className="h-9 px-3 rounded-lg text-xs font-semibold border-border/60"
        >
          <span className="hidden sm:inline">Tiếp theo</span>
          <ChevronRight className="size-4 ml-1" aria-hidden="true" />
        </Button>
      )}
    </div>

    <div className="flex items-center gap-2.5 ml-auto">
      <Button
        variant="ghost"
        type="button"
        onClick={onClose}
        disabled={isPending}
        className="font-semibold text-muted-foreground hover:text-foreground h-10 px-4 sm:px-5 rounded-xl"
      >
        Hủy bỏ
      </Button>
      <Button
        type="submit"
        form="artist-form"
        disabled={isPending}
        className="h-10 px-5 sm:px-7 rounded-xl font-bold text-sm shadow-brand transition-all"
      >
        {isPending ? (
          <Loader2 className="size-4 animate-spin mr-2" aria-hidden="true" />
        ) : (
          <Save className="size-4 mr-2" aria-hidden="true" />
        )}
        {isPending ? "Đang lưu…" : submitLabel}
      </Button>
    </div>
  </div>
);

export default ModalFooter;
