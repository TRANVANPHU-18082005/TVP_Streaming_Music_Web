import React from "react";
import { Lock, Unlock, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface BulkActionsBarProps {
  selectedCount: number;
  onClearSelection: () => void;
  onBlockSelected: () => void;
  onUnblockSelected: () => void;
  onDeleteSelected: () => void;
  isPending?: boolean;
}

export const BulkActionsBar: React.FC<BulkActionsBarProps> = ({
  selectedCount,
  onClearSelection,
  onBlockSelected,
  onUnblockSelected,
  onDeleteSelected,
  isPending = false,
}) => {
  if (selectedCount === 0) return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-bottom-10 fade-in duration-300">
      <div className="bg-popover/95 backdrop-blur-md border border-border shadow-floating rounded-2xl p-2 sm:p-3 flex flex-col sm:flex-row items-center gap-3 sm:gap-5 min-w-[300px] max-w-[92vw] overflow-x-auto">
        {/* Selection Info */}
        <div className="flex items-center gap-2.5 shrink-0">
          <Badge className="bg-primary text-primary-foreground text-xs font-bold h-7 px-3 tabular-nums">
            {selectedCount} đã chọn
          </Badge>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClearSelection}
            disabled={isPending}
            className="h-8 px-2.5 text-muted-foreground hover:text-foreground"
          >
            <X className="size-4 mr-1" />
            Bỏ chọn
          </Button>
        </div>

        <div className="h-6 w-px bg-border hidden sm:block" />

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onBlockSelected}
            disabled={isPending}
            className="h-9 border-warning/30 text-warning hover:bg-warning/10 hover:text-warning hover:border-warning/50"
          >
            <Lock className="size-4 mr-1.5" />
            Khóa
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onUnblockSelected}
            disabled={isPending}
            className="h-9 border-success/30 text-success hover:bg-success/10 hover:text-success hover:border-success/50"
          >
            <Unlock className="size-4 mr-1.5" />
            Mở khóa
          </Button>

          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={onDeleteSelected}
            disabled={isPending}
            className="h-9"
          >
            <Trash2 className="size-4 mr-1.5" />
            Xóa tất cả
          </Button>
        </div>
      </div>
    </div>
  );
};
