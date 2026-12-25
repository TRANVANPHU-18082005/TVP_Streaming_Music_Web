import { useMemo, useState } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  Check,
  X,
  Eye,
  Clock,
  ShieldCheck,
  ShieldAlert,
  User,
  Mail,
  Link as LinkIcon,
  FileImage,
  Search,
  Loader2,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useVerification } from "@/features/verification/hooks/useVerification";
import PageHeader from "@/components/ui/PageHeader";
import Pagination from "@/utils/pagination";
import MusicResult from "@/components/ui/Result";
import { QueryErrorResult } from "@/components/ui/QueryState";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import TableSkeleton from "@/components/ui/TableSkeleton";
import { APP_CONFIG } from "@/config/constants";

const STATUS_META = {
  pending: {
    label: "Chờ duyệt",
    badgeClass: "bg-warning/12 text-warning border-warning/25",
    icon: Clock,
  },
  approved: {
    label: "Đã duyệt",
    badgeClass: "bg-success/12 text-success border-success/25",
    icon: ShieldCheck,
  },
  rejected: {
    label: "Từ chối",
    badgeClass: "bg-destructive/12 text-destructive border-destructive/25",
    icon: ShieldAlert,
  },
} as const;

const QUICK_REJECT_REASONS = [
  "Ảnh CCCD bị mờ hoặc lóa sáng",
  "Thông tin họ tên không khớp giấy tờ",
  "Thiếu liên kết mạng xã hội xác thực chính chủ",
] as const;

