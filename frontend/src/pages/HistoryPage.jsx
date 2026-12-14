import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  History,
  Search,
  Trash2,
  Clock,
  X,
  Flame,
  CalendarDays,
  Layers,
  ArrowRight,
} from "lucide-react";
import { useMovieContext } from "../context/MovieContext";
import MovieCard from "../components/MovieCard";
import ConfirmDialog from "../components/ConfirmDialog";

function formatViewedDate(iso) {
  if (!iso) return "Viewed recently";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "Viewed recently";
    return d.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "Viewed recently";
  }
}

/* ------------------------------------------------------------------ */
/* Day helpers                                                         */
/* ------------------------------------------------------------------ */

const DAY_MS = 86400000;
const startOfDay = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x.getTime();
};

/* whole days between a view and today (0 = today), or null if undated */
function daysAgo(iso) {
  if (!iso) return null;
  const t = new Date(iso);
  if (Number.isNaN(t.getTime())) return null;
  return Math.max(
    Math.round((startOfDay(Date.now()) - startOfDay(t)) / DAY_MS),
    0,
  );
}

const GROUPS = [
  { id: "today", label: "Today", test: (d) => d === 0 },
  { id: "yesterday", label: "Yesterday", test: (d) => d === 1 },
  {
    id: "week",
    label: "Earlier this week",
    test: (d) => d !== null && d >= 2 && d <= 6,
  },
  {
    id: "earlier",
    label: "Earlier",
    test: (d) => d === null || d >= 7,
  },
];

const TREND_DAYS = 14;

/* ------------------------------------------------------------------ */
/* Styles (injected once, like the other redesigned pages)             */
/* ------------------------------------------------------------------ */

const HS_FX_ID = "history-page-fx-v1";
const HS_FX_CSS = `
@keyframes hs-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes hs-col { from { transform: scaleY(0); } to { transform: scaleY(1); } }
@keyframes hs-pulse { 0% { box-shadow: 0 0 0 0 rgba(147,197,253,.55); } 100% { box-shadow: 0 0 0 12px rgba(147,197,253,0); } }
@keyframes hs-flow { to { background-position: 0 -40px; } }

.hs-rise { animation: hs-rise 560ms cubic-bezier(.22,1,.36,1) var(--d, 0ms) both; }
.hs-col { transform-origin: bottom; animation: hs-col 800ms cubic-bezier(.22,1,.36,1) var(--d, 0ms) backwards; }

/* the timeline rail */
.hs-rail { position: relative; }
.hs-rail::before {
  content: ""; position: absolute; left: 7px; top: 8px; bottom: 0; width: 2px; border-radius: 2px;
  background: linear-gradient(to bottom, rgba(147,197,253,.65), rgba(255,255,255,.08) 38%, rgba(255,255,255,.04));
}
@media (min-width: 640px) { .hs-rail::before { left: 11px; } }
.hs-mark {
  position: absolute; left: 0; top: 4px; width: 16px; height: 16px; transform: rotate(45deg);
  border-radius: 4px; background: #0b0d13; border: 2px solid rgba(255,255,255,.28);
}
@media (min-width: 640px) { .hs-mark { left: 4px; } }
.hs-sec .hs-mark { left: -32px; }
@media (min-width: 640px) { .hs-sec .hs-mark { left: -52px; } }
.hs-mark--now { border-color: #93c5fd; background: #2563eb; animation: hs-pulse 1.8s ease-out infinite; }

.hs-trail-flow { background-image: repeating-linear-gradient(to bottom, rgba(147,197,253,.5) 0 6px, transparent 6px 14px); background-size: 2px 40px; animation: hs-flow 2.2s linear infinite; }

@media (prefers-reduced-motion: reduce) {
  .hs-rise, .hs-col, .hs-mark--now, .hs-trail-flow { animation: none !important; }
}
`;

function useHistoryStyles() {
  useEffect(() => {
    if (document.getElementById(HS_FX_ID)) return;
    const el = document.createElement("style");
    el.id = HS_FX_ID;
    el.textContent = HS_FX_CSS;
    document.head.appendChild(el);
  }, []);
}

