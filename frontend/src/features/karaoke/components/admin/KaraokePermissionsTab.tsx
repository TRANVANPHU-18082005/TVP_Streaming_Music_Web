import { useState, type FormEvent } from "react";
import { format } from "date-fns";
import {
  Check,
  Edit2,
  Loader2,
  Plus,
  Search,
  ShieldAlert,
  ShieldOff,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import ConfirmationModal from "@/components/ui/ConfirmationModal";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { QueryErrorResult } from "@/components/ui/QueryState";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useDebounce } from "@/hooks/useDebounce";
import { PaginationStrip } from "@/utils/pagination";
import { cn } from "@/lib/utils";
import { useAdminPermissions } from "../../hooks/useKaraokeQueries";
import {
  useAdminGrantPermission,
  useAdminRevokePermission,
} from "../../hooks/useKaraokeMutations";
import type { IKaraokePermission } from "../../types";
import { readApiError } from "../../utils/mixSync";
import { UserSelectModal } from "./UserSelectModal";

type StatusFilter = "all" | "enabled" | "revoked";

const STATUS_FILTERS: Array<{ id: StatusFilter; label: string }> = [
  { id: "all", label: "Tất cả" },
  { id: "enabled", label: "Khả dụng" },
  { id: "revoked", label: "Đã thu hồi" },
];

const QUOTA_PRESETS = [
  {
    id: "basic",
    label: "Cơ bản · 5 bản · 10 phút",
    uploadLimit: 5,
    maxDurationMin: 10,
    maxFileSizeMb: 50,
  },
  {
    id: "pro",
    label: "Nâng cao · 20 bản · 15 phút",
    uploadLimit: 20,
    maxDurationMin: 15,
    maxFileSizeMb: 80,
  },
  {
    id: "unlimited",
    label: "Không giới hạn · 30 phút",
    uploadLimit: -1,
    maxDurationMin: 30,
    maxFileSizeMb: 100,
  },
] as const;

interface PermissionDialogState {
  userId: string;
  displayLabel: string;
  isEdit: boolean;
}

