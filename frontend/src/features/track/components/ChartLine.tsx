/**
 * ChartLine.tsx — v2.0
 *
 * CHANGES vs v1.0:
 * ─ Props: tracks typed as RankedTrack[] (superset of ChartTrack — backward safe).
 *   animationDelay prop added — forwarded to ChartCanvas for staggered hero draw.
 * ─ ChartLineProps: animationDelay?: number
 * ─ ChartCanvas: animationDelay prop drives Area animationBegin offset.
 *   hasMounted ref still gates replay — delay only affects initial draw.
 * ─ YAxis domain: [0, dataMax => ceil(dataMax * 1.1)] — 10% headroom,
 *   biểu đồ không bị "dính trần", nhìn thoáng hơn.
 * ─ Tooltip label: formatted as "15:00 · hôm nay" with Clock icon.
 *   makeTooltipLabel() helper — pure fn, zero cost.
 * ─ All other architecture, memo(), hooks, accessibility preserved.
 */

import React, {
  useState,
  useMemo,
  useCallback,
  useEffect,
  useRef,
  memo,
} from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  TooltipProps,
} from "recharts";
import { TrendingUp, Eye, BarChart2, Clock } from "lucide-react";

import { RankedTrack } from "@/features/track/hooks/useRealtimeChart";
import { ChartTrack, IChartDataPoint } from "@/features/track/types";
import { RadioLoader } from "@/components/ui/MusicLoadingEffects";
import { cn } from "@/lib/utils";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import ArtistDisplay from "@/features/artist/components/ArtistDisplay";

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface ChartLineProps {
  data: IChartDataPoint[];
  tracks: RankedTrack[]; // RankedTrack ⊇ ChartTrack — fully backward safe
  animationDelay?: number; // seconds — from HeroSection stagger (default 0)
  isLoading: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// SERIES CONFIG — unchanged from v1.0
// ─────────────────────────────────────────────────────────────────────────────

interface SeriesCfg {
  readonly key: "top1" | "top2" | "top3";
  readonly fillOpacity: number;
  readonly fillOpacityDk: number;
  readonly gradId: string;
  readonly filterId: string;
  readonly badgeCls: string;
  readonly ringCls: string;
  readonly trendCls: string;
  readonly peakCls: string;
}

const SERIES: readonly SeriesCfg[] = [
  {
    key: "top1",
    fillOpacity: 0.22,
    fillOpacityDk: 0.28,
    gradId: "sw-grad-0",
    filterId: "sw-glow-0",
    badgeCls: "bg-wave-1/10 text-wave-1 border-wave-1/25",
    ringCls: "ring-wave-1/35",
    trendCls: "text-wave-1",
    peakCls: "text-wave-1",
  },
  {
    key: "top2",
    fillOpacity: 0.2,
    fillOpacityDk: 0.26,
    gradId: "sw-grad-1",
    filterId: "sw-glow-1",
    badgeCls: "bg-wave-5/10 text-wave-5 border-wave-5/25",
    ringCls: "ring-wave-5/35",
    trendCls: "text-wave-5",
    peakCls: "text-wave-5",
  },
  {
    key: "top3",
    fillOpacity: 0.2,
    fillOpacityDk: 0.26,
    gradId: "sw-grad-2",
    filterId: "sw-glow-2",
    badgeCls: "bg-wave-4/10 text-wave-4 border-wave-4/25",
    ringCls: "ring-wave-4/35",
    trendCls: "text-wave-4",
    peakCls: "text-wave-4",
  },
] as const;

// ─────────────────────────────────────────────────────────────────────────────
// UTILITIES
// ─────────────────────────────────────────────────────────────────────────────

function fmtViews(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return n.toLocaleString();
}

function getArtistName(track: ChartTrack | RankedTrack): string {
  return track.artist?.name ?? "Ẩn danh";
}

/**
 * makeTooltipLabel — formats "15:00" → "15:00 · hôm nay"
 * Pure function — no deps, called inside tooltip render only.
 */
function makeTooltipLabel(raw: string): string {
  if (!raw) return "";
  return `${raw} · hôm nay`;
}

// ─────────────────────────────────────────────────────────────────────────────
// HOOK — useChartTheme (unchanged from v1.0)
// ─────────────────────────────────────────────────────────────────────────────

interface ChartTheme {
  mutedFg: string;
  border: string;
  background: string;
  isDark: boolean;
  seriesColors: [string, string, string];
  seriesGlows: [string, string, string];
}

const SSR_DEFAULTS: ChartTheme = {
  mutedFg: "hsl(220 14% 48%)",
  border: "hsl(220 18% 90%)",
  background: "hsl(222 30% 96.5%)",
  isDark: false,
  seriesColors: [
    "hsl(258 88% 65%)",
    "hsl(142 70% 50%)",
    "hsl(36 90% 58%)",
  ],
  seriesGlows: [
    "hsl(258 88% 65% / 0.42)",
    "hsl(142 70% 50% / 0.40)",
    "hsl(36 90% 58% / 0.40)",
  ],
};

function resolveToken(name: string, fallback: string): string {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return raw ? `hsl(${raw})` : fallback;
}

function resolveTokenAlpha(name: string, alpha: number, fallback: string): string {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return raw ? `hsl(${raw} / ${alpha})` : fallback;
}

function readTheme(): ChartTheme {
  return {
    mutedFg: resolveToken("--muted-foreground", SSR_DEFAULTS.mutedFg),
    border: resolveToken("--border", SSR_DEFAULTS.border),
    background: resolveToken("--background", SSR_DEFAULTS.background),
    isDark: document.documentElement.classList.contains("dark"),
    seriesColors: [
      resolveToken("--wave-1", SSR_DEFAULTS.seriesColors[0]),
      resolveToken("--wave-5", SSR_DEFAULTS.seriesColors[1]),
      resolveToken("--wave-4", SSR_DEFAULTS.seriesColors[2]),
    ],
    seriesGlows: [
      resolveTokenAlpha("--wave-1", 0.42, SSR_DEFAULTS.seriesGlows[0]),
      resolveTokenAlpha("--wave-5", 0.4, SSR_DEFAULTS.seriesGlows[1]),
      resolveTokenAlpha("--wave-4", 0.4, SSR_DEFAULTS.seriesGlows[2]),
    ],
  };
}

function useChartTheme(): ChartTheme {
  const [theme, setTheme] = useState<ChartTheme>(() =>
    typeof document === "undefined" ? SSR_DEFAULTS : readTheme(),
  );
  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(readTheme()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme"],
    });
    return () => observer.disconnect();
  }, []);
  return theme;
}

