import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bookmark,
  Star,
  Search,
  Trash2,
  LayoutGrid,
  List,
  Play,
  Sparkles,
  Shuffle,
  X,
  ArrowRight,
} from "lucide-react";
import { useMovieContext } from "../context/MovieContext";
import MovieCard from "../components/MovieCard";
import PosterArtwork from "../components/PosterArtwork";
import SelectDropdown from "../components/SelectDropdown";

const rate = (m) => parseFloat(m.imdb_rating || m.vote_average) || 0;

const SORTS = [
  { value: "added", label: "Recently Added" },
  { value: "rating", label: "Top Rated" },
  { value: "year", label: "Newest Release" },
  { value: "title", label: "Title A–Z" },
];

const PALETTE = [
  "#38bdf8",
  "#e879f9",
  "#fbbf24",
  "#34d399",
  "#f87171",
  "#a78bfa",
  "#2dd4bf",
  "#fb7185",
];

/* ------------------------------------------------------------------ */
/* Styles (injected once, like the Blend, Vibe and Insights pages)     */
/* ------------------------------------------------------------------ */

const WL_FX_ID = "watchlist-page-fx-v1";
const WL_FX_CSS = `
@keyframes wl-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes wl-col { from { transform: scaleY(0); } to { transform: scaleY(1); } }
@keyframes wl-row { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes wl-float-a { 0%,100% { transform: rotate(-8deg) translateY(0); } 50% { transform: rotate(-8deg) translateY(-8px); } }
@keyframes wl-float-b { 0%,100% { transform: rotate(5deg) translateY(0); } 50% { transform: rotate(5deg) translateY(-12px); } }
@keyframes wl-float-c { 0%,100% { transform: rotate(14deg) translateY(0); } 50% { transform: rotate(14deg) translateY(-6px); } }

.wl-rise { animation: wl-rise 560ms cubic-bezier(.22,1,.36,1) var(--d, 0ms) both; }
.wl-col { transform-origin: bottom; animation: wl-col 800ms cubic-bezier(.22,1,.36,1) var(--d, 0ms) backwards; }
.wl-row { transform-origin: left; animation: wl-row 800ms cubic-bezier(.22,1,.36,1) var(--d, 0ms) backwards; }

/* A cinema ticket: the poster is the stub, with a perforated tear line */
.wl-ticket {
  --cut: 7rem;
  position: relative;
  -webkit-mask:
    radial-gradient(circle 9px at var(--cut) 0, #0000 97%, #000) top / 100% 51% no-repeat,
    radial-gradient(circle 9px at var(--cut) 100%, #0000 97%, #000) bottom / 100% 51% no-repeat;
  mask:
    radial-gradient(circle 9px at var(--cut) 0, #0000 97%, #000) top / 100% 51% no-repeat,
    radial-gradient(circle 9px at var(--cut) 100%, #0000 97%, #000) bottom / 100% 51% no-repeat;
}
@media (min-width: 640px) { .wl-ticket { --cut: 8rem; } }
.wl-ticket::after {
  content: ""; position: absolute; top: 14px; bottom: 14px; left: var(--cut);
  border-left: 2px dashed rgba(255,255,255,.16); pointer-events: none;
}

.wl-ghost-a { animation: wl-float-a 6s ease-in-out infinite; }
.wl-ghost-b { animation: wl-float-b 7s ease-in-out infinite; }
.wl-ghost-c { animation: wl-float-c 8s ease-in-out infinite; }

@media (prefers-reduced-motion: reduce) {
  .wl-rise, .wl-col, .wl-row, .wl-ghost-a, .wl-ghost-b, .wl-ghost-c { animation: none !important; }
}
`;

function useWatchlistStyles() {
  useEffect(() => {
    if (document.getElementById(WL_FX_ID)) return;
    const el = document.createElement("style");
    el.id = WL_FX_ID;
    el.textContent = WL_FX_CSS;
    document.head.appendChild(el);
  }, []);
}

/* ------------------------------------------------------------------ */
/* Ticket-style row (list view)                                        */
/* ------------------------------------------------------------------ */

