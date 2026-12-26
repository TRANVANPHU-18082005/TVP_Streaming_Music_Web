/**
 * TrackTable — Production-grade table with glassmorphism design
 * Design: SOUNDWAVE Obsidian Luxury system
 * Features: Spotify-style play logic, full a11y, responsive columns, smooth states
 */

import React, { useCallback, useMemo, memo } from "react";
import { TrackTableRow } from "./TrackTableRow";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Clock, Hash } from "lucide-react";
import { cn } from "@/lib/utils";
import { setQueue, setIsPlaying } from "@/features/player";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { ITrack } from "@/features/track/types";
import MusicResult from "@/components/ui/Result";
import TableSkeleton from "@/components/ui/TableSkeleton";

// ─── Types ────────────────────────────────────────────────────────────────────

interface TrackTableProps {
  tracks: ITrack[];
  isLoading: boolean;
  selectedIds: string[];
  startIndex?: number;
  onSelectOne: (id: string, checked: boolean) => void;
  onSelectAll: (checked: boolean) => void;
  onEdit: (track: ITrack) => void;
  onDelete: (track: ITrack) => void;
  retryFull: (trackId: string) => void;
  retryTranscode: (trackId: string) => void;
  retryLyrics: (trackId: string) => void;
  retryKaraoke: (trackId: string) => void;
  retryMood: (trackId: string) => void;
  retryAi?: (trackId: string) => void;
  onAnalyzeAi?: (track: ITrack) => void;
}

// ─── Column header config — single source of truth ───────────────────────────

// const COLUMNS = [
//   { key: "check", label: "", className: "w-10 pl-3 pr-1" },
//   { key: "index", label: "#", className: "w-10 text-center px-0" },
//   { key: "track", label: "Track", className: "pl-2" },
//   { key: "artist", label: "Artist", className: "hidden sm:table-cell" },
//   { key: "album", label: "Album", className: "hidden md:table-cell" },
//   { key: "status", label: "Status", className: "w-[160px]" },
//   {
//     key: "duration",
//     label: "duration-icon",
//     className: "hidden lg:table-cell w-16 text-center",
//   },
//   { key: "actions", label: "", className: "w-12 pr-3" },
// ] as const;

// ─── Empty State ──────────────────────────────────────────────────────────────

const EmptyState = memo(() => (
  <TableRow className="hover:bg-transparent border-none">
    <TableCell colSpan={8} className="h-[360px] p-0">
      <div className="flex flex-col items-center justify-center h-full gap-4 animate-fade-up">
        <MusicResult
          variant="empty-tracks"
          description="Chưa có bài hát nào"
        />
      </div>
    </TableCell>
  </TableRow>
));
EmptyState.displayName = "EmptyState";

// ─── Table Header ─────────────────────────────────────────────────────────────

interface TrackTableHeaderProps {
  isAllSelected: boolean;
  isIndeterminate: boolean;
  totalCount: number;
  selectedCount: number;
  onSelectAll: (checked: boolean) => void;
}

const TrackTableHeader = memo(
  ({
    isAllSelected,
    isIndeterminate,
    totalCount,
    selectedCount,
    onSelectAll,
  }: TrackTableHeaderProps) => (
    <TableHeader className="sticky top-0 z-10 bg-surface-1/90 backdrop-blur-xl">
      <TableRow className="hover:bg-transparent border-b border-border/50">
        {/* Checkbox */}
        <TableHead className="w-10 pl-3 pr-1">
          <Checkbox
            checked={isAllSelected}
            data-state={isIndeterminate ? "indeterminate" : undefined}
            onCheckedChange={(val) => onSelectAll(val as boolean)}
            aria-label="Chọn tất cả bài hát"
            className="transition-transform active:scale-90"
          />
        </TableHead>

        {/* Index */}
        <TableHead className="w-10 text-center px-0">
          <Hash className="size-3 mx-auto text-muted-foreground" aria-hidden="true" />
        </TableHead>

        {/* Track */}
        <TableHead className="pl-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
              Bài hát
            </span>
            {selectedCount > 0 ? (
              <span className="inline-flex items-center rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-primary leading-none">
                {selectedCount} đã chọn
              </span>
            ) : (
              totalCount > 0 && (
                <span className="inline-flex items-center rounded-full border border-border/60 bg-surface-2 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-muted-foreground leading-none">
                  {totalCount} bài
                </span>
              )
            )}
          </div>
        </TableHead>

        {/* Artist */}
        <TableHead className="hidden sm:table-cell">
          <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
            Nghệ sĩ
          </span>
        </TableHead>

        {/* Album */}
        <TableHead className="hidden md:table-cell">
          <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
            Album
          </span>
        </TableHead>

        {/* Status */}
        <TableHead className="w-[160px]">
          <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
            Trạng thái
          </span>
        </TableHead>

        {/* Duration */}
        <TableHead className="hidden lg:table-cell w-16 text-center">
          <Clock className="size-3.5 mx-auto text-muted-foreground" aria-label="Thời lượng" />
        </TableHead>

        {/* Actions spacer */}
        <TableHead className="w-12 pr-3" />
      </TableRow>
    </TableHeader>
  ),
);
TrackTableHeader.displayName = "TrackTableHeader";