const KaraokePermissionsTab = () => {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchInput, setSearchInput] = useState("");
  const keyword = useDebounce(searchInput.trim(), 350);

  const [isUserSelectOpen, setIsUserSelectOpen] = useState(false);
  const [userToRevoke, setUserToRevoke] = useState<string | null>(null);
  const [dialogState, setDialogState] = useState<PermissionDialogState | null>(null);
  const [uploadLimit, setUploadLimit] = useState(5);
  const [maxDurationMin, setMaxDurationMin] = useState(10);
  const [maxFileSizeMb, setMaxFileSizeMb] = useState(50);
  const [note, setNote] = useState("");

  const { data, isLoading, isError, error, refetch } = useAdminPermissions({
    page,
    limit: 10,
    keyword: keyword || undefined,
    uploadEnabled:
      statusFilter === "all" ? undefined : statusFilter === "enabled",
  });

  const grantMutation = useAdminGrantPermission();
  const revokeMutation = useAdminRevokePermission();

  const openGrantDialog = (userId: string, label: string, existing?: IKaraokePermission) => {
    setIsUserSelectOpen(false);
    setDialogState({ userId, displayLabel: label, isEdit: Boolean(existing) });
    setUploadLimit(existing ? existing.uploadLimit : 5);
    setMaxDurationMin(
      existing ? Math.max(1, Math.round(existing.maxDuration / 60)) : 10,
    );
    setMaxFileSizeMb(
      existing ? Math.max(1, Math.round(existing.maxFileSize / 1024 / 1024)) : 50,
    );
    setNote(existing?.note || "");
  };

  const handleSavePermission = async (e: FormEvent) => {
    e.preventDefault();
    if (!dialogState) return;
    try {
      await grantMutation.mutateAsync({
        userId: dialogState.userId,
        payload: {
          uploadEnabled: true,
          uploadLimit: Math.max(-1, Math.round(uploadLimit)),
          maxDuration: Math.max(60, Math.round(maxDurationMin * 60)),
          maxFileSize: Math.max(1, Math.round(maxFileSizeMb)) * 1024 * 1024,
          note: note.trim() || undefined,
        },
      });
      toast.success(
        dialogState.isEdit
          ? "Đã cập nhật quyền upload Karaoke"
          : "Đã cấp quyền upload Karaoke",
      );
      setDialogState(null);
    } catch (err: unknown) {
      toast.error(readApiError(err, "Không thể lưu phân quyền"));
    }
  };

  const confirmRevoke = async () => {
    if (!userToRevoke) return;
    try {
      await revokeMutation.mutateAsync(userToRevoke);
      toast.success("Đã thu hồi quyền upload");
    } catch (err: unknown) {
      toast.error(readApiError(err, "Không thể thu hồi quyền"));
    } finally {
      setUserToRevoke(null);
    }
  };

  const rows = data?.data?.data ?? [];
  const meta = data?.data?.meta;

  return (
    <div className="flex h-full flex-col gap-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border/65 bg-surface-1/75 p-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_FILTERS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setStatusFilter(opt.id);
                setPage(1);
              }}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                statusFilter === opt.id
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border/70 bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Tìm email, username..."
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-full bg-background pl-9 pr-8 text-xs sm:text-sm"
            />
            {searchInput && (
              <button
                type="button"
                aria-label="Xóa tìm kiếm"
                onClick={() => {
                  setSearchInput("");
                  setPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <Button
            type="button"
            onClick={() => setIsUserSelectOpen(true)}
            className="gap-2 rounded-full shadow-brand"
          >
            <Plus className="size-4" />
            Cấp quyền mới
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto rounded-2xl border border-border/65">
        <Table>
          <TableHeader>
            <TableRow className="bg-surface-1/60">
              <TableHead>Người dùng</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead>Hạn mức</TableHead>
              <TableHead>Đã dùng</TableHead>
              <TableHead>Giới hạn Audio</TableHead>
              <TableHead>Người cấp</TableHead>
              <TableHead className="text-right">Hành động</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                  <Loader2 className="mx-auto mb-2 size-5 animate-spin text-primary" />
                  Đang tải dữ liệu...
                </TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={7} className="p-6">
                  <QueryErrorResult error={error} onRetry={() => void refetch()} size="sm" />
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                  Chưa có phân quyền nào được cấp.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((permission: IKaraokePermission) => {
                const userName =
                  permission.user?.fullName || permission.user?.username || "Ẩn danh";
                const handle = permission.user?.username || "unknown";
                const initials = (
                  permission.user?.username || permission.user?.fullName || "?"
                )
                  .slice(0, 2)
                  .toUpperCase();
                const grantedByName =
                  typeof permission.grantedBy === "object" && permission.grantedBy
                    ? permission.grantedBy.fullName || permission.grantedBy.username || "Admin"
                    : "Admin";

                return (
                  <TableRow key={permission._id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="size-8 border border-border/70">
                          <AvatarImage src={permission.user?.avatar} />
                          <AvatarFallback className="bg-primary/15 text-[10px] font-bold text-primary">
                            {initials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col">
                          <span className="text-sm font-semibold text-foreground">
                            {userName}
                          </span>
                          <span className="text-xs text-muted-foreground">@{handle}</span>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      {permission.uploadEnabled ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-success/30 bg-success/12 px-2.5 py-0.5 text-[11px] font-semibold text-success">
                          <Check className="size-3" /> Khả dụng
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-destructive/30 bg-destructive/12 px-2.5 py-0.5 text-[11px] font-semibold text-destructive">
                          <ShieldOff className="size-3" /> Đã thu hồi
                        </span>
                      )}
                    </TableCell>

                    <TableCell className="font-mono tabular-nums text-xs font-semibold text-foreground">
                      {permission.uploadLimit === -1
                        ? "Không giới hạn"
                        : `${permission.uploadLimit} bản`}
                    </TableCell>

                    <TableCell className="font-mono tabular-nums text-xs text-muted-foreground">
                      {permission.uploadsUsed}
                    </TableCell>

                    <TableCell>
                      <div className="flex flex-col font-mono tabular-nums text-xs text-muted-foreground">
                        <span>Tối đa: {Math.round(permission.maxDuration / 60)} phút</span>
                        <span>
                          File: {(permission.maxFileSize / 1024 / 1024).toFixed(0)} MB
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="text-xs text-muted-foreground">
                      <div className="flex flex-col">
                        <span className="font-medium text-foreground">{grantedByName}</span>
                        <span className="font-mono tabular-nums text-[11px]">
                          {permission.grantedAt
                            ? format(new Date(permission.grantedAt), "dd/MM/yyyy")
                            : "—"}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {permission.user?._id && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-8 gap-1 rounded-full text-xs"
                            onClick={() =>
                              openGrantDialog(
                                permission.user._id,
                                `${userName} (@${handle})`,
                                permission,
                              )
                            }
                          >
                            <Edit2 className="size-3" />
                            {permission.uploadEnabled ? "Chỉnh sửa" : "Cấp lại"}
                          </Button>
                        )}
                        {permission.uploadEnabled && permission.user?._id && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-8 gap-1 rounded-full border-destructive/35 bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground"
                            onClick={() => setUserToRevoke(permission.user._id)}
                          >
                            <ShieldAlert className="size-3" /> Thu hồi
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {!isLoading && meta && meta.totalPages > 1 && (
        <div className="flex justify-center">
          <PaginationStrip
            currentPage={page}
            totalPages={meta.totalPages}
            onPageChange={setPage}
            totalItems={meta.total || meta.totalItems || 0}
            pageSize={meta.limit || meta.pageSize || 10}
          />
        </div>
      )}

      {/* User Picker */}
      <UserSelectModal
        isOpen={isUserSelectOpen}
        onClose={() => setIsUserSelectOpen(false)}
        onSelect={(userId) => openGrantDialog(userId, `ID: ${userId}`)}
        title="Chọn người dùng cấp quyền Karaoke"
      />

      {/* Grant / Edit Permission Dialog */}
      <Dialog
        open={Boolean(dialogState)}
        onOpenChange={(open) => !open && setDialogState(null)}
      >
        <DialogContent className="rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">
              {dialogState?.isEdit
                ? "Cập nhật quyền upload Karaoke"
                : "Cấp quyền upload Karaoke"}
            </DialogTitle>
            <DialogDescription>{dialogState?.displayLabel}</DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => void handleSavePermission(e)} className="space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-foreground">Chọn nhanh hạn mức</p>
              <div className="flex flex-wrap gap-1.5">
                {QUOTA_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setUploadLimit(preset.uploadLimit);
                      setMaxDurationMin(preset.maxDurationMin);
                      setMaxFileSizeMb(preset.maxFileSizeMb);
                    }}
                    className={cn(
                      "rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors",
                      uploadLimit === preset.uploadLimit &&
                        maxDurationMin === preset.maxDurationMin
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border/70 bg-surface-1 text-muted-foreground hover:border-primary/40 hover:text-foreground",
                    )}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="perm-limit" className="text-xs font-semibold">
                  Số bản (-1 = ∞)
                </Label>
                <Input
                  id="perm-limit"
                  type="number"
                  min={-1}
                  max={10000}
                  value={uploadLimit}
                  onChange={(e) => setUploadLimit(Number(e.target.value))}
                  className="rounded-xl bg-surface-1 font-mono tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="perm-duration" className="text-xs font-semibold">
                  Tối đa (phút)
                </Label>
                <Input
                  id="perm-duration"
                  type="number"
                  min={1}
                  max={120}
                  value={maxDurationMin}
                  onChange={(e) => setMaxDurationMin(Number(e.target.value))}
                  className="rounded-xl bg-surface-1 font-mono tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="perm-size" className="text-xs font-semibold">
                  File (MB)
                </Label>
                <Input
                  id="perm-size"
                  type="number"
                  min={1}
                  max={100}
                  value={maxFileSizeMb}
                  onChange={(e) => setMaxFileSizeMb(Number(e.target.value))}
                  className="rounded-xl bg-surface-1 font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="perm-note" className="text-xs font-semibold">
                Ghi chú (tùy chọn)
              </Label>
              <Textarea
                id="perm-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ghi chú lý do cấp quyền..."
                className="resize-none rounded-xl bg-surface-1"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogState(null)}
                className="rounded-full"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={grantMutation.isPending}
                className="gap-2 rounded-full shadow-brand"
              >
                {grantMutation.isPending && <Loader2 className="size-4 animate-spin" />}
                Lưu quyền
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmationModal
        isOpen={Boolean(userToRevoke)}
        title="Thu hồi quyền Upload"
        description="Bạn có chắc chắn muốn thu hồi quyền upload Karaoke của người dùng này? Các bản thu hiện tại vẫn được giữ lại, nhưng họ sẽ không thể upload thêm."
        confirmLabel="Thu hồi"
        cancelLabel="Hủy"
        onConfirm={() => void confirmRevoke()}
        onCancel={() => setUserToRevoke(null)}
        variant="destructive"
      />
    </div>
  );
};

export default KaraokePermissionsTab;