/* ================================================================== */

export default function HistoryPage() {
  const {
    recentlyViewed,
    removeRecentlyViewed,
    clearRecentlyViewed,
    recentSearches,
    removeRecentSearch,
    clearRecentSearches,
  } = useMovieContext();

  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [hoveredDayIndex, setHoveredDayIndex] = useState(null);
  const [confirmClearViewed, setConfirmClearViewed] = useState(false);
  const [confirmClearSearches, setConfirmClearSearches] = useState(false);
  const searchBoxRef = useRef(null);
  const groupRefs = useRef({});

  useHistoryStyles();

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const genres = useMemo(() => {
    const set = new Set();
    recentlyViewed.forEach((m) => (m.genres || []).forEach((g) => set.add(g)));
    return [...set].sort();
  }, [recentlyViewed]);

  const genreCounts = useMemo(() => {
    const map = new Map();
    recentlyViewed.forEach((m) =>
      (m.genres || []).forEach((g) => map.set(g, (map.get(g) || 0) + 1)),
    );
    return map;
  }, [recentlyViewed]);

  const filteredMovies = useMemo(() => {
    let list = [...recentlyViewed];
    if (genre) list = list.filter((m) => (m.genres || []).includes(genre));
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((m) => m.title.toLowerCase().includes(q));
    }
    return list;
  }, [recentlyViewed, genre, query]);

  /* the filtered list, split into Today / Yesterday / ... */
  const grouped = useMemo(() => {
    const buckets = GROUPS.map((g) => ({ ...g, items: [] }));
    filteredMovies.forEach((m) => {
      const d = daysAgo(m.viewedAt);
      const b = buckets.find((x) => x.test(d)) || buckets[buckets.length - 1];
      b.items.push(m);
    });
    return buckets.filter((b) => b.items.length > 0);
  }, [filteredMovies]);

  /* activity of the last 14 days, oldest on the left (rolling real-time queue) */
  const trendDays = useMemo(() => {
    const todayStart = startOfDay(Date.now());
    const days = Array.from({ length: TREND_DAYS }, (_, i) => {
      const back = TREND_DAYS - 1 - i;
      const dateObj = new Date(todayStart - back * DAY_MS);
      const targetGroup = GROUPS.find((g) => g.test(back))?.id || "earlier";
      return {
        back,
        isToday: back === 0,
        targetGroup,
        shortLabel:
          back === 0
            ? "Today"
            : dateObj.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              }),
        fullLabel: dateObj.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        count: 0,
      };
    });

    recentlyViewed.forEach((m) => {
      const d = daysAgo(m.viewedAt);
      if (d !== null && d < TREND_DAYS) {
        days[TREND_DAYS - 1 - d].count += 1;
      }
    });

    return days;
  }, [recentlyViewed]);

  const trendMax = Math.max(...trendDays.map((d) => d.count), 1);
  const trendTotal = trendDays.reduce((a, b) => a + b.count, 0);

  const todayCount = trendDays[TREND_DAYS - 1]?.count || 0;
  const weekCount = trendDays
    .slice(TREND_DAYS - 7)
    .reduce((a, b) => a + b.count, 0);
  const topGenre = useMemo(() => {
    let best = null;
    genreCounts.forEach((c, g) => {
      if (!best || c > best[1]) best = [g, c];
    });
    return best;
  }, [genreCounts]);

  const matchingRecentSearches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return recentSearches.slice(0, 6);
    return recentSearches
      .filter((item) => item.toLowerCase().includes(q))
      .slice(0, 6);
  }, [recentSearches, query]);

  const filtersActive = Boolean(genre) || query.trim() !== "";
  const resetFilters = () => {
    setGenre("");
    setQuery("");
  };

  const handleSelectDay = (day) => {
    if (!day || day.count === 0) return;
    const el = groupRefs.current[day.targetGroup];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="relative mx-auto max-w-[1440px] space-y-8 px-5 pt-20 pb-28 sm:px-10 md:pt-8 lg:px-12">
      {/* Header */}
      <div className="hs-rise flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-sm font-medium text-[#93c5fd]">
            <History className="h-4 w-4" />
            <span>Browsing activity</span>
          </div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-[#f4f5f7] sm:text-5xl lg:text-6xl">
            Viewing History{" "}
            <span className="text-[#8e94a4]">({recentlyViewed.length})</span>
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-[#b4b9c4]">
            Movies you opened across CineMatch. Clearing history will never
            remove titles from your Watchlist.
          </p>
        </div>

        {recentlyViewed.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmClearViewed(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/25 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 transition hover:-translate-y-0.5 hover:bg-rose-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear All History
          </button>
        )}
      </div>

      {/* Recently Viewed Section */}
      {recentlyViewed.length === 0 ? (
        <div className="hs-rise relative overflow-hidden rounded-3xl border border-white/[0.09] bg-[#0b0d13] px-5 py-12 sm:px-10 sm:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 left-0 h-64 w-64 rounded-full bg-[#2563eb]/15 blur-[90px]"
          />

          {/* an empty timeline, waiting for its first entry */}
          <div className="hs-rail relative pl-8 sm:pl-14">
            <span className="hs-mark hs-mark--now" />
            <p className="font-display text-lg font-bold text-white">Today</p>
            <div className="mt-4 flex gap-3 sm:gap-4">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="flex aspect-[2/3] w-24 items-center justify-center rounded-xl border border-dashed border-white/20 bg-white/[0.03] sm:w-32"
                  style={{ opacity: 1 - i * 0.28 }}
                >
                  <History className="h-5 w-5 text-white/20" />
                </div>
              ))}
            </div>
          </div>

          <div className="relative mt-10 space-y-1.5 text-center">
            <p className="font-display text-xl font-bold text-[#f4f5f7] sm:text-2xl">
              No viewing history yet
            </p>
            <p className="mx-auto max-w-sm text-xs leading-relaxed text-[#8e94a4] sm:text-sm">
              Movies appear here automatically whenever you visit their Movie
              Detail page.
            </p>
            <div className="pt-4">
              <Link
                to="/recommendations"
                className="btn-cinema-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-semibold"
              >
                Explore Movies
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Snapshot: stats + the last 14 days */}
          <section
            className="hs-rise grid gap-4 lg:grid-cols-[1fr_1.25fr]"
            style={{ "--d": "60ms" }}
          >
            {/* Natural, grounded stat cards */}
            <div className="grid grid-cols-2 gap-3">
              {[
                {
                  icon: Layers,
                  value: recentlyViewed.length,
                  label: "Titles opened",
                },
                {
                  icon: Flame,
                  value: todayCount,
                  label: "Viewed today",
                },
                {
                  icon: CalendarDays,
                  value: weekCount,
                  label: "Last 7 days",
                },
                {
                  icon: History,
                  value: topGenre ? topGenre[0] : "—",
                  label: "Most viewed genre",
                  small: true,
                },
              ].map(({ icon: Icon, value, label, small }) => (
                <div
                  key={label}
                  className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#12141a] p-4 transition-colors hover:border-white/15 hover:bg-[#161922] sm:p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#8e94a4]">
                      {label}
                    </span>
                    <Icon className="h-4 w-4 text-[#6b7280]" />
                  </div>
                  <p
                    className={`mt-4 truncate font-display font-semibold tracking-tight text-[#f4f5f7] ${
                      small ? "text-xl sm:text-2xl" : "text-2xl sm:text-3xl"
                    }`}
                  >
                    {value}
                  </p>
                </div>
              ))}
            </div>

            {/* Rolling 14-day queue chart with per-day labels */}
            <div className="rounded-3xl border border-white/[0.09] bg-[#0b0d13] p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-white">
                    Last 14 days
                  </h2>
                  <p className="mt-0.5 text-xs text-[#8e94a4]">
                    {trendTotal > 0
                      ? `${trendTotal} title${trendTotal === 1 ? "" : "s"} opened`
                      : "Activity shows up here as you browse."}
                  </p>
                </div>
              </div>

              <div
                className="mt-5 grid grid-cols-14 items-end gap-1 sm:gap-1.5"
                onMouseLeave={() => setHoveredDayIndex(null)}
              >
                {trendDays.map((day, i) => {
                  const isHovered = hoveredDayIndex === i;
                  const isDimmed =
                    hoveredDayIndex !== null && hoveredDayIndex !== i;

                  return (
                    <button
                      key={day.fullLabel}
                      type="button"
                      onMouseEnter={() => setHoveredDayIndex(i)}
                      onFocus={() => setHoveredDayIndex(i)}
                      onClick={() => handleSelectDay(day)}
                      title={`${day.count} ${day.count === 1 ? "movie" : "movies"} · ${day.fullLabel}${day.count > 0 ? " (click to jump)" : ""}`}
                      className={`group flex flex-col items-center rounded-md transition-opacity duration-200 focus:outline-none ${
                        day.count > 0 ? "cursor-pointer" : "cursor-default"
                      } ${isDimmed ? "opacity-35" : "opacity-100"}`}
                    >
                      <div className="flex h-28 w-full flex-col items-center justify-end">
                        <span
                          className={`mb-1 text-[10px] font-semibold leading-none tabular-nums transition-transform duration-200 ${
                            isHovered
                              ? "-translate-y-0.5 scale-110 text-white"
                              : ""
                          } ${
                            day.count > 0
                              ? day.isToday
                                ? "text-[#fbbf24]"
                                : "text-[#e4e6eb]"
                              : "text-[#525866]"
                          }`}
                        >
                          {day.count}
                        </span>
                        <div
                          className={`hs-col w-full rounded-t-md transition-transform duration-200 ${
                            isHovered ? "scale-x-105 brightness-110" : ""
                          } ${
                            day.isToday
                              ? "bg-gradient-to-t from-[#e879f9] to-[#fbbf24]"
                              : "bg-gradient-to-t from-[#2563eb] to-[#93c5fd]"
                          }`}
                          style={{
                            height: `${Math.max(
                              (day.count / trendMax) * 85,
                              day.count ? 12 : 4,
                            )}%`,
                            opacity: day.count ? 1 : 0.22,
                            "--d": `${i * 35}ms`,
                          }}
                        />
                      </div>
                      <span
                        className={`mt-2 w-full truncate text-center text-[9px] leading-tight sm:text-[10px] ${
                          day.isToday
                            ? "font-semibold text-[#f4f5f7]"
                            : "text-[#8e94a4]"
                        } ${i % 2 === 1 && !day.isToday ? "hidden sm:block" : "block"}`}
                      >
                        {day.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Toolbar with real-world Recent Searches dropdown */}
          <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#14151a] p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div ref={searchBoxRef} className="relative min-w-[210px] flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8e94a4]" />
                <input
                  value={query}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setSearchFocused(true);
                  }}
                  placeholder="Search your viewing history..."
                  className="w-full rounded-xl border border-white/12 bg-[#0d0e12] py-2.5 pr-9 pl-10 text-xs text-[#f4f5f7] placeholder-[#8e94a4] outline-none transition focus:border-[#3b82f6]"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Clear search text"
                    className="absolute top-1/2 right-2.5 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-[#8e94a4] hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}

                {/* Real-world recent searches dropdown */}
                {searchFocused && matchingRecentSearches.length > 0 && (
                  <div className="absolute top-full right-0 left-0 z-30 mt-1.5 overflow-hidden rounded-xl border border-white/12 bg-[#111318] shadow-2xl shadow-black/70">
                    <div className="flex items-center justify-between border-b border-white/[0.06] px-3.5 py-2">
                      <span className="text-[11px] font-medium text-[#8e94a4]">
                        Recent searches
                      </span>
                      <button
                        type="button"
                        onClick={() => setConfirmClearSearches(true)}
                        className="text-[11px] font-medium text-[#8e94a4] transition hover:text-rose-300"
                      >
                        Clear all
                      </button>
                    </div>
                    <ul className="divide-y divide-white/[0.04] py-1">
                      {matchingRecentSearches.map((term) => (
                        <li
                          key={term}
                          className="group flex items-center justify-between px-3 py-2 transition hover:bg-white/[0.05]"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setQuery(term);
                              setSearchFocused(false);
                            }}
                            className="flex flex-1 items-center gap-2.5 text-left text-xs text-[#e4e6eb]"
                          >
                            <Clock className="h-3.5 w-3.5 shrink-0 text-[#6b7280]" />
                            <span className="truncate">{term}</span>
                          </button>
                          <div className="flex items-center gap-1">
                            <Link
                              to={`/recommendations?title=${encodeURIComponent(term)}`}
                              onClick={() => setSearchFocused(false)}
                              className="rounded px-2 py-0.5 text-[10px] font-medium text-[#93c5fd] opacity-0 transition group-hover:opacity-100 hover:bg-[#2563eb]/20"
                            >
                              Explore
                            </Link>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeRecentSearch(term);
                              }}
                              aria-label={`Remove ${term}`}
                              className="flex h-6 w-6 items-center justify-center rounded-md text-[#6b7280] transition hover:bg-white/10 hover:text-rose-300"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {filtersActive && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/35 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25 hover:text-white"
                >
                  <X className="h-3 w-3" />
                  Reset
                </button>
              )}
            </div>

            {genres.length > 0 && (
              <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
                {["", ...genres].map((g) => (
                  <button
                    key={g || "all"}
                    type="button"
                    onClick={() => setGenre(g)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-medium transition ${
                      genre === g
                        ? "border-[#3b82f6] bg-[#2563eb] font-semibold text-white"
                        : "border-white/10 bg-white/[0.04] text-[#b4b9c4] hover:border-white/25 hover:text-[#f4f5f7]"
                    }`}
                  >
                    {g || "All"}
                    <span
                      className={`text-[10px] ${genre === g ? "text-white/70" : "text-[#6b7280]"}`}
                    >
                      {g ? genreCounts.get(g) : recentlyViewed.length}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <p
              className="text-[11px] text-[#8e94a4]"
              role="status"
              aria-live="polite"
            >
              Showing {filteredMovies.length} of {recentlyViewed.length} titles
            </p>
          </div>

          {/* Timeline */}
          {filteredMovies.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 py-14 text-center text-sm text-[#8e94a4]">
              No history entries match your filter.
            </div>
          ) : (
            <div className="hs-rail space-y-10 pl-8 sm:pl-14">
              {grouped.map((group, gi) => (
                <section
                  key={group.id}
                  ref={(node) => {
                    groupRefs.current[group.id] = node;
                  }}
                  className="hs-sec relative scroll-mt-20"
                >
                  <span
                    aria-hidden="true"
                    className={`hs-mark ${gi === 0 && group.id === "today" ? "hs-mark--now" : ""}`}
                    style={{ top: 6 }}
                  />
                  <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
                      {group.label}
                    </h2>
                    <span className="rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-semibold text-[#b4b9c4]">
                      {group.items.length} title
                      {group.items.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4 xl:grid-cols-5">
                    {group.items.map((movie, idx) => (
                      <MovieCard
                        key={`${movie.title}-${group.id}-${idx}`}
                        movie={movie}
                        index={idx}
                        showTrailerAction
                        onRemove={removeRecentlyViewed}
                        removeLabel={`Remove ${movie.title} from history`}
                        footerBadge={
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#8e94a4]">
                            <Clock className="h-3 w-3" />
                            {formatViewedDate(movie.viewedAt)}
                          </span>
                        }
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={confirmClearViewed}
        title="Clear all viewing history?"
        description="This permanently clears all recently viewed movies from your browsing history. Your saved Watchlist will not be affected."
        confirmLabel="Clear History"
        onConfirm={clearRecentlyViewed}
        onCancel={() => setConfirmClearViewed(false)}
      />

      <ConfirmDialog
        open={confirmClearSearches}
        title="Clear recent searches?"
        description="This removes all saved search titles from your recent search list. Your Watchlist and viewing history will not be affected."
        confirmLabel="Clear Searches"
        onConfirm={clearRecentSearches}
        onCancel={() => setConfirmClearSearches(false)}
      />
    </div>
  );
}
