// ─────────────────────────────────────────────────────────────────────────────
// services/recommendation.scoring.ts
//
// Pure scoring & mixing primitives for the 4-tier Hybrid + Catalog Revival
// Recommendation Engine (no I/O, easy to unit-test).
// ─────────────────────────────────────────────────────────────────────────────

export type RecommendReasonCode =
  | "artist"
  | "genre"
  | "mood"
  | "familiar"
  | "rediscover"
  | "hidden_gem"
  | "catalog_revival"
  | "co_listen"
  | "new_release"
  | "trending";

export interface CatalogHealthMetrics {
  totalReadyTracks: number;
  activeTracks30d: number;
  dormantTracks14d: number;
  exposedTracks7d: number;
  medianPlayCount: number;
  totalPlays30d: number;
  longTailPlays30d: number;
  totalCompletes: number;
  totalEarlySkips: number;
  catalogCoverage30d: number;
  longTailPlayShare: number;
  exposureCoverage7d: number;
  hiddenGemAcceptanceRate: number | null;
  computedAt: string;
}

export interface FourTierRatios {
  familiar: number;
  personalized: number;
  revival: number;
  discovery: number;
}

/**
 * Default tier split:
 *   27% Quen thuộc & Hồi ức (familiar + rediscover)
 *   33% Cùng gu cá nhân hóa (multi-bucket personalized)
 *   28% Kho cũ / Ngọc ẩn (anti-starvation revival — giai đoạn đầu 25–30%)
 *   12% Bài mới phát hành (cold-start discovery)
 */
export const DEFAULT_TIER_RATIOS: FourTierRatios = {
  familiar: 0.27,
  personalized: 0.33,
  revival: 0.28,
  discovery: 0.12,
};

/** Ngưỡng tối thiểu ngày user chưa nghe lại một bài quen để xếp vào Rediscover */
export const REDISCOVER_MIN_DAYS = 14;

/** Ngưỡng ngày cả hệ thống chưa có ai nghe để xem là dormant (ngủ đông) */
export const DORMANT_GLOBAL_DAYS = 14;

/**
 * Tính tỷ trọng 4 tầng theo thanh trượt `mix` (0 = an toàn, 1 = đào kho sâu).
 * Không truyền `mix` → dùng DEFAULT_TIER_RATIOS (revival = 0.28).
 */
export function mixFourTierRatios(mix?: number): FourTierRatios {
  if (mix === undefined || Number.isNaN(mix)) {
    return { ...DEFAULT_TIER_RATIOS };
  }
  const t = Math.min(1, Math.max(0, mix));
  const round = (n: number) => Math.round(n * 1e6) / 1e6;
  const familiar = round(0.5 - 0.4 * t);
  const revival = round(0.15 + 0.3 * t);
  const discovery = round(0.05 + 0.1 * t);
  const personalized = round(Math.max(0, 1 - familiar - revival - discovery));
  return { familiar, personalized, revival, discovery };
}

/**
 * Tính điểm chất lượng bài hát [0, 1] có Bayesian smoothing (prior trung tính 0.60)
 * và Anti-Junk Guard cho các bài bị skip sớm liên tục.
 */
export function computeQualityScore(input: {
  completes: number;
  earlySkips: number;
  likeCount: number;
  playCount: number;
}): number {
  const completes = Math.max(0, input.completes || 0);
  const earlySkips = Math.max(0, input.earlySkips || 0);
  const likeCount = Math.max(0, input.likeCount || 0);
  const playCount = Math.max(0, input.playCount || 0);

  const totalSignals = completes + earlySkips;
  const completionRate = (completes + 3) / (totalSignals + 5);
  const likeRatio = Math.min(1, (likeCount / (playCount + 20)) * 5);
  const base = 0.75 * completionRate + 0.25 * likeRatio;

  if (totalSignals >= 15 && earlySkips / totalSignals > 0.75) {
    return Math.min(1, Math.max(0, base * 0.35));
  }

  return Math.min(1, Math.max(0, base));
}

