import { useState } from "react";
import {
  Plus,
  Shield,
  ShieldAlert,
  Users as UsersIcon,
  MoreHorizontal,
  Lock,
  Unlock,
  PenSquare,
  Trash2,
} from "lucide-react";
import { APP_CONFIG } from "@/config/constants";
import { cn } from "@/lib/utils";
import { getInitialsTextAvartar } from "@/utils/genTextAvartar";

// --- UI Components ---
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import PageHeader from "@/components/ui/PageHeader";
import Pagination from "@/utils/pagination";
import MusicResult from "@/components/ui/Result";
import { QueryErrorResult } from "@/components/ui/QueryState";
import ConfirmationModal from "@/components/ui/ConfirmationModal";
import TableSkeleton from "@/components/ui/TableSkeleton";

// --- Feature Components ---
import { UserFilters } from "@/features/user/components/UserFilters";
import UserModal from "@/features/user/components/UserModal";
import { UserStatsCards } from "@/features/user/components/UserStatsCards";
import { UserDetailDrawer } from "@/features/user/components/UserDetailDrawer";
import { BulkActionsBar } from "@/features/user/components/BulkActionsBar";
import { exportUsersToCSV } from "@/features/user/utils/exportUsers";

// --- Hooks ---
import { useUserParams } from "@/features/user/hooks/useUserParams";
import { useUsersQuery } from "@/features/user/hooks/useUsersQuery";
import { useUserMutations } from "@/features/user/hooks/useUserMutations";
import { useSmartBack } from "@/hooks/useSmartBack";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { IUser } from "@/features/user";