// ─── Main Component ───────────────────────────────────────────────────────────

export const TrackTable: React.FC<TrackTableProps> = ({
  tracks,
  isLoading,
  selectedIds,
  startIndex = 0,
  onSelectOne,
  onSelectAll,
  onEdit,
  onDelete,
  retryFull,
  retryTranscode,
  retryLyrics,
  retryKaraoke,
  retryMood,
  retryAi,
  onAnalyzeAi,
}) => {
  const dispatch = useAppDispatch();
  const { currentTrackId, isPlaying } = useAppSelector((s) => s.player);

  // ── Selection state ──────────────────────────────────────────────────────
  const { isAllSelected, isIndeterminate } = useMemo(() => {
    const count = selectedIds.length;
    return {
      isAllSelected: tracks.length > 0 && count === tracks.length,
      isIndeterminate: count > 0 && count < tracks.length,
    };
  }, [tracks.length, selectedIds.length]);

  // ── Play: toggle if active, else queue all tracks on current page at index ──
  const handlePlayTrack = useCallback(
    (track: ITrack, index: number) => {
      if (currentTrackId === track._id) {
        dispatch(setIsPlaying(!isPlaying));
      } else {
        const ids = tracks.map((t) => t._id);
        dispatch(
          setQueue({
            trackIds: ids,
            initialMetadata: tracks,
            startIndex: Math.max(0, index),
            isShuffling: false,
            source: {
              id: `admin-tracks-${track._id}`,
              type: "single",
              title: track.title,
              url: "",
            },
          }),
        );
      }
    },
    [currentTrackId, dispatch, isPlaying, tracks],
  );

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-2xl",
        "border border-border/60",
        "bg-card/85 backdrop-blur-md",
        "shadow-raised",
        "before:absolute before:inset-x-0 before:top-0 before:h-px",
        "before:bg-gradient-to-r before:from-transparent before:via-primary/20 before:to-transparent",
        "before:pointer-events-none before:z-10",
      )}
    >
      <Table>
        <TrackTableHeader
          isAllSelected={isAllSelected}
          isIndeterminate={isIndeterminate}
          totalCount={tracks.length}
          selectedCount={selectedIds.length}
          onSelectAll={onSelectAll}
        />

        <TableBody>
          {isLoading ? (
            <TableSkeleton rows={8} cols={8} hasAvatar />
          ) : tracks.length > 0 ? (
            tracks.map((track, i) => (
              <TrackTableRow
                key={track._id}
                track={track}
                index={startIndex + i}
                isActive={currentTrackId === track._id}
                isPlaying={isPlaying}
                isSelected={selectedIds.includes(track._id)}
                onSelect={onSelectOne}
                onPlay={() => handlePlayTrack(track, i)}
                onEdit={onEdit}
                onDelete={onDelete}
                retryFull={retryFull}
                retryTranscode={retryTranscode}
                retryLyrics={retryLyrics}
                retryKaraoke={retryKaraoke}
                retryMood={retryMood}
                retryAi={retryAi}
                onAnalyzeAi={onAnalyzeAi}
              />
            ))
          ) : (
            <EmptyState />
          )}
        </TableBody>
      </Table>
    </div>
  );
};

TrackTable.displayName = "TrackTable";
export default TrackTable;