/**
 * Tính điểm "giải cứu kho nhạc cũ / ít người nghe" [0, 1].
 * Không chỉ dựa vào tuổi bài hát mà ưu tiên đồng thời:
 *   - ít lượt nghe (underdog)
 *   - ít được hệ thống hiển thị 7 ngày qua (starvation)
 *   - lâu chưa có ai nghe trên toàn hệ thống (dormancy)
 *   - tuổi đời bài hát (age)
 * Có nhân điều chế theo `qualityScore` để không spam bài bị người nghe từ chối.
 */
export function computeRevivalScore(input: {
  playCount: number;
  medianPlayCount: number;
  exposure7d: number;
  isDormantGlobally: boolean;
  ageDays: number;
  qualityScore: number;
}): number {
  const playCount = Math.max(0, input.playCount || 0);
  const median = Math.max(0, input.medianPlayCount || 0);
  const exposure7d = Math.max(0, input.exposure7d || 0);
  const ageDays = Math.max(0, input.ageDays || 0);
  const quality = Math.min(1, Math.max(0, input.qualityScore));

  const underdogBase = 1 / Math.log(Math.E + playCount);
  const underdog = Math.min(1, underdogBase + (playCount <= median ? 0.15 : 0));
  const starvation = 1 / (1 + exposure7d / 5);
  const dormancy = input.isDormantGlobally ? 1.0 : 0.25;
  const age = Math.min(1, 0.3 + (ageDays / 21) * 0.7);

  const raw = 0.35 * underdog + 0.3 * starvation + 0.25 * dormancy + 0.1 * age;
  const modulated = raw * (0.4 + 0.6 * quality);

  return Math.min(1, Math.max(0, modulated));
}

/**
 * Điểm tổng hợp cho tầng cá nhân hóa (Multi-bucket Hybrid).
 */
export function computeHybridScore(input: {
  taste: number;
  quality: number;
  revival: number;
  context: number;
  fatigue: number;
}): number {
  return (
    0.5 * input.taste +
    0.2 * input.quality +
    0.2 * input.revival +
    0.1 * input.context -
    Math.max(0, input.fatigue)
  );
}

/**
 * Điểm ưu tiên cho tầng Kho cũ / Ngọc ẩn (revival & hidden-gems).
 */
export function computeRevivalPriorityScore(input: {
  taste: number;
  quality: number;
  revival: number;
  fatigue: number;
}): number {
  return (
    0.35 * input.taste +
    0.25 * input.quality +
    0.4 * input.revival -
    Math.max(0, input.fatigue)
  );
}

interface SpreadableTrack {
  _id: { toString(): string };
  artist?: unknown;
  album?: unknown;
}

function getEntityKey(entity: unknown, fallback = "unknown"): string {
  if (!entity) return fallback;
  if (typeof entity === "object" && "_id" in entity) {
    const id = (entity as { _id?: { toString(): string } | string })._id;
    return id ? id.toString() : fallback;
  }
  if (typeof entity === "string" && entity) return entity;
  if (typeof (entity as { toString?: () => string }).toString === "function") {
    const str = (entity as { toString(): string }).toString();
    return str && str !== "[object Object]" ? str : fallback;
  }
  return fallback;
}

/**
 * Giới hạn mật độ nghệ sĩ & tránh trùng album liên tiếp:
 *   - Tối đa 2 bài liên tiếp cùng nghệ sĩ
 *   - Một nghệ sĩ tối đa `max(2, ceil(limit * 0.25))` bài trong batch
 *   - Tránh đặt 2 bài cùng album cạnh nhau nếu vẫn còn ứng viên khác hợp lệ
 *   - Nếu vì pool ít nghệ sĩ mà chưa đủ `limit`, lấp phần còn lại để tránh trả danh sách rỗng
 */
