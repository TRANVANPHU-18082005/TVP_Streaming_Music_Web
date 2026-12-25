import { useEffect, useState, useCallback } from "react";
import { Plus, Radio, RefreshCw, Music2, ArrowRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { QueryErrorResult } from "@/components/ui/QueryState";
import { Button } from "@/components/ui/button";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import RoomCard from "@/features/music-room/components/RoomCard";
import CreateRoomModal from "@/features/music-room/components/CreateRoomModal";
import RoomFilter from "@/features/music-room/components/RoomFilter";
import {
  useMyRoomQuery,
  usePublicRoomsQuery,
} from "@/features/music-room/hooks/useRoomsQuery";
import { useRoomMutations } from "@/features/music-room/hooks/useRoomMutations";
import { useRoomParams } from "@/features/music-room/hooks/useRoomParams";
import type { CreateRoomPayload } from "@/features/music-room/api/room.api";
import PaginationStrip from "@/utils/pagination";
import { useAppSelector } from "@/store/hooks";

const SP = { type: "spring", stiffness: 340, damping: 28 } as const;

const MusicRoomsPage = () => {
  const navigate = useNavigate();
  const { filterParams, handleSearch, handlePageChange, clearFilters } =
    useRoomParams();

  const { data, isLoading, isError, error, refetch } = usePublicRoomsQuery(
    filterParams.page,
    filterParams.limit,
    filterParams.q,
  );

  const rooms = data?.rooms || [];
  const meta = data?.meta || { total: 0, page: 1, totalPages: 1 };
  const hasResults = rooms.length > 0;
  const isFiltering = Boolean(filterParams.q);

  const currentUser = useAppSelector((state) => state.auth.user);
  const { data: myRoom } = useMyRoomQuery(Boolean(currentUser));
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [joinCode, setJoinCode] = useState("");

  const { createRoomAsync, isCreating } = useRoomMutations();

  useEffect(() => {
    const interval = setInterval(refetch, 30_000);
    return () => clearInterval(interval);
  }, [refetch]);

  const handleOpenCreateModal = useCallback(() => {
    if (!currentUser) {
      toast.error("Vui lòng đăng nhập để tạo phòng");
      navigate("/login?next=/rooms");
      return;
    }
    if (myRoom) {
      toast("Bạn đang có phòng đang hoạt động!", {
        description: `Phòng "${myRoom.name}" — ${myRoom.memberCount} người đang nghe`,
        action: {
          label: "Vào phòng",
          onClick: () => navigate(`/rooms/${myRoom.roomCode}`),
        },
        duration: 6000,
      });
      return;
    }
    setShowCreateModal(true);
  }, [currentUser, myRoom, navigate]);

  const joinByCode = () => {
    const code = joinCode.trim().toUpperCase();
    if (!/^[A-HJ-NP-Z2-9]{6}$/.test(code)) {
      toast.error("Mã phòng gồm 6 ký tự");
      return;
    }
    navigate(`/rooms/${code}`);
  };

  const handleCreateRoom = async (payload: CreateRoomPayload) => {
    try {
      const room = await createRoomAsync(payload);
      setShowCreateModal(false);
      navigate(`/rooms/${room.roomCode}`);
    } catch (err: unknown) {
      const errData = (
        err as {
          response?: {
            data?: {
              errorCode?: string;
              message?: string;
              data?: { roomCode?: string };
            };
          };
        }
      )?.response?.data;
      if (
        errData?.errorCode === "ROOM_ALREADY_EXISTS" &&
        errData?.data?.roomCode
      ) {
        setShowCreateModal(false);
        toast("Bạn đang có phòng đang hoạt động!", {
          description: errData.message,
          action: {
            label: "Vào phòng cũ",
            onClick: () => navigate(`/rooms/${errData.data?.roomCode}`),
          },
          duration: 8000,
        });
      }
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* ── HERO ── */}
      <section className="relative overflow-hidden border-b border-border/60 bg-card/35">
        <div
          className="pointer-events-none absolute -top-24 left-1/4 h-80 w-80 rounded-full bg-primary/15 blur-[120px]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute top-10 right-1/5 h-64 w-64 rounded-full bg-wave-2/10 blur-[100px]"
          aria-hidden="true"
        />

        <div className="section-container relative py-10 md:py-12">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={SP}
              className="space-y-2.5"
            >
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/12 border border-primary/25 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-primary">
                <Radio className="size-3.5" />
                Phòng nghe nhạc
              </span>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold font-display tracking-tight text-foreground leading-tight">
                Cùng nghe nhạc{" "}
                <span className="text-gradient-brand">với mọi người</span>
              </h1>
              <p className="max-w-md text-sm text-muted-foreground">
                Vào phòng nghe đồng bộ thời gian thực, bình chọn bài và trò chuyện cùng bạn bè.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SP, delay: 0.06 }}
              className="flex w-full max-w-md flex-col gap-2.5 sm:flex-row sm:items-center"
            >
              <form
                className="flex min-w-0 flex-1 gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  joinByCode();
                }}
              >
                <input
                  value={joinCode}
                  onChange={(event) =>
                    setJoinCode(event.target.value.toUpperCase())
                  }
                  placeholder="Mã 6 ký tự"
                  maxLength={6}
                  aria-label="Mã phòng"
                  className="w-full rounded-full border border-border/75 bg-surface-1/90 px-4 py-2.5 text-sm font-mono tabular-nums tracking-[0.18em] text-foreground placeholder:text-muted-foreground placeholder:tracking-normal placeholder:font-sans outline-none focus:border-primary/55 focus:ring-2 focus:ring-ring/40 transition-all"
                />
                <Button
                  type="submit"
                  variant="secondary"
                  className="shrink-0 rounded-full px-5"
                >
                  Vào
                </Button>
              </form>

              <Button
                id="create-room-btn"
                type="button"
                onClick={handleOpenCreateModal}
                className="shrink-0 rounded-full px-5 gap-2 shadow-brand"
              >
                <Plus className="size-4" />
                Tạo phòng
              </Button>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── MAIN CONTENT ── */}
      <main className="section-container space-y-6 py-8 pb-24">
        {/* Active user room banner */}
        {myRoom && (
          <button
            type="button"
            onClick={() => navigate(`/rooms/${myRoom.roomCode}`)}
            className="flex w-full items-center justify-between gap-4 rounded-2xl border border-primary/30 bg-primary/[0.08] hover:bg-primary/[0.12] px-4 py-3 text-left transition-colors group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative size-11 rounded-xl overflow-hidden bg-media-surface border border-primary/25 shrink-0">
                {myRoom.currentTrack?.coverImage ? (
                  <ImageWithFallback
                    src={myRoom.currentTrack.coverImage}
                    className="size-full object-cover"
                  />
                ) : (
                  <div className="size-full flex items-center justify-center bg-primary/15 text-primary">
                    <Radio className="size-5" />
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <span className="size-2 rounded-full bg-success animate-pulse shrink-0" />
                  Phòng của bạn đang mở
                </span>
                <span className="block truncate text-xs text-muted-foreground mt-0.5">
                  {myRoom.name}
                  {myRoom.currentTrack ? ` · ${myRoom.currentTrack.title}` : ""}
                  {" · "}
                  <span className="font-mono tabular-nums">
                    {myRoom.memberCount}
                  </span>{" "}
                  người
                </span>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-primary shrink-0">
              Vào phòng
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </button>
        )}

        {/* Filter */}
        <RoomFilter
          params={filterParams}
          onSearch={handleSearch}
          onReset={clearFilters}
        />

        <AnimatePresence mode="wait">
          {isLoading && rooms.length === 0 ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="skeleton h-48 rounded-3xl border border-border/50"
                />
              ))}
            </motion.div>
          ) : isError && rooms.length === 0 ? (
            <motion.div
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="py-12"
            >
              <QueryErrorResult
                error={error}
                onRetry={() => void refetch()}
                size="lg"
              />
            </motion.div>
          ) : rooms.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={SP}
              className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border/70 bg-card/50 py-20 px-6 text-center"
            >
              <div className="mb-5 flex size-16 items-center justify-center rounded-2xl bg-primary/12 border border-primary/20 text-primary">
                <Music2 className="size-8" />
              </div>
              <h2 className="text-xl font-bold font-display text-foreground">
                {isFiltering ? "Không tìm thấy phòng nào" : "Chưa có phòng nào"}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground max-w-sm">
                {isFiltering
                  ? "Thử tìm kiếm với từ khóa khác hoặc xóa bộ lọc."
                  : "Hãy là người đầu tiên mở phòng nhạc và mời bạn bè cùng nghe!"}
              </p>
              {isFiltering ? (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={clearFilters}
                  className="mt-6 rounded-full px-6"
                >
                  Xóa bộ lọc
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={handleOpenCreateModal}
                  className="mt-6 rounded-full px-6 gap-2 shadow-brand"
                >
                  <Plus className="size-4" />
                  Tạo phòng đầu tiên
                </Button>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="grid"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="mb-5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground font-mono tabular-nums">
                    {meta.total} phòng đang hoạt động
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-destructive/12 border border-destructive/25 px-2 py-0.5 text-[10px] font-bold text-destructive">
                    <span className="size-1.5 rounded-full bg-destructive animate-pulse" />
                    Trực tiếp
                  </span>
                </div>
                <Button
                  id="refresh-rooms-btn"
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => void refetch()}
                  disabled={isLoading}
                  className="rounded-full gap-1.5 text-xs text-muted-foreground"
                >
                  <RefreshCw
                    className={`size-3.5 ${isLoading ? "animate-spin" : ""}`}
                  />
                  Làm mới
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {rooms.map((room, i) => (
                  <motion.div
                    key={room.roomCode}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...SP, delay: i * 0.03 }}
                  >
                    <RoomCard room={room} />
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {!isLoading && hasResults && (
          <div className="mt-8 flex justify-center">
            <PaginationStrip
              currentPage={meta.page}
              totalPages={meta.totalPages}
              totalItems={meta.total}
              pageSize={filterParams.limit}
              onPageChange={handlePageChange}
            />
          </div>
        )}
      </main>

      {showCreateModal && (
        <CreateRoomModal
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreateRoom}
          isLoading={isCreating}
        />
      )}
    </div>
  );
};

export default MusicRoomsPage;