export const VerificationManager = () => {
  const {
    requests,
    isLoading,
    isError,
    error,
    refetch,
    reviewRequest,
    isReviewing,
    filterParams,
    setFilterParams,
    handlePageChange,
    meta,
  } = useVerification();
  const totalPages = meta.totalPages || 0;
  const totalItems = meta.totalItems || 0;

  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [isRejectMode, setIsRejectMode] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const filteredRequests = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return requests;
    return requests.filter((req: any) => {
      const hay = `${req.artistName || ""} ${req.realName || ""} ${req.user?.email || ""} ${req.emailWork || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [requests, searchTerm]);

  const getInitials = (name?: string) =>
    (name || "U")
      .split(" ")
      .filter(Boolean)
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);

  const handleReview = (status: "approved" | "rejected") => {
    if (status === "rejected" && !rejectReason.trim()) {
      toast.error("Vui lòng nhập lý do từ chối");
      return;
    }

    reviewRequest(
      {
        id: selectedRequest._id,
        status,
        rejectReason: status === "rejected" ? rejectReason.trim() : undefined,
      },
      {
        onSuccess: () => {
          setSelectedRequest(null);
          setIsRejectMode(false);
          setRejectReason("");
        },
      },
    );
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <PageHeader
        title="Duyệt xác minh Nghệ sĩ"
        subtitle="Xem xét và cấp huy hiệu tích xanh cho các hồ sơ đăng ký nghệ sĩ."
        action={
          <div className="flex flex-wrap gap-2">
            {(["pending", "approved", "rejected"] as const).map((status) => (
              <Button
                key={status}
                type="button"
                variant={filterParams.status === status ? "default" : "outline"}
                size="sm"
                onClick={() =>
                  setFilterParams({
                    ...filterParams,
                    status,
                    page: 1,
                  })
                }
                className={cn(
                  "rounded-xl font-bold border-border/60",
                  filterParams.status === status && "shadow-brand",
                )}
              >
                {STATUS_META[status].label}
              </Button>
            ))}
          </div>
        }
      />

      {/* Toolbar: Search + Total pill */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo nghệ danh, họ tên, email…"
            className="pl-9 h-10 rounded-xl bg-card border-border/60"
          />
        </div>
        <span className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1.5 rounded-full text-xs font-semibold bg-surface-1 border border-border/60 text-muted-foreground">
          {STATUS_META[filterParams.status as keyof typeof STATUS_META]?.label || "Tất cả"}:
          <strong className="font-mono tabular-nums text-foreground">
            {totalItems.toLocaleString("vi-VN")}
          </strong>
        </span>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-border/60 bg-card shadow-raised overflow-hidden">
        <Table>
          <TableHeader className="bg-surface-1/80">
            <TableRow className="border-b border-border/60">
              <TableHead className="w-[300px] font-bold text-xs uppercase tracking-wider text-muted-foreground">
                Người đăng ký
              </TableHead>
              <TableHead className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
                Nghệ danh
              </TableHead>
              <TableHead className="hidden md:table-cell font-bold text-xs uppercase tracking-wider text-muted-foreground">
                Ngày gửi
              </TableHead>
              <TableHead className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
                Trạng thái
              </TableHead>
              <TableHead className="text-right font-bold text-xs uppercase tracking-wider text-muted-foreground">
                Thao tác
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableSkeleton rows={5} cols={5} />
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={5} className="h-64 text-center">
                  <QueryErrorResult
                    error={error}
                    onRetry={() => void refetch()}
                    size="sm"
                  />
                </TableCell>
              </TableRow>
            ) : filteredRequests.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-64 text-center">
                  <MusicResult
                    variant="empty"
                    title="Chưa có yêu cầu nào"
                    description={
                      searchTerm.trim()
                        ? "Không tìm thấy hồ sơ khớp từ khóa trên trang này."
                        : "Không có hồ sơ xác minh nào khớp với trạng thái đang lọc."
                    }
                  />
                </TableCell>
              </TableRow>
            ) : (
              filteredRequests.map((req: any) => {
                const statusKey = (req.status as keyof typeof STATUS_META) || "pending";
                const metaInfo = STATUS_META[statusKey] || STATUS_META.pending;
                const StatusIcon = metaInfo.icon;
                return (
                  <TableRow
                    key={req._id}
                    className="group hover:bg-surface-1/60 transition-colors border-b border-border/50"
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="size-10 border border-border/60 shrink-0">
                          <AvatarImage
                            src={req.user?.avatar || undefined}
                            alt={req.realName}
                            className="object-cover"
                          />
                          <AvatarFallback className="text-xs font-bold bg-primary/12 text-primary">
                            {getInitials(req.realName || req.artistName)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="font-bold text-sm text-foreground truncate">
                            {req.realName}
                          </span>
                          <span className="text-xs text-muted-foreground font-medium flex items-center gap-1 truncate">
                            <Mail className="size-3 shrink-0" aria-hidden="true" />
                            {req.user?.email}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="font-display font-bold text-base text-primary">
                        {req.artistName}
                      </span>
                    </TableCell>
                    <TableCell className="hidden md:table-cell font-mono tabular-nums text-xs text-muted-foreground font-medium">
                      {format(new Date(req.createdAt), "dd/MM/yyyy HH:mm")}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn(
                          "font-bold shadow-raised px-2.5 py-0.5",
                          metaInfo.badgeClass,
                        )}
                      >
                        <StatusIcon className="size-3 mr-1" aria-hidden="true" />
                        {metaInfo.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setSelectedRequest(req)}
                        className="rounded-lg font-bold text-xs uppercase hover:bg-primary/10 hover:text-primary transition-colors"
                      >
                        <Eye className="size-4 mr-1.5" aria-hidden="true" />
                        Xét duyệt
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {requests.length > 0 && (
        <Pagination
          currentPage={filterParams.page}
          totalPages={totalPages || 1}
          onPageChange={handlePageChange}
          totalItems={totalItems}
          pageSize={APP_CONFIG.PAGINATION_LIMIT || 10}
        />
      )}

      {/* Review Dialog */}
      {selectedRequest && (
        <Dialog
          open={!!selectedRequest}
          onOpenChange={() => {
            setSelectedRequest(null);
            setIsRejectMode(false);
            setRejectReason("");
          }}
        >
          <DialogContent className="max-w-4xl h-[100dvh] sm:h-[90vh] flex flex-col p-0 gap-0 overflow-hidden border-none sm:border sm:border-border/70 sm:rounded-2xl shadow-floating">
            <DialogHeader className="px-6 py-4 border-b border-border/60 bg-card shrink-0">
              <DialogTitle className="flex items-center gap-3 text-lg sm:text-xl">
                <div className="p-2 bg-primary/10 border border-primary/20 rounded-xl text-primary">
                  <ShieldCheck className="size-5" aria-hidden="true" />
                </div>
                <div className="flex flex-col text-left">
                  <span className="font-display font-bold">
                    Xét duyệt yêu cầu Nghệ sĩ
                  </span>
                  <span className="text-xs font-mono tabular-nums font-normal text-muted-foreground mt-0.5 uppercase tracking-wider">
                    Mã hồ sơ: {selectedRequest._id.slice(-8)} · {selectedRequest.artistName}
                  </span>
                </div>
              </DialogTitle>
            </DialogHeader>

            <ScrollArea className="flex-1 bg-background/60">
              <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
                {/* Left: Info */}
                <div className="space-y-6">
                  <div className="space-y-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/60 pb-2">
                      Thông tin người đăng ký
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="bg-card border border-border/60 p-4 rounded-2xl shadow-raised">
                        <div className="flex items-center gap-2 mb-1.5">
                          <User className="size-4 text-primary" aria-hidden="true" />
                          <span className="text-[11px] font-bold uppercase text-muted-foreground">
                            Họ và tên thật
                          </span>
                        </div>
                        <p className="font-display font-bold text-base text-foreground">
                          {selectedRequest.realName}
                        </p>
                      </div>
                      <div className="bg-card border border-border/60 p-4 rounded-2xl shadow-raised">
                        <div className="flex items-center gap-2 mb-1.5">
                          <Mail className="size-4 text-primary" aria-hidden="true" />
                          <span className="text-[11px] font-bold uppercase text-muted-foreground">
                            Email công việc
                          </span>
                        </div>
                        <p className="font-bold text-sm text-foreground break-all">
                          {selectedRequest.emailWork}
                        </p>
                      </div>
                    </div>

                    <div className="bg-card border border-border/60 p-4 rounded-2xl shadow-raised">
                      <div className="flex items-center gap-2 mb-3">
                        <LinkIcon className="size-4 text-primary" aria-hidden="true" />
                        <span className="text-[11px] font-bold uppercase text-muted-foreground">
                          Liên kết mạng xã hội
                        </span>
                      </div>
                      <div className="flex flex-col gap-2">
                        {(selectedRequest.socialLinks || []).length > 0 ? (
                          (selectedRequest.socialLinks || []).map(
                            (link: string, i: number) => (
                              <a
                                key={i}
                                href={link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm font-medium text-info hover:underline bg-info/10 px-3 py-2 rounded-xl border border-info/25 transition-colors truncate block"
                              >
                                {link}
                              </a>
                            ),
                          )
                        ) : (
                          <p className="text-xs text-muted-foreground italic">
                            Không có liên kết mạng xã hội.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Reject Reason Form */}
                  {isRejectMode && (
                    <div className="bg-destructive/10 border border-destructive/30 p-4 sm:p-5 rounded-2xl space-y-3 animate-in fade-in zoom-in-95 duration-200">
                      <div className="flex items-center gap-2 text-destructive">
                        <ShieldAlert className="size-5" aria-hidden="true" />
                        <span className="font-bold text-xs uppercase tracking-wider">
                          Lý do từ chối
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {QUICK_REJECT_REASONS.map((reason) => (
                          <button
                            key={reason}
                            type="button"
                            onClick={() => setRejectReason(reason)}
                            className={cn(
                              "px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors",
                              rejectReason === reason
                                ? "bg-destructive text-destructive-foreground border-destructive"
                                : "bg-card text-muted-foreground border-border/60 hover:text-destructive hover:border-destructive/40",
                            )}
                          >
                            {reason}
                          </button>
                        ))}
                      </div>

                      <Textarea
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="Nhập lý do từ chối để người dùng bổ sung hoặc chỉnh sửa hồ sơ…"
                        className="bg-card border-destructive/30 focus-visible:ring-destructive/30 min-h-[96px] rounded-xl"
                      />
                    </div>
                  )}
                </div>

                {/* Right: KYC Images */}
                <div className="space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/60 pb-2 flex items-center gap-2">
                    <FileImage className="size-4 text-primary" aria-hidden="true" />
                    Giấy tờ xác minh danh tính
                  </h3>
                  <div className="space-y-4">
                    {[
                      { label: "Mặt trước CCCD", url: selectedRequest.idCardImages?.[0] },
                      { label: "Mặt sau CCCD", url: selectedRequest.idCardImages?.[1] },
                    ].map(({ label, url }) => (
                      <div key={label} className="space-y-1.5">
                        <span className="text-[11px] font-bold text-muted-foreground uppercase ml-1">
                          {label}
                        </span>
                        <div className="rounded-2xl overflow-hidden border border-border/70 shadow-raised bg-surface-2 aspect-[1.6] flex items-center justify-center">
                          {url ? (
                            <img
                              src={url}
                              className="w-full h-full object-contain hover:scale-105 transition-transform cursor-zoom-in"
                              alt={label}
                              onClick={() =>
                                window.open(url, "_blank", "noopener,noreferrer")
                              }
                            />
                          ) : (
                            <div className="flex flex-col items-center gap-1.5 text-muted-foreground/70">
                              <FileImage className="size-6" aria-hidden="true" />
                              <span className="text-xs font-medium">Chưa có ảnh</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </ScrollArea>

            <DialogFooter className="p-4 sm:p-5 border-t border-border/60 bg-card shrink-0 gap-3">
              {selectedRequest.status === "pending" ? (
                !isRejectMode ? (
                  <div className="flex flex-col-reverse sm:flex-row gap-3 w-full sm:justify-between items-center">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setIsRejectMode(true)}
                      className="w-full sm:w-auto text-destructive hover:bg-destructive/10 font-bold rounded-xl"
                    >
                      <X className="size-4 mr-1.5" aria-hidden="true" />
                      Từ chối yêu cầu
                    </Button>
                    <div className="flex gap-2.5 w-full sm:w-auto">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setSelectedRequest(null)}
                        className="flex-1 sm:flex-none font-bold rounded-xl border-border/60"
                      >
                        Đóng
                      </Button>
                      <Button
                        type="button"
                        onClick={() => handleReview("approved")}
                        disabled={isReviewing}
                        className="flex-1 sm:flex-none bg-success hover:bg-success/90 text-primary-foreground font-bold rounded-xl shadow-raised"
                      >
                        {isReviewing ? (
                          <Loader2 className="size-4 mr-1.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Check className="size-4 mr-1.5" aria-hidden="true" />
                        )}
                        Phê duyệt & Cấp tích xanh
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-2.5 w-full justify-end">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setIsRejectMode(false)}
                      disabled={isReviewing}
                      className="font-bold rounded-xl"
                    >
                      Quay lại
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => handleReview("rejected")}
                      disabled={isReviewing}
                      className="font-bold rounded-xl shadow-raised"
                    >
                      {isReviewing && (
                        <Loader2 className="size-4 mr-1.5 animate-spin" aria-hidden="true" />
                      )}
                      Xác nhận từ chối
                    </Button>
                  </div>
                )
              ) : (
                <div
                  className={cn(
                    "w-full text-center py-2.5 rounded-xl font-bold uppercase text-xs tracking-wider border",
                    selectedRequest.status === "approved"
                      ? "bg-success/12 text-success border-success/25"
                      : "bg-destructive/12 text-destructive border-destructive/25",
                  )}
                >
                  Hồ sơ đã được xử lý:{" "}
                  {STATUS_META[selectedRequest.status as keyof typeof STATUS_META]?.label ||
                    selectedRequest.status}
                </div>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};