export function capArtistAndAlbumSpread<T extends SpreadableTrack>(
  tracks: T[],
  limit: number = tracks.length,
): T[] {
  if (tracks.length <= 1 || limit <= 0) return tracks.slice(0, Math.max(0, limit));

  const maxConsecutiveArtist = 2;
  const maxArtistShare = Math.max(maxConsecutiveArtist, Math.ceil(limit * 0.25));
  const result: T[] = [];
  const pending = [...tracks];
  const artistCounts = new Map<string, number>();

  const satisfiesArtist = (track: T): boolean => {
    const key = getEntityKey(track.artist);
    if ((artistCounts.get(key) ?? 0) >= maxArtistShare) return false;
    let run = 0;
    for (let i = result.length - 1; i >= 0 && run < maxConsecutiveArtist; i -= 1) {
      if (getEntityKey(result[i].artist) !== key) break;
      run += 1;
    }
    return run < maxConsecutiveArtist;
  };

  const satisfiesAlbum = (track: T): boolean => {
    const albumKey = getEntityKey(track.album, "");
    if (!albumKey || result.length === 0) return true;
    const prevAlbumKey = getEntityKey(result[result.length - 1].album, "");
    return albumKey !== prevAlbumKey;
  };

  while (pending.length > 0 && result.length < limit) {
    let index = pending.findIndex((t) => satisfiesArtist(t) && satisfiesAlbum(t));
    if (index === -1) {
      index = pending.findIndex((t) => satisfiesArtist(t));
    }
    if (index === -1) break;

    const [picked] = pending.splice(index, 1);
    result.push(picked);
    const key = getEntityKey(picked.artist);
    artistCounts.set(key, (artistCounts.get(key) ?? 0) + 1);
  }

  // Fallback: nếu catalog ít nghệ sĩ, vẫn lấp cho đủ để không đánh rơi bài hát
  if (result.length < limit && pending.length > 0) {
    for (const leftover of pending) {
      if (result.length >= limit) break;
      result.push(leftover);
    }
  }

  return result;
}

/**
 * Xen kẽ 4 tầng theo chu kỳ cân bằng để bài kho cũ (revival) và bài mới (discovery)
 * xuất hiện tự nhiên xuyên suốt danh sách, không bị dồn hết xuống cuối.
 */
export function arrangeFourTierFeed<T extends SpreadableTrack>(
  tiers: {
    familiar: T[];
    personalized: T[];
    revival: T[];
    discovery: T[];
  },
  limit: number,
): T[] {
  if (limit <= 0) return [];

  const queues: Record<"familiar" | "personalized" | "revival" | "discovery", T[]> = {
    familiar: [...tiers.familiar],
    personalized: [...tiers.personalized],
    revival: [...tiers.revival],
    discovery: [...tiers.discovery],
  };

  const cycle: Array<keyof typeof queues> = [
    "familiar",
    "personalized",
    "revival",
    "personalized",
    "familiar",
    "revival",
    "discovery",
    "personalized",
    "revival",
    "familiar",
  ];

  const merged: T[] = [];
  const seen = new Set<string>();

  const takeFrom = (key: keyof typeof queues): boolean => {
    const q = queues[key];
    while (q.length > 0) {
      const candidate = q.shift()!;
      const id = candidate._id.toString();
      if (seen.has(id)) continue;
      seen.add(id);
      merged.push(candidate);
      return true;
    }
    return false;
  };

  let progress = true;
  while (progress && merged.length < limit * 2) {
    progress = false;
    for (const slot of cycle) {
      if (takeFrom(slot)) {
        progress = true;
      }
    }
  }

  // Lấy nốt phần dư nếu còn
  for (const key of ["personalized", "revival", "familiar", "discovery"] as const) {
    while (takeFrom(key)) {
      // drain
    }
  }

  return capArtistAndAlbumSpread(merged, limit);
}

/**
 * Item-Item Co-Listening similarity (cosine) từ lịch sử nghe 30 ngày của người dùng.
 * Bỏ qua phiên quá ít (<2 bài) hoặc quá nhiễu (>50 bài) để giữ chất lượng tín hiệu.
 */