function WatchlistRowCard({ movie, index }) {
  const navigate = useNavigate();
  const { toggleWatchlist, openTrailer } = useMovieContext();

  const openDetails = () =>
    navigate(`/movie/${encodeURIComponent(movie.title)}`, {
      state: { movie, seedMovie: null },
    });

  return (
    <article
      style={{ animationDelay: `${Math.min(index * 40, 320)}ms` }}
      className="animate-card-in wl-ticket group flex min-h-[176px] overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#171a24] to-[#101219] transition-all duration-300 hover:border-white/25"
    >
      <div
        onClick={openDetails}
        className="relative w-28 shrink-0 cursor-pointer overflow-hidden bg-black sm:w-32"
      >
        <PosterArtwork
          movie={movie}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
        {rate(movie) > 0 && (
          <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-md bg-black/75 px-1.5 py-0.5 text-[11px] font-bold text-amber-200 backdrop-blur">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            {movie.imdb_rating || movie.vote_average}
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 p-4 pl-5 sm:p-5 sm:pl-6">
        <div className="space-y-1.5">
          <h3
            onClick={openDetails}
            className="line-clamp-1 cursor-pointer font-display text-base font-bold text-[#f4f5f7] transition group-hover:text-[#93c5fd] sm:text-lg"
          >
            {movie.title}
          </h3>
          <p className="text-xs text-[#8e94a4]">
            {[movie.release_year, movie.genres?.slice(0, 3).join(" · ")]
              .filter(Boolean)
              .join("  ·  ")}
          </p>
          <p className="line-clamp-2 text-xs leading-relaxed text-[#b4b9c4]">
            {movie.overview || "Open movie details to read synopsis and cast."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openTrailer(movie)}
            className="btn-cinema-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs"
          >
            <Play className="h-3.5 w-3.5 fill-white text-white" />
            Watch Trailer
          </button>
          <button
            type="button"
            onClick={openDetails}
            className="btn-cinema-secondary rounded-full px-4 py-2 text-xs"
          >
            Details
          </button>
          <button
            type="button"
            onClick={() => toggleWatchlist(movie)}
            aria-label={`Remove ${movie.title} from watchlist`}
            title="Remove from watchlist"
            className="ml-auto flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-[#8e94a4] transition hover:border-rose-400/40 hover:bg-rose-500/15 hover:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Tonight's pick: one big spotlight, shuffle for another              */
/* ------------------------------------------------------------------ */

function Spotlight({ movie, isTop, canShuffle, onShuffle }) {
  const navigate = useNavigate();
  const { openTrailer } = useMovieContext();

  const openDetails = () =>
    navigate(`/movie/${encodeURIComponent(movie.title)}`, {
      state: { movie, seedMovie: null },
    });

  return (
    <section
      key={movie.title}
      className="wl-rise relative overflow-hidden rounded-3xl border border-white/[0.09] bg-[#0b0d13]"
    >
      {movie.poster_url && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 scale-125 bg-cover bg-center opacity-[0.3] blur-[70px] saturate-150"
          style={{ backgroundImage: `url(${movie.poster_url})` }}
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0b0d13] via-[#0b0d13]/75 to-[#0b0d13]/35"
      />

      <div className="relative flex items-center gap-5 p-5 sm:gap-8 sm:p-8">
        <div
          onClick={openDetails}
          className="group relative aspect-[2/3] w-28 shrink-0 cursor-pointer overflow-hidden rounded-xl border border-white/15 bg-black shadow-[0_28px_60px_-18px_rgba(0,0,0,0.95)] sm:w-44"
        >
          <PosterArtwork
            movie={movie}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </div>

        <div className="min-w-0 flex-1 space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[11px] font-bold tracking-[0.14em] text-[#93c5fd] uppercase">
            <Sparkles className="h-3 w-3" />
            {isTop ? "Your top rated" : "Tonight's pick"}
          </span>

          <h2
            onClick={openDetails}
            className="line-clamp-2 cursor-pointer font-display text-2xl leading-tight font-bold text-white sm:text-4xl"
          >
            {movie.title}
          </h2>

          <div className="flex flex-wrap items-center gap-2 text-xs text-[#b4b9c4]">
            {rate(movie) > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2.5 py-1 font-bold text-amber-200">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {movie.imdb_rating || movie.vote_average}
              </span>
            )}
            {movie.release_year && <span>{movie.release_year}</span>}
            {(movie.genres || []).slice(0, 3).map((g) => (
              <span
                key={g}
                className="rounded-full border border-white/12 bg-black/30 px-2.5 py-1"
              >
                {g}
              </span>
            ))}
          </div>

          <p className="hidden max-w-2xl text-sm leading-relaxed text-[#b4b9c4] sm:line-clamp-3 sm:block">
            {movie.overview || "Open movie details to read synopsis and cast."}
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => openTrailer(movie)}
              className="btn-cinema-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold"
            >
              <Play className="h-3.5 w-3.5 fill-white text-white" />
              Watch Trailer
            </button>
            <button
              type="button"
              onClick={openDetails}
              className="btn-cinema-secondary inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold"
            >
              Details
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            {canShuffle && (
              <button
                type="button"
                onClick={onShuffle}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-white transition hover:border-white/40 hover:bg-white/10"
              >
                <Shuffle className="h-3.5 w-3.5 text-[#93c5fd]" />
                Pick another
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ================================================================== */

export default function WatchlistPage() {
  const { watchlist, toggleWatchlist } = useMovieContext();
  const navigate = useNavigate();
  const [sortBy, setSortBy] = useState("added");
  const [genre, setGenre] = useState("");
  const [query, setQuery] = useState("");
  const [view, setView] = useState("posters");
  const [pickTitle, setPickTitle] = useState(null);

  useWatchlistStyles();

  const genres = useMemo(() => {
    const set = new Set();
    watchlist.forEach((m) => (m.genres || []).forEach((g) => set.add(g)));
    return [...set].sort();
  }, [watchlist]);

  const genreCounts = useMemo(() => {
    const map = new Map();
    watchlist.forEach((m) =>
      (m.genres || []).forEach((g) => map.set(g, (map.get(g) || 0) + 1)),
    );
    return map;
  }, [watchlist]);

  /* top genres, with a stable colour each */
  const mix = useMemo(
    () =>
      [...genreCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([g, count], i) => ({
          g,
          count,
          color: PALETTE[i % PALETTE.length],
        })),
    [genreCounts],
  );
  const mixTotal = mix.reduce((s, x) => s + x.count, 0) || 1;

  /* how the ratings are spread: 5 and below, 6, 7, 8, 9+ */
  const spread = useMemo(() => {
    const b = [0, 0, 0, 0, 0];
    watchlist.forEach((m) => {
      const r = rate(m);
      if (r > 0) b[Math.min(Math.max(Math.floor(r), 5), 9) - 5] += 1;
    });
    return b;
  }, [watchlist]);
  const spreadMax = Math.max(...spread, 1);

  const avg = useMemo(() => {
    if (!watchlist.length) return 0;
    return watchlist.reduce((s, m) => s + rate(m), 0) / watchlist.length;
  }, [watchlist]);

  const topRated = useMemo(
    () =>
      watchlist.length
        ? [...watchlist].sort((a, b) => rate(b) - rate(a))[0]
        : null,
    [watchlist],
  );
  const pick = watchlist.find((m) => m.title === pickTitle) || topRated || null;

  const shuffle = () => {
    if (watchlist.length < 2) return;
    let next;
    do {
      next = watchlist[Math.floor(Math.random() * watchlist.length)];
    } while (next.title === pick?.title);
    setPickTitle(next.title);
  };

  const visible = useMemo(() => {
    let list = [...watchlist];
    if (genre) list = list.filter((m) => (m.genres || []).includes(genre));
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((m) => m.title.toLowerCase().includes(q));
    }
    if (sortBy === "rating") list.sort((a, b) => rate(b) - rate(a));
    if (sortBy === "year")
      list.sort(
        (a, b) => (Number(b.release_year) || 0) - (Number(a.release_year) || 0),
      );
    if (sortBy === "title") list.sort((a, b) => a.title.localeCompare(b.title));
    return list;
  }, [watchlist, genre, query, sortBy]);

  const filtersActive =
    Boolean(genre) || query.trim() !== "" || sortBy !== "added";
  const resetFilters = () => {
    setGenre("");
    setQuery("");
    setSortBy("added");
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-7 px-5 pt-20 pb-28 sm:px-10 md:pt-8 lg:px-12">
      {/* Header */}
      <div className="wl-rise flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-sm font-medium text-[#93c5fd]">
            <Bookmark className="h-4 w-4" />
            <span>Personal collection</span>
          </div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-[#f4f5f7] sm:text-5xl lg:text-6xl">
            Watchlist{" "}
            <span className="text-[#8e94a4]">({watchlist.length})</span>
          </h1>
          {watchlist.length > 0 && (
            <p className="text-sm text-[#b4b9c4]">
              Average rating{" "}
              <span className="font-semibold text-[#f4f5f7]">
                {avg.toFixed(1)}
              </span>{" "}
              across {genres.length} genre{genres.length === 1 ? "" : "s"}
            </p>
          )}
        </div>

        {watchlist.length > 0 && (
          <div
            role="group"
            aria-label="View"
            className="flex items-center gap-1 rounded-full border border-white/10 bg-[#0d0e12] p-1"
          >
            {[
              { v: "posters", icon: LayoutGrid, label: "Posters" },
              { v: "list", icon: List, label: "Tickets" },
            ].map(({ v, icon: Icon, label }) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                aria-pressed={view === v}
                className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  view === v
                    ? "bg-white text-black"
                    : "text-[#8e94a4] hover:text-[#f4f5f7]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {watchlist.length === 0 ? (
        <div className="wl-rise relative overflow-hidden rounded-3xl border border-white/[0.09] bg-[#0b0d13] px-6 py-16 text-center sm:py-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-72 max-w-xl rounded-full bg-[#2563eb]/15 blur-[90px]"
          />

          {/* three blank posters waiting to be filled */}
          <div className="relative mx-auto mb-10 flex h-40 w-64 items-end justify-center">
            <div className="wl-ghost-a absolute left-2 bottom-0 flex h-36 w-24 items-center justify-center rounded-xl border border-dashed border-white/20 bg-white/[0.03]">
              <Bookmark className="h-5 w-5 text-white/20" />
            </div>
            <div className="wl-ghost-b absolute bottom-3 z-10 flex h-40 w-28 items-center justify-center rounded-xl border border-dashed border-[#93c5fd]/50 bg-[#2563eb]/10 shadow-[0_20px_50px_-20px_rgba(37,99,235,0.7)]">
              <Bookmark className="h-7 w-7 text-[#93c5fd]" />
            </div>
            <div className="wl-ghost-c absolute right-2 bottom-0 flex h-36 w-24 items-center justify-center rounded-xl border border-dashed border-white/20 bg-white/[0.03]">
              <Bookmark className="h-5 w-5 text-white/20" />
            </div>
          </div>

          <div className="relative space-y-1.5">
            <p className="font-display text-xl font-bold text-[#f4f5f7] sm:text-2xl">
              Your Watchlist is empty
            </p>
            <p className="mx-auto max-w-sm text-xs leading-relaxed text-[#8e94a4] sm:text-sm">
              Save films from Discover, Recommendations, Blend, or Vibe AI to
              build your personal cinema lineup.
            </p>
          </div>

          <div className="relative mt-7 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate("/recommendations")}
              className="btn-cinema-primary rounded-full px-6 py-2.5 text-xs font-semibold"
            >
              Browse Recommendations
            </button>
            <button
              type="button"
              onClick={() => navigate("/vibe")}
              className="rounded-full border border-white/15 bg-white/[0.05] px-5 py-2.5 text-xs font-semibold text-white transition hover:border-white/40 hover:bg-white/10"
            >
              Try Vibe AI
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Tonight's pick */}
          {pick && (
            <Spotlight
              movie={pick}
              isTop={!pickTitle && pick === topRated}
              canShuffle={watchlist.length > 1}
              onShuffle={shuffle}
            />
          )}

          {/* Collection snapshot */}
          <section
            className="wl-rise grid gap-4 lg:grid-cols-[1.35fr_1fr]"
            style={{ "--d": "80ms" }}
          >
            <div className="space-y-5 rounded-3xl border border-white/[0.09] bg-[#0b0d13] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold text-white">
                  Your taste in this list
                </h2>
                <span className="text-xs text-[#8e94a4]">
                  Tap a genre to filter
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                {[
                  { label: "Saved", value: watchlist.length },
                  { label: "Avg rating", value: avg.toFixed(1) },
                  { label: "Genres", value: genres.length },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.06] to-transparent p-3.5 sm:p-4"
                  >
                    <p className="font-display text-2xl leading-none font-bold text-white sm:text-3xl">
                      {s.value}
                    </p>
                    <p className="mt-1.5 text-[11px] text-[#9ca3af]">
                      {s.label}
                    </p>
                  </div>
                ))}
              </div>

              {mix.length > 0 ? (
                <div className="space-y-3">
                  <div
                    className="flex h-3 w-full gap-[3px] overflow-hidden rounded-full"
                    role="group"
                    aria-label="Genre mix"
                  >
                    {mix.map((x, i) => (
                      <button
                        key={x.g}
                        type="button"
                        title={`${x.g}: ${x.count}`}
                        aria-label={`Filter by ${x.g}`}
                        onClick={() => setGenre(genre === x.g ? "" : x.g)}
                        className="wl-row h-full rounded-full transition-opacity duration-200"
                        style={{
                          width: `${(x.count / mixTotal) * 100}%`,
                          backgroundColor: x.color,
                          opacity: genre && genre !== x.g ? 0.25 : 0.92,
                          "--d": `${i * 60}ms`,
                        }}
                      />
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                    {mix.map((x) => (
                      <button
                        key={x.g}
                        type="button"
                        onClick={() => setGenre(genre === x.g ? "" : x.g)}
                        className={`inline-flex items-center gap-1.5 text-xs transition ${
                          genre && genre !== x.g
                            ? "text-[#6b7280]"
                            : "text-[#d4d8e1] hover:text-white"
                        }`}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: x.color }}
                        />
                        {x.g}
                        <span className="text-[#8e94a4]">{x.count}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#8e94a4]">
                  Genres show up here once your saved films have them.
                </p>
              )}
            </div>

            {/* rating spread */}
            <div className="rounded-3xl border border-white/[0.09] bg-[#0b0d13] p-5 sm:p-6">
              <h2 className="font-display text-lg font-bold text-white">
                Rating spread
              </h2>
              <p className="mt-1 text-xs text-[#8e94a4]">
                How your saved films are rated.
              </p>
              <div className="mt-5 flex h-32 items-end gap-3">
                {spread.map((c, i) => (
                  <div
                    key={i}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                  >
                    <span className="text-[11px] font-semibold text-[#d4d8e1]">
                      {c}
                    </span>
                    <div
                      className="wl-col w-full rounded-t-lg bg-gradient-to-t from-[#2563eb] to-[#93c5fd]"
                      style={{
                        height: `${Math.max((c / spreadMax) * 100, c ? 8 : 3)}%`,
                        opacity: c ? 1 : 0.25,
                        "--d": `${i * 70}ms`,
                      }}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-2 flex gap-3 text-center text-[11px] text-[#8e94a4]">
                {["≤5", "6", "7", "8", "9+"].map((l) => (
                  <span key={l} className="flex-1">
                    {l}
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* Toolbar */}
          <div className="relative z-20 space-y-3 rounded-2xl border border-white/[0.08] bg-[#14151a] p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-[210px] flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8e94a4]" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter saved titles..."
                  className="w-full rounded-xl border border-white/12 bg-[#0d0e12] py-2.5 pr-4 pl-10 text-xs text-[#f4f5f7] placeholder-[#8e94a4] outline-none transition focus:border-[#3b82f6]"
                />
              </div>
              <SelectDropdown
                label="Sort"
                value={sortBy}
                options={SORTS}
                onChange={setSortBy}
                align="right"
              />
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
                      {g ? genreCounts.get(g) : watchlist.length}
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
              Showing {visible.length} of {watchlist.length} saved titles
            </p>
          </div>

          {visible.length === 0 ? (
            <div className="animate-fade-up rounded-2xl border border-dashed border-white/15 py-14 text-center text-sm text-[#8e94a4]">
              No saved titles match those filters.
            </div>
          ) : view === "list" ? (
            <div
              key={`l-${sortBy}-${genre}`}
              className="grid gap-4 lg:grid-cols-2"
            >
              {visible.map((movie, idx) => (
                <WatchlistRowCard key={movie.title} movie={movie} index={idx} />
              ))}
            </div>
          ) : (
            <div
              key={`p-${sortBy}-${genre}`}
              className="grid grid-cols-2 gap-5 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4 xl:grid-cols-5"
            >
              {visible.map((movie, idx) => (
                <MovieCard
                  key={movie.title}
                  movie={movie}
                  index={idx}
                  showTrailerAction
                  onRemove={() => toggleWatchlist(movie)}
                  removeLabel={`Remove ${movie.title} from watchlist`}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