const UsersManagementPage = () => {
  const onBack = useSmartBack();
  const isOffline = !useOnlineStatus();

  // --- 1. STATE MANAGEMENT (URL) ---
  const {
    filterParams,
    handleSearch,
    handleFilterChange,
    handlePageChange,
    clearFilters,
  } = useUserParams(APP_CONFIG.PAGINATION_LIMIT);

  // --- 2. DATA FETCHING ---
  const { data, isLoading, isError, error, refetch } =
    useUsersQuery(filterParams);

  // --- 3. MUTATIONS ---
  const {
    createUserAsync,
    updateUserAsync,
    toggleBlockUser,
    deleteUser,
    isMutating,
  } = useUserMutations();

  // --- 4. LOCAL UI STATE ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [userToEdit, setUserToEdit] = useState<IUser | null>(null);
  const [userToBlock, setUserToBlock] = useState<IUser | null>(null);
  const [userToDelete, setUserToDelete] = useState<IUser | null>(null);
  const [userToView, setUserToView] = useState<IUser | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [isBulkRunning, setIsBulkRunning] = useState(false);

  // Bulk selection state
  const [selectedUserIds, setSelectedUserIds] = useState<Set<string>>(
    new Set(),
  );

  const userData: IUser[] = data?.users || [];
  const meta = data?.meta || {
    totalPages: 1,
    totalItems: 0,
    page: 1,
    pageSize: APP_CONFIG.PAGINATION_LIMIT,
  };

  // --- HELPERS ---
  const runToggleBlock = (id: string) =>
    new Promise<void>((resolve, reject) => {
      toggleBlockUser(id, {
        onSuccess: () => resolve(),
        onError: (err) => reject(err),
      });
    });

  const runDeleteUser = (id: string) =>
    new Promise<void>((resolve, reject) => {
      deleteUser(id, {
        onSuccess: () => resolve(),
        onError: (err) => reject(err),
      });
    });

  // --- HANDLERS ---
  const handleOpenCreate = () => {
    setUserToEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (user: IUser) => {
    setUserToEdit(user);
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (formData: FormData) => {
    if (userToEdit) {
      await updateUserAsync({ id: userToEdit._id, data: formData });
    } else {
      await createUserAsync(formData);
    }
    setIsModalOpen(false);
  };

  const handleConfirmBlock = () => {
    if (userToBlock) {
      toggleBlockUser(userToBlock._id, {
        onSuccess: () => setUserToBlock(null),
      });
    }
  };

  const handleConfirmDelete = () => {
    if (userToDelete) {
      deleteUser(userToDelete._id, {
        onSuccess: () => {
          setUserToDelete(null);
          if (userToView?._id === userToDelete._id) {
            setUserToView(null);
          }
          setSelectedUserIds((prev) => {
            const next = new Set(prev);
            next.delete(userToDelete._id);
            return next;
          });
        },
      });
    }
  };

  const handleExportCSV = () => {
    if (userData.length > 0) {
      exportUsersToCSV(userData);
    }
  };

  // --- BULK HANDLERS ---
  const toggleSelectAll = () => {
    if (selectedUserIds.size === userData.length) {
      setSelectedUserIds(new Set());
    } else {
      setSelectedUserIds(new Set(userData.map((u) => u._id)));
    }
  };

  const toggleSelectUser = (id: string) => {
    setSelectedUserIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleBulkBlock = async () => {
    const ids = Array.from(selectedUserIds);
    setIsBulkRunning(true);
    try {
      for (const id of ids) {
        const user = userData.find((u) => u._id === id);
        if (user && user.isActive) {
          await runToggleBlock(id);
        }
      }
      setSelectedUserIds(new Set());
    } catch {
      // handled by mutation onError
    } finally {
      setIsBulkRunning(false);
    }
  };

  const handleBulkUnblock = async () => {
    const ids = Array.from(selectedUserIds);
    setIsBulkRunning(true);
    try {
      for (const id of ids) {
        const user = userData.find((u) => u._id === id);
        if (user && !user.isActive) {
          await runToggleBlock(id);
        }
      }
      setSelectedUserIds(new Set());
    } catch {
      // handled by mutation onError
    } finally {
      setIsBulkRunning(false);
    }
  };

  const handleConfirmBulkDelete = async () => {
    const ids = Array.from(selectedUserIds);
    setIsBulkRunning(true);
    try {
      for (const id of ids) {
        await runDeleteUser(id);
      }
      setSelectedUserIds(new Set());
      if (userToView && ids.includes(userToView._id)) {
        setUserToView(null);
      }
      setBulkDeleteOpen(false);
    } catch {
      // handled by mutation onError
    } finally {
      setIsBulkRunning(false);
    }
  };

  // --- RENDER HELPERS ---
  const renderRoleBadge = (role: string) => {
    const roleLower = role.toLowerCase();
    if (roleLower === "admin") {
      return (
        <Badge variant="destructive" className="gap-1">
          <ShieldAlert className="size-3" /> Quản trị
        </Badge>
      );
    }
    if (roleLower === "artist") {
      return (
        <Badge
          variant="secondary"
          className="bg-warning/15 text-warning border border-warning/25 gap-1 hover:bg-warning/20"
        >
          <Shield className="size-3" /> Nghệ sĩ
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="gap-1 text-muted-foreground">
        <UsersIcon className="size-3" /> Người dùng
      </Badge>
    );
  };

  const hasResults = userData.length > 0;
  const isFiltering = Boolean(
    filterParams.keyword ||
      (filterParams.role && filterParams.role !== "all") ||
      filterParams.isActive !== undefined ||
      filterParams.isVerified !== undefined,
  );
  const busy = isMutating || isBulkRunning;

  if (isOffline && !hasResults) {
    return (
      <div className="section-container space-y-6 pt-4 pb-4">
        <MusicResult
          variant="error-network"
          onRetry={refetch}
          onBack={onBack}
        />
      </div>
    );
  }

  if (isError && !hasResults) {
    return (
      <div className="section-container space-y-6 pt-4 pb-4">
        <QueryErrorResult error={error} onRetry={refetch} />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16">
      {/* --- HEADER --- */}
      <PageHeader
        title="Quản lý người dùng"
        subtitle={`Đang quản lý ${meta.totalItems} thành viên và phân quyền trên hệ thống.`}
        action={
          <Button
            type="button"
            onClick={handleOpenCreate}
            className="bg-primary text-primary-foreground hover:bg-primary/90 font-semibold px-5 shadow-raised"
          >
            <Plus className="size-4 mr-2" /> Thêm người dùng
          </Button>
        }
      />

      {/* --- STATS CARDS --- */}
      <UserStatsCards />

      {/* --- FILTERS --- */}
      <UserFilters
        params={filterParams}
        onSearch={handleSearch}
        onFilterChange={handleFilterChange}
        onReset={clearFilters}
        onExport={handleExportCSV}
      />

      {/* --- TABLE --- */}
      {isLoading ? (
        <TableSkeleton
          rows={meta.pageSize || APP_CONFIG.PAGINATION_LIMIT}
          cols={6}
          hasAvatar={true}
        />
      ) : !hasResults ? (
        !isFiltering ? (
          <MusicResult
            variant="empty"
            title="Chưa có người dùng nào"
            description="Hãy thêm tài khoản đầu tiên hoặc đợi thành viên đăng ký."
            action={{
              label: "Thêm người dùng",
              icon: Plus,
              onClick: handleOpenCreate,
            }}
          />
        ) : (
          <MusicResult
            variant="empty"
            title="Không tìm thấy người dùng"
            description="Không có kết quả khớp với bộ lọc hiện tại. Hãy thử điều kiện khác."
            onClearFilters={clearFilters}
            onBack={onBack}
          />
        )
      ) : (
        <div className="rounded-2xl border border-border bg-card shadow-raised overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="w-[44px] px-4">
                  <input
                    type="checkbox"
                    aria-label="Chọn tất cả người dùng trên trang"
                    className="rounded border-border text-primary focus:ring-primary size-4 cursor-pointer accent-primary"
                    checked={
                      userData.length > 0 &&
                      selectedUserIds.size === userData.length
                    }
                    onChange={toggleSelectAll}
                  />
                </TableHead>
                <TableHead className="w-[300px]">Thông tin người dùng</TableHead>
                <TableHead>Vai trò</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="hidden md:table-cell">
                  Ngày tham gia
                </TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {userData.map((user) => (
                <TableRow
                  key={user._id}
                  className={cn(
                    "group cursor-pointer transition-colors",
                    selectedUserIds.has(user._id) && "bg-primary/5",
                  )}
                  onClick={() => setUserToView(user)}
                >
                  <TableCell
                    className="px-4"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="checkbox"
                      aria-label={`Chọn ${user.fullName}`}
                      className="rounded border-border text-primary focus:ring-primary size-4 cursor-pointer accent-primary"
                      checked={selectedUserIds.has(user._id)}
                      onChange={() => toggleSelectUser(user._id)}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="size-9 border border-border">
                        <AvatarImage
                          src={user.avatar}
                          alt={user.username}
                          className="object-cover"
                        />
                        <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                          {getInitialsTextAvartar(user?.fullName)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col min-w-0">
                        <span className="font-medium text-sm text-foreground truncate max-w-[180px]">
                          {user.fullName}
                        </span>
                        <span className="text-xs text-muted-foreground truncate max-w-[180px]">
                          {user.email}
                        </span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{renderRoleBadge(user.role)}</TableCell>
                  <TableCell>
                    <Badge
                      variant={user.isActive ? "default" : "destructive"}
                      className={cn(
                        "rounded-full font-medium shadow-none",
                        user.isActive &&
                          "bg-success/15 text-success hover:bg-success/20 border border-success/25",
                      )}
                    >
                      {user.isActive ? "Hoạt động" : "Bị khóa"}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground text-xs font-mono tabular-nums">
                    {new Date(user.createdAt).toLocaleDateString("vi-VN", {
                      year: "numeric",
                      month: "2-digit",
                      day: "2-digit",
                    })}
                  </TableCell>
                  <TableCell
                    className="text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex justify-end items-center gap-1.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEdit(user);
                        }}
                        className="h-8 hidden md:flex opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <PenSquare className="size-3.5 mr-1.5" /> Sửa
                      </Button>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground"
                          >
                            <MoreHorizontal className="size-4" />
                            <span className="sr-only">Mở menu thao tác</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuLabel>Thao tác</DropdownMenuLabel>

                          <DropdownMenuItem
                            onClick={() => handleOpenEdit(user)}
                          >
                            <PenSquare className="mr-2 size-4" /> Chỉnh sửa
                          </DropdownMenuItem>

                          <DropdownMenuItem
                            onClick={() => setUserToBlock(user)}
                            className={cn(
                              user.isActive
                                ? "text-warning focus:text-warning focus:bg-warning/10"
                                : "text-success focus:text-success focus:bg-success/10",
                            )}
                          >
                            {user.isActive ? (
                              <>
                                <Lock className="mr-2 size-4" /> Khóa tài khoản
                              </>
                            ) : (
                              <>
                                <Unlock className="mr-2 size-4" /> Mở khóa
                              </>
                            )}
                          </DropdownMenuItem>

                          <DropdownMenuSeparator />

                          <DropdownMenuItem
                            onClick={() => setUserToDelete(user)}
                            className="text-destructive focus:text-destructive focus:bg-destructive/10"
                          >
                            <Trash2 className="mr-2 size-4" /> Xóa tài khoản
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* --- PAGINATION --- */}
      {!isLoading && userData.length > 0 && (
        <div className="bg-card border border-border rounded-2xl p-4 shadow-raised">
          <Pagination
            currentPage={meta.page}
            totalPages={meta.totalPages}
            onPageChange={handlePageChange}
            totalItems={meta.totalItems}
            pageSize={meta.pageSize || APP_CONFIG.PAGINATION_LIMIT}
          />
        </div>
      )}

      {/* ================= MODALS ================= */}

      {/* 1. Create/Edit User Modal */}
      {isModalOpen && (
        <UserModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          userToEdit={userToEdit}
          onSubmit={handleFormSubmit}
          isPending={isMutating}
        />
      )}

      {/* 2. Block/Unblock Confirmation */}
      <ConfirmationModal
        isOpen={!!userToBlock}
        onCancel={() => setUserToBlock(null)}
        onConfirm={handleConfirmBlock}
        isLoading={isMutating}
        title={
          userToBlock?.isActive ? "Khóa tài khoản người dùng" : "Mở khóa tài khoản"
        }
        description={
          userToBlock?.isActive
            ? `Bạn có chắc muốn khóa ${userToBlock.fullName}? Người dùng sẽ bị đăng xuất và tạm ngưng quyền truy cập.`
            : `Bạn có chắc muốn mở khóa ${userToBlock?.fullName}? Người dùng sẽ khôi phục đầy đủ quyền truy cập.`
        }
        confirmLabel={userToBlock?.isActive ? "Khóa tài khoản" : "Mở khóa"}
        isDestructive={userToBlock?.isActive}
      />

      {/* 3. Delete Confirmation */}
      <ConfirmationModal
        isOpen={!!userToDelete}
        onCancel={() => setUserToDelete(null)}
        onConfirm={handleConfirmDelete}
        isLoading={isMutating}
        title="Xóa vĩnh viễn người dùng?"
        description={
          <span>
            Bạn có chắc muốn xóa tài khoản{" "}
            <strong className="text-foreground">
              {userToDelete?.fullName}
            </strong>
            ?
            <br />
            <span className="text-destructive font-medium text-sm mt-2 block bg-destructive/10 p-2.5 rounded-lg border border-destructive/20">
              Hành động này không thể hoàn tác. Mọi dữ liệu gắn với tài khoản sẽ
              bị xóa khỏi hệ thống.
            </span>
          </span>
        }
        confirmLabel="Xóa vĩnh viễn"
        isDestructive
      />

      {/* 4. Bulk Delete Confirmation */}
      <ConfirmationModal
        isOpen={bulkDeleteOpen}
        onCancel={() => setBulkDeleteOpen(false)}
        onConfirm={handleConfirmBulkDelete}
        isLoading={isBulkRunning}
        title={`Xóa ${selectedUserIds.size} người dùng đã chọn?`}
        description="Hành động này không thể hoàn tác. Toàn bộ tài khoản được chọn sẽ bị xóa vĩnh viễn khỏi hệ thống."
        confirmLabel="Xóa tất cả"
        isDestructive
      />

      {/* 5. User Detail Drawer */}
      <UserDetailDrawer
        isOpen={!!userToView}
        onClose={() => setUserToView(null)}
        user={userToView}
        onEdit={(user) => {
          setUserToView(null);
          handleOpenEdit(user);
        }}
        onBlock={(user) => {
          setUserToBlock(user);
        }}
        onDelete={(user) => {
          setUserToDelete(user);
        }}
      />

      {/* 6. Bulk Actions Bar */}
      <BulkActionsBar
        selectedCount={selectedUserIds.size}
        onClearSelection={() => setSelectedUserIds(new Set())}
        onBlockSelected={handleBulkBlock}
        onUnblockSelected={handleBulkUnblock}
        onDeleteSelected={() => setBulkDeleteOpen(true)}
        isPending={busy}
      />
    </div>
  );
};

export default UsersManagementPage;