export function computeCoListeningPairs(
  userTrackSets: string[][],
  maxNeighbors = 15,
): Map<string, Array<[string, number]>> {
  const trackCounts = new Map<string, number>();
  const pairCounts = new Map<string, Map<string, number>>();

  for (const rawSet of userTrackSets) {
    const unique = [...new Set(rawSet.filter(Boolean))];
    if (unique.length < 2 || unique.length > 50) continue;

    for (const id of unique) {
      trackCounts.set(id, (trackCounts.get(id) ?? 0) + 1);
    }

    for (let i = 0; i < unique.length; i += 1) {
      const a = unique[i];
      for (let j = i + 1; j < unique.length; j += 1) {
        const b = unique[j];
        let mapA = pairCounts.get(a);
        if (!mapA) {
          mapA = new Map();
          pairCounts.set(a, mapA);
        }
        mapA.set(b, (mapA.get(b) ?? 0) + 1);

        let mapB = pairCounts.get(b);
        if (!mapB) {
          mapB = new Map();
          pairCounts.set(b, mapB);
        }
        mapB.set(a, (mapB.get(a) ?? 0) + 1);
      }
    }
  }

  const result = new Map<string, Array<[string, number]>>();
  for (const [trackId, neighbors] of pairCounts.entries()) {
    const countA = trackCounts.get(trackId) ?? 0;
    if (countA <= 0) continue;

    const scored: Array<[string, number]> = [];
    for (const [neighborId, coCount] of neighbors.entries()) {
      const countB = trackCounts.get(neighborId) ?? 0;
      if (countB <= 0) continue;
      const sim = coCount / Math.sqrt(countA * countB);
      const rounded = Math.round(sim * 10000) / 10000;
      if (rounded > 0) scored.push([neighborId, rounded]);
    }
    scored.sort((a, b) => b[1] - a[1]);
    result.set(trackId, scored.slice(0, maxNeighbors));
  }

  return result;
}

/**
 * Tổng hợp chỉ số sức khỏe kho nhạc (Catalog Health) cho Admin Dashboard.
 */
export function summarizeCatalogHealth(input: {
  totalReadyTracks: number;
  activeTracks30d: number;
  dormantTracks14d: number;
  longTailPlays30d: number;
  totalPlays30d: number;
  exposedTracks7d: number;
  totalCompletes: number;
  totalEarlySkips: number;
  medianPlayCount: number;
}): CatalogHealthMetrics {
  const roundPct = (num: number, den: number) => {
    if (den <= 0) return 0;
    return Math.round((Math.min(den, Math.max(0, num)) / den) * 1000) / 10;
  };

  const totalFeedback =
    Math.max(0, input.totalCompletes) + Math.max(0, input.totalEarlySkips);
  const hiddenGemAcceptanceRate =
    totalFeedback > 0
      ? Math.round((Math.max(0, input.totalCompletes) / totalFeedback) * 1000) / 10
      : null;

  return {
    totalReadyTracks: Math.max(0, input.totalReadyTracks),
    activeTracks30d: Math.max(0, input.activeTracks30d),
    dormantTracks14d: Math.max(0, input.dormantTracks14d),
    exposedTracks7d: Math.max(0, input.exposedTracks7d),
    medianPlayCount: Math.max(0, input.medianPlayCount),
    totalPlays30d: Math.max(0, input.totalPlays30d),
    longTailPlays30d: Math.max(0, input.longTailPlays30d),
    totalCompletes: Math.max(0, input.totalCompletes),
    totalEarlySkips: Math.max(0, input.totalEarlySkips),
    catalogCoverage30d: roundPct(input.activeTracks30d, input.totalReadyTracks),
    longTailPlayShare: roundPct(input.longTailPlays30d, input.totalPlays30d),
    exposureCoverage7d: roundPct(input.exposedTracks7d, input.totalReadyTracks),
    hiddenGemAcceptanceRate,
    computedAt: new Date().toISOString(),
  };
}