// ─────────────────────────────────────────────────────────────────────────────
// HOOK — usePeakStats (unchanged from v1.0)
// ─────────────────────────────────────────────────────────────────────────────

function usePeakStats(data: IChartDataPoint[]): number[] {
  return useMemo(
    () =>
      SERIES.map((s) =>
        data.reduce((max, row) => {
          const v = Number(row[s.key] ?? 0);
          return v > max ? v : max;
        }, 0),
      ),
    [data],
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// HOOK — useSeriesOpacity (unchanged from v1.0)
// ─────────────────────────────────────────────────────────────────────────────

interface SeriesRenderCfg {
  strokeWidth: number;
  strokeOpacity: number;
  fillOpacity: number;
  showFilter: boolean;
  showActiveDot: boolean;
}

function useSeriesOpacity(activeIndex: number | null): SeriesRenderCfg[] {
  return useMemo(
    () =>
      SERIES.map((_, i) => {
        const isActive = activeIndex === null || activeIndex === i;
        return {
          strokeWidth: isActive ? 2.5 : 1,
          strokeOpacity: isActive ? 1 : 0.055,
          fillOpacity: isActive ? 1 : 0,
          showFilter: isActive,
          showActiveDot: isActive,
        };
      }),
    [activeIndex],
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SVG DEFS (unchanged from v1.0)
// ─────────────────────────────────────────────────────────────────────────────

const ChartDefs = memo(({ theme }: { theme: ChartTheme }) => (
  <defs>
    {SERIES.map((s, i) => {
      const topOpacity = theme.isDark ? s.fillOpacityDk : s.fillOpacity;
      const stroke = theme.seriesColors[i];
      return (
        <React.Fragment key={s.key}>
          <linearGradient id={s.gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity={topOpacity} />
            <stop
              offset="55%"
              stopColor={stroke}
              stopOpacity={topOpacity * 0.28}
            />
            <stop offset="100%" stopColor={stroke} stopOpacity={0} />
          </linearGradient>
          <filter id={s.filterId} x="-15%" y="-80%" width="130%" height="260%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </React.Fragment>
      );
    })}
  </defs>
));
ChartDefs.displayName = "ChartDefs";

// ─────────────────────────────────────────────────────────────────────────────
// CHART TOOLTIP
//
// FIX — label now uses makeTooltipLabel() for "15:00 · hôm nay" format.
// Clock icon added as visual anchor. Time string rendered in font-mono.
// ─────────────────────────────────────────────────────────────────────────────

interface ChartTooltipInnerProps extends TooltipProps<number, string> {
  tracks: RankedTrack[];
}

const ChartTooltipInner = memo((props: any) => {
  const { active, payload, label, tracks, seriesColors } = props as any;
  if (!active || !payload?.length) return null;

  const rows = (payload as any[])
    .map((entry: any, i: number) => ({
      entry,
      track: (tracks as any)[i],
      color: (seriesColors as string[])[i] ?? SSR_DEFAULTS.seriesColors[i],
    }))
    .filter(({ track, entry }: any) => track != null && entry.value != null);

  if (!rows.length) return null;

  const formattedLabel = makeTooltipLabel(label as string);

  return (
    <div
      role="tooltip"
      className={cn(
        "min-w-[210px] rounded-xl overflow-hidden",
        "bg-popover/95 text-popover-foreground",
        "backdrop-blur-2xl saturate-[175%]",
        "border border-border/70",
        "shadow-floating",
      )}
    >
      {/* Time header — FIX: formatted label + Clock icon */}
      <div className="px-3.5 py-2 border-b border-border/50 bg-muted/30">
        <div className="flex items-center gap-1.5">
          <Clock
            aria-hidden="true"
            className="size-[9px] text-muted-foreground shrink-0"
          />
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.14em] font-mono">
            {formattedLabel}
          </p>
        </div>
      </div>

      {/* Series rows */}
      <div className="px-3 py-3 space-y-2.5">
        {rows.map(({ entry, track, color }: any) => (
          <div key={track?._id ?? entry?.id ?? Math.random()} className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="shrink-0 w-[3px] h-8 rounded-full"
              style={{ backgroundColor: color }}
            />
            <div className="w-8 h-8 rounded-lg overflow-hidden border border-border/60 shrink-0">
              <ImageWithFallback
                src={track.coverImage}
                alt=""
                aria-hidden="true"
                className="w-full h-full object-cover"
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11.5px] font-semibold text-foreground/90 truncate leading-snug">
                {track.title}
              </p>
              <div className="flex items-center gap-1 mt-[3px]">
                <Eye
                  aria-hidden="true"
                  className="size-[9px] text-muted-foreground/50 shrink-0"
                />
                <span className="text-[10px] text-muted-foreground font-mono tabular-nums">
                  +{Math.round(Number(entry.value)).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
});
ChartTooltipInner.displayName = "ChartTooltipInner";

// ─────────────────────────────────────────────────────────────────────────────
// TRACK LEGEND CARD (unchanged from v1.0 except track type → RankedTrack)
// ─────────────────────────────────────────────────────────────────────────────

interface TrackLegendCardProps {
  track: RankedTrack;
  seriesIndex: number;
  color: string;
  glow: string;
  isHighlighted: boolean;
  isDimmed: boolean;
  onClick: () => void;
}

const TrackLegendCard = memo(
  ({
    track,
    seriesIndex,
    color,
    glow,
    isHighlighted,
    isDimmed,
    onClick,
  }: TrackLegendCardProps) => {
    const s = SERIES[seriesIndex];
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={isHighlighted && !isDimmed ? true : undefined}
        aria-label={`${isDimmed ? "Chuyển sang" : isHighlighted ? "Đặt lại" : "Xem riêng"}: ${track.title} - ${getArtistName(track)}`}
        className={cn(
          "group relative flex items-center gap-2.5 w-full text-left",
          "rounded-xl border px-3 py-2.5",
          "transition-all duration-200 ease-out",
          "focus-visible:outline-none focus-visible:ring-2",
          "focus-visible:ring-[hsl(var(--ring)/0.55)]",
          "select-none cursor-pointer",
          "bg-surface-1/75 dark:bg-surface-2/45 border-border/60",
          "hover:bg-accent/60 hover:border-border",
          !isDimmed && isHighlighted && cn("ring-1", s.ringCls),
          isDimmed && "opacity-40 hover:opacity-80 scale-[0.985]",
        )}
      >
        <span
          aria-hidden="true"
          className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-[58%] rounded-r-full"
          style={{
            backgroundColor: color,
            opacity: isDimmed ? 0.07 : isHighlighted ? 1 : 0.28,
            boxShadow:
              !isDimmed && isHighlighted ? `0 0 14px ${glow}` : "none",
            transition: "opacity 0.22s ease, box-shadow 0.22s ease",
          }}
        />
        <span
          aria-hidden="true"
          className={cn(
            "ml-2 shrink-0 text-[10px] font-black w-[22px] h-[22px]",
            "rounded-md border flex items-center justify-center font-mono leading-none",
            s.badgeCls,
          )}
        >
          #{seriesIndex + 1}
        </span>
        <div className="relative shrink-0 w-9 h-9 rounded-lg overflow-hidden border border-border/60 shadow-sm">
          <ImageWithFallback
            src={track.coverImage}
            alt={track.title}
            className="w-full h-full object-cover"
            loading="lazy"
            decoding="async"
          />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[12px] font-semibold text-foreground/90 truncate leading-snug">
            {track.title}
          </p>
          <ArtistDisplay
            mainArtist={track.artist}
            featuringArtists={track.featuringArtists}
            className="hover:text-[hsl(var(--foreground))] hover:underline underline-offset-2 transition-colors duration-150 text-track-meta"
          />
        </div>
        <TrendingUp
          aria-hidden="true"
          className={cn(
            "shrink-0 size-3 transition-opacity duration-200",
            s.trendCls,
            isHighlighted && !isDimmed ? "opacity-60" : "opacity-8",
          )}
        />
      </button>
    );
  },
);
TrackLegendCard.displayName = "TrackLegendCard";

// ─────────────────────────────────────────────────────────────────────────────
// LEGEND GRID (unchanged from v1.0 except track type)
// ─────────────────────────────────────────────────────────────────────────────

interface LegendGridProps {
  tracks: RankedTrack[];
  theme: ChartTheme;
  activeIndex: number | null;
  onToggle: (i: number) => void;
}

const LegendGrid = memo(
  ({ tracks, theme, activeIndex, onToggle }: LegendGridProps) => (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
      {tracks.map((track, i) => (
        <TrackLegendCard
          key={track._id ?? i}
          track={track}
          seriesIndex={i}
          color={theme.seriesColors[i] ?? SSR_DEFAULTS.seriesColors[i]}
          glow={theme.seriesGlows[i] ?? SSR_DEFAULTS.seriesGlows[i]}
          isHighlighted={activeIndex === null || activeIndex === i}
          isDimmed={activeIndex !== null && activeIndex !== i}
          onClick={() => onToggle(i)}
        />
      ))}
    </div>
  ),
);
LegendGrid.displayName = "LegendGrid";

// ─────────────────────────────────────────────────────────────────────────────
// CHART CANVAS
//
// FIX 1 — animationDelay prop:
//   Each Area's animationBegin is offset by `animationDelay * 1000` ms.
//   hasMounted ref still gates replay — delay only affects initial draw,
//   live socket updates remain silent (isAnimationActive = false after mount).
//
// FIX 2 — YAxis domain:
//   [0, dataMax => Math.ceil(dataMax * 1.1)] gives 10% headroom above peak.
//   Biểu đồ không bị "dính trần", peak label không overlap the top edge.
//   YAxis remains hidden — domain computation is the only purpose.
// ─────────────────────────────────────────────────────────────────────────────

interface ChartCanvasProps {
  data: IChartDataPoint[];
  tracks: RankedTrack[];
  theme: ChartTheme;
  seriesOpacity: SeriesRenderCfg[];
  showHint: boolean;
  animationDelay: number; // seconds → converted to ms for Recharts
}

const ChartCanvas = memo(
  ({
    data,
    tracks,
    theme,
    seriesOpacity,
    showHint,
    animationDelay,
  }: ChartCanvasProps) => {
    const hasMounted = useRef(false);

    useEffect(() => {
      hasMounted.current = true;
    }, []);

    // Stable tooltip content — memoized on tracks identity
    const tooltipContent = useMemo(
      () => (props: any) => (
        <ChartTooltipInner
          {...props}
          tracks={tracks}
          seriesColors={theme.seriesColors}
        />
      ),
      [tracks, theme.seriesColors],
    );

    const activeDotStyle = useMemo(
      () => ({ r: 5, strokeWidth: 2.5, stroke: theme.background }),
      [theme.background],
    );

    // FIX 2: 10% headroom — biểu đồ không bị dính trần
    const yDomain = useMemo(
      () => [0, (dataMax: number) => Math.ceil(dataMax * 1.1)] as const,
      [],
    );

    // animationDelay in seconds → ms for Recharts animationBegin
    const delayMs = Math.round(animationDelay * 1000);

    return (
      <div
        className={cn(
          "relative rounded-xl border border-border/60 bg-surface-1/65 dark:bg-surface-2/40 overflow-hidden",
          "transition-colors duration-200",
        )}
      >
        <div
          aria-hidden="true"
          className="absolute top-3 left-3 flex items-center gap-1.5 z-10 pointer-events-none"
        >
          <BarChart2 className="size-3 text-muted-foreground/70 shrink-0" />
          <span className="text-[10px] font-semibold text-muted-foreground/70 uppercase tracking-wider">
            Lượt nghe
          </span>
        </div>

        <div
          className="w-full h-[220px] sm:h-[288px] px-1 pt-8 pb-3"
          role="img"
          aria-label="Play count trend chart for top 3 tracks"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 4, right: 16, left: -22, bottom: 0 }}
            >
              <ChartDefs theme={theme} />

              <CartesianGrid
                strokeDasharray="3 7"
                vertical={false}
                stroke={theme.border}
                opacity={0.6}
              />

              <XAxis
                dataKey="time"
                axisLine={false}
                tickLine={false}
                tick={{ fill: theme.mutedFg, fontSize: 10, fontWeight: 600 }}
                dy={8}
                interval="preserveStartEnd"
              />

              {/* FIX 2: domain with 10% headroom */}
              <YAxis hide domain={yDomain} />

              <Tooltip
                cursor={{
                  stroke: theme.mutedFg,
                  strokeWidth: 1,
                  strokeDasharray: "4 4",
                  opacity: 0.22,
                }}
                content={tooltipContent}
                wrapperStyle={{ zIndex: 50 }}
                isAnimationActive={false}
              />

              {SERIES.map((s, i) => {
                if (!tracks[i]) return null;
                const oc = seriesOpacity[i];

                const stroke = theme.seriesColors[i];

                return (
                  <Area
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    stroke={stroke}
                    strokeWidth={oc.strokeWidth}
                    strokeOpacity={oc.strokeOpacity}
                    fillOpacity={oc.fillOpacity}
                    fill={`url(#${s.gradId})`}
                    filter={oc.showFilter ? `url(#${s.filterId})` : undefined}
                    dot={false}
                    activeDot={
                      oc.showActiveDot
                        ? { ...activeDotStyle, fill: stroke }
                        : false
                    }
                    // FIX 1: animate on first mount only, staggered by delayMs
                    isAnimationActive={!hasMounted.current}
                    animationBegin={delayMs + i * 120}
                    animationDuration={800 + i * 180}
                    animationEasing="ease-out"
                  />
                );
              })}
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {showHint && (
          <p
            aria-hidden="true"
            className="sm:hidden text-center text-[11px] text-muted-foreground pb-2.5 font-medium"
          >
            Nhấn bài hát để xem riêng
          </p>
        )}
      </div>
    );
  },
);
ChartCanvas.displayName = "ChartCanvas";

// ─────────────────────────────────────────────────────────────────────────────
// PEAK STAT CARD / PEAK STATS ROW (unchanged from v1.0 except track type)
// ─────────────────────────────────────────────────────────────────────────────

interface PeakStatCardProps {
  track: RankedTrack;
  seriesIndex: number;
  color: string;
  peak: number;
}

const PeakStatCard = memo(({ track, seriesIndex, color, peak }: PeakStatCardProps) => {
  const s = SERIES[seriesIndex];
  return (
    <div className="rounded-xl border border-border/60 bg-surface-1/75 dark:bg-surface-2/45 px-3.5 py-2.5 flex flex-col gap-1 min-w-0 transition-colors duration-200 hover:border-border">
      <div className="flex items-center gap-1.5">
        <span
          aria-hidden="true"
          className="w-[6px] h-[6px] rounded-full shrink-0"
          style={{ backgroundColor: color }}
        />
        <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
          Đỉnh
        </span>
      </div>
      <p
        className={cn(
          "text-base font-black font-mono tabular-nums leading-none",
          s.peakCls,
        )}
        aria-label={`Lượt nghe đỉnh: ${peak.toLocaleString()}`}
      >
        {fmtViews(peak)}
      </p>
      <p className="text-xs text-muted-foreground truncate font-medium leading-snug">
        {track.title}
      </p>
    </div>
  );
});
PeakStatCard.displayName = "PeakStatCard";

const PeakStatsRow = memo(
  ({ tracks, theme, peaks }: { tracks: RankedTrack[]; theme: ChartTheme; peaks: number[] }) => (
    <div className="grid grid-cols-3 gap-2">
      {tracks.map((track, i) => (
        <PeakStatCard
          key={track._id ?? i}
          track={track}
          seriesIndex={i}
          color={theme.seriesColors[i] ?? SSR_DEFAULTS.seriesColors[i]}
          peak={peaks[i]}
        />
      ))}
    </div>
  ),
);
PeakStatsRow.displayName = "PeakStatsRow";

// ─────────────────────────────────────────────────────────────────────────────
// EMPTY STATE (unchanged)
// ─────────────────────────────────────────────────────────────────────────────

const EmptyChartState = memo(() => (
  <div
    role="status"
    aria-live="polite"
    aria-label="Đang tải biểu đồ"
    className="w-full h-[320px] sm:h-[380px] flex flex-col items-center justify-center gap-4 rounded-xl border border-border/60 bg-surface-1/50"
  >
    <RadioLoader glass={false} />
    <p className="text-xs text-muted-foreground font-semibold tracking-wider uppercase">
      Đang tải biểu đồ
    </p>
  </div>
));
EmptyChartState.displayName = "EmptyChartState";

// ─────────────────────────────────────────────────────────────────────────────
// CHART LINE — ORCHESTRATOR
// ─────────────────────────────────────────────────────────────────────────────

export const ChartLine = memo(
  ({ data, tracks, animationDelay = 0, isLoading }: ChartLineProps) => {
    const [activeIndex, setActiveIndex] = useState<number | null>(null);
    const [showHint, setShowHint] = useState(true);

    const hasData = Boolean(data?.length && tracks?.length);
    const displayTracks = useMemo(() => tracks.slice(0, 3), [tracks]);
    const peaks = usePeakStats(data ?? []);
    const theme = useChartTheme();
    const seriesOpacity = useSeriesOpacity(activeIndex);

    const toggleActive = useCallback((i: number) => {
      setActiveIndex((prev) => (prev === i ? null : i));
      setShowHint(false);
    }, []);

    if (isLoading && !hasData) return <EmptyChartState />;

    return (
      <div className="w-full space-y-3 animate-fade-up">
        <LegendGrid
          tracks={displayTracks}
          theme={theme}
          activeIndex={activeIndex}
          onToggle={toggleActive}
        />
        <ChartCanvas
          data={data}
          tracks={displayTracks}
          theme={theme}
          seriesOpacity={seriesOpacity}
          showHint={showHint}
          animationDelay={animationDelay}
        />
        <PeakStatsRow tracks={displayTracks} theme={theme} peaks={peaks} />
      </div>
    );
  },
);
ChartLine.displayName = "ChartLine";

export default ChartLine;
