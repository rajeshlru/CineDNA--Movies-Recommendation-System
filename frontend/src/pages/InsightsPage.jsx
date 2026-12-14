import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Database,
  Cpu,
  Star,
  Layers,
  BarChart3,
  ArrowRight,
  Bookmark,
  Eye,
  Search,
  FileCode2,
  Filter,
} from "lucide-react";
import { fetchInsights } from "../api/movieApi";
import { useMovieContext } from "../context/MovieContext";

const GENRE_PALETTE = [
  "#38bdf8",
  "#e879f9",
  "#f87171",
  "#fbbf24",
  "#34d399",
  "#a78bfa",
  "#fb7185",
  "#2dd4bf",
];

const RANK_MODES = [
  {
    id: "cosine",
    n: "01",
    name: "Pure Cosine",
    body: "Computes cosine similarity across TF-IDF vectors built from cleaned overview, genres, and tagline text—ranking by story and mood closeness.",
    formula: "sim(q, d) = (q · d) / (‖q‖ · ‖d‖)",
    parts: [{ k: "Cosine Similarity", w: 100, color: "#38bdf8" }],
  },
  {
    id: "rating",
    n: "02",
    name: "Rating Boost",
    body: "Blends TF-IDF cosine similarity with normalized vote_average so high-rated titles rise without losing topical relevance.",
    formula: "score = 0.75·sim + 0.25·norm(vote_average)",
    parts: [
      { k: "Cosine Similarity", w: 75, color: "#38bdf8" },
      { k: "Vote Rating", w: 25, color: "#fbbf24" },
    ],
  },
  {
    id: "pop",
    n: "03",
    name: "Popularity Boost",
    body: "Combines semantic similarity with popularity so widely watched crowd favourites surface smoothly among relevant matches.",
    formula: "score = 0.80·sim + 0.20·norm(popularity)",
    parts: [
      { k: "Cosine Similarity", w: 80, color: "#38bdf8" },
      { k: "Popularity", w: 20, color: "#e879f9" },
    ],
  },
];

const PIPELINE_STEPS = [
  {
    step: "01",
    title: "Raw Metadata Load",
    detail:
      "movies_metadata.csv → deduplicate & keep title, overview, genres, tagline, vote_average, popularity",
  },
  {
    step: "02",
    title: "Cleaning & Tags",
    detail:
      "ast.literal_eval genres, drop missing titles, fill empty text, build combined tags string",
  },
  {
    step: "03",
    title: "Text Normalization",
    detail:
      "Lowercase, strip non-letters ([^a-zA-Z\\s]), remove stopwords, WordNetLemmatizer",
  },
  {
    step: "04",
    title: "TF-IDF & Pickle Store",
    detail:
      "TfidfVectorizer(max_features=50000, ngram_range=(1,2)) → df.pkl, tfidf_matrix.pkl, indices.pkl, tfidf.pkl",
  },
];

const ARTIFACTS = [
  { file: "df.pkl", role: "Cleaned movie rows, tags & ratings" },
  { file: "tfidf_matrix.pkl", role: "Sparse (N × 50k) unigram/bigram matrix" },
  { file: "indices.pkl", role: "Title-to-row index lookup series" },
  { file: "tfidf.pkl", role: "Fitted TfidfVectorizer transformer" },
];

const INS_FX_ID = "insights-page-fx-clean-v7";
const INS_FX_CSS = `
@keyframes ins-rise {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: none; }
}
@keyframes ins-grow {
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
}
@keyframes ins-col-rise {
  from { transform: scaleY(0.2); }
  to { transform: scaleY(1); }
}

.ins-rise {
  animation: ins-rise 420ms ease-out both;
}
.ins-bar {
  transform-origin: left center;
  animation: ins-grow 650ms ease-out var(--d, 0ms) backwards;
}
.ins-col-anim {
  transform-origin: bottom center;
  animation: ins-col-rise 550ms ease-out var(--d, 0ms) backwards;
}

.ins-box {
  border-radius: 18px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: #0d1016;
}

.ins-genre-card {
  transition: background-color 420ms cubic-bezier(0.25, 1, 0.5, 1),
              opacity 420ms cubic-bezier(0.25, 1, 0.5, 1);
}
.ins-genre-bar {
  transition: opacity 420ms cubic-bezier(0.25, 1, 0.5, 1);
}
.ins-col-fill {
  transition: opacity 420ms cubic-bezier(0.25, 1, 0.5, 1);
}

@media (prefers-reduced-motion: reduce) {
  .ins-rise, .ins-bar, .ins-col-anim {
    animation: none !important;
  }
  .ins-genre-card, .ins-genre-bar, .ins-col-fill {
    transition: none !important;
  }
}
`;

function useInsightsStyles() {
  useEffect(() => {
    if (document.getElementById(INS_FX_ID)) return;
    const el = document.createElement("style");
    el.id = INS_FX_ID;
    el.textContent = INS_FX_CSS;
    document.head.appendChild(el);
  }, []);
}

function useCountUp(target, duration = 750) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const end = Number(target) || 0;
    let raf;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      raf = requestAnimationFrame(() => setValue(end));
      return () => cancelAnimationFrame(raf);
    }
    let start;
    const step = (ts) => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / duration, 1);
      setValue(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

function CountValue({ value, decimals = 0, suffix = "" }) {
  const v = useCountUp(value);
  const shown =
    decimals > 0 ? v.toFixed(decimals) : Math.round(v).toLocaleString();
  return (
    <>
      {shown}
      {suffix && (
        <span className="ml-1 text-sm font-normal text-white/50">{suffix}</span>
      )}
    </>
  );
}

function StatCard({ icon: Icon, sublabel, label, delay = 0, children }) {
  return (
    <div
      className="ins-box flex flex-col justify-between p-5"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-[#12161f] text-slate-300">
          <Icon className="h-4 w-4" />
        </span>
        {sublabel && (
          <span className="truncate rounded-md border border-white/[0.07] bg-[#10141c] px-2.5 py-0.5 font-mono text-[10px] text-[#9ca3af]">
            {sublabel}
          </span>
        )}
      </div>

      <div className="mt-4">
        <p className="font-display text-2xl leading-tight font-bold tracking-tight text-white tabular-nums sm:text-3xl">
          {children}
        </p>
        <p className="mt-1 text-xs font-medium text-[#9ca3af]">{label}</p>
      </div>
    </div>
  );
}

/* Side-by-side Column Graph responding to genre hover/tap */
function GenreColumnGraph({ items, colors, total, active, bind, onClear }) {
  const maxCount = Math.max(...items.map((i) => i.count), 1);
  const activeItem = items.find((i) => i.genre === active);
  const activeColor = activeItem ? colors.get(activeItem.genre) : "#38bdf8";

  return (
    <div
      className="flex h-full flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#090c11] p-4 sm:p-5"
      onClick={onClear}
    >
      <div className="flex min-h-[68px] items-start justify-between gap-3 border-b border-white/[0.08] pb-3.5">
        <div className="min-w-0">
          <p className="font-mono text-[10px] font-semibold tracking-[0.14em] text-[#9ca3af] uppercase">
            Catalog Distribution Graph
          </p>
          {activeItem ? (
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: activeColor }}
              />
              <h3 className="truncate font-display text-xl font-bold text-white">
                {activeItem.genre}
              </h3>
              <span className="rounded-md border border-white/10 bg-white/[0.05] px-2 py-0.5 font-mono text-xs font-semibold text-slate-200 tabular-nums">
                {activeItem.count.toLocaleString()} titles
              </span>
            </div>
          ) : (
            <div className="mt-1.5">
              <h3 className="font-display text-lg font-bold text-white">
                Hover a genre to inspect on graph
              </h3>
              <p className="text-xs text-[#8e94a4]">
                Top {items.length} genres across{" "}
                {Number(total || 0).toLocaleString()} indexed titles
              </p>
            </div>
          )}
        </div>

        {activeItem ? (
          <div className="shrink-0 text-right">
            <span className="block font-mono text-lg font-bold text-white tabular-nums">
              {((activeItem.count / (total || 1)) * 100).toFixed(1)}%
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClear();
              }}
              className="mt-0.5 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-[10px] font-semibold text-white transition hover:bg-white hover:text-black"
            >
              Reset
            </button>
          </div>
        ) : (
          <span className="shrink-0 rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 font-mono text-[10px] text-[#9ca3af]">
            Hover / Tap
          </span>
        )}
      </div>

      {/* Vertical columns */}
      <div className="relative mt-4 flex h-64 items-end justify-between gap-1.5 rounded-xl border border-white/[0.06] bg-[#07090e] px-3 pt-6 pb-2 sm:gap-2.5 sm:px-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-3 top-6 bottom-8 flex flex-col justify-between"
        >
          <span className="border-t border-dashed border-white/[0.06]" />
          <span className="border-t border-dashed border-white/[0.06]" />
          <span className="border-t border-dashed border-white/[0.06]" />
        </div>

        {items.map((item, idx) => {
          const isActive = active === item.genre;
          const color = colors.get(item.genre);
          const pctHeight = Math.max(
            12,
            Math.round((item.count / maxCount) * 100),
          );

          return (
            <button
              key={item.genre}
              type="button"
              title={`${item.genre}: ${item.count.toLocaleString()} titles`}
              aria-label={`${item.genre}: ${item.count.toLocaleString()} titles`}
              aria-pressed={isActive}
              onClick={(e) => {
                e.stopPropagation();
                bind(item.genre).onClick(e);
              }}
              onPointerEnter={bind(item.genre).onPointerEnter}
              onPointerLeave={bind(item.genre).onPointerLeave}
              onPointerDown={bind(item.genre).onPointerDown}
              onFocus={bind(item.genre).onFocus}
              onBlur={bind(item.genre).onBlur}
              className="ins-col-anim group relative z-[1] flex h-full flex-1 flex-col items-center justify-end gap-1.5 outline-none"
              style={{ "--d": `${idx * 40}ms` }}
            >
              <span
                className="font-mono text-[9px] font-semibold tabular-nums transition-colors duration-300"
                style={{
                  color: isActive ? "#ffffff" : "#9ca3af",
                }}
              >
                {item.count >= 1000
                  ? `${(item.count / 1000).toFixed(1)}k`
                  : item.count}
              </span>

              <div
                className="ins-col-fill w-full max-w-[30px] rounded-t-md"
                style={{
                  height: `${pctHeight}%`,
                  backgroundColor: color,
                  opacity: active ? (isActive ? 1 : 0.36) : 0.85,
                }}
              />

              <span
                className="w-full truncate text-center font-mono text-[10px] transition-colors duration-300"
                style={{
                  color: isActive ? "#ffffff" : "#9ca3af",
                  fontWeight: isActive ? 700 : 400,
                }}
              >
                {item.genre.slice(0, 3)}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between text-[11px] text-[#8e94a4]">
        <span>
          {activeItem
            ? `Rank #${items.findIndex((x) => x.genre === activeItem.genre) + 1} in current sort`
            : "Move cursor across genres to compare volumes"}
        </span>
        <span className="font-mono text-[#cbd5e1]">
          Peak: {maxCount.toLocaleString()}
        </span>
      </div>
    </div>
  );
}

function RatingMeter({ value }) {
  const v = Number(value) || 0;
  const pct = Math.min(100, Math.max(0, (v / 10) * 100));
  return (
    <div className="w-28 shrink-0 rounded-xl border border-white/[0.08] bg-[#07090e] p-3">
      <div className="flex items-baseline justify-between">
        <span className="font-display text-xl font-bold text-white tabular-nums">
          {v > 0 ? v.toFixed(1) : "—"}
        </span>
        <span className="font-mono text-[10px] text-[#9ca3af]">/ 10</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className="ins-bar h-full rounded-full bg-amber-400"
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-1.5 text-[10px] font-medium text-[#8e94a4]">
        Avg rating
      </p>
    </div>
  );
}

function recentLabel(s) {
  if (typeof s === "string") return s;
  return s?.query || s?.text || s?.q || s?.prompt || s?.title || "";
}

export default function InsightsPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const { watchlist, recentlyViewed, recentSearches } = useMovieContext();

  const [activeGenre, setActiveGenre] = useState(null);
  const [sortMode, setSortMode] = useState("count");
  const [rankId, setRankId] = useState("cosine");
  const pointerRef = useRef("mouse");
  const hoverTimerRef = useRef(null);

  useInsightsStyles();

  useEffect(() => {
    fetchInsights()
      .then(setData)
      .catch(() => setError("Could not load ML telemetry."));
  }, []);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    };
  }, []);

  const scheduleGenre = (genre, delay = 90) => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = setTimeout(() => {
      setActiveGenre(genre);
    }, delay);
  };

  const bind = (genre) => ({
    onPointerEnter: (e) => {
      if (e.pointerType === "mouse") scheduleGenre(genre, 90);
    },
    onPointerLeave: (e) => {
      if (e.pointerType === "mouse") scheduleGenre(null, 110);
    },
    onPointerDown: (e) => {
      pointerRef.current = e.pointerType;
    },
    onClick: () => {
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
      setActiveGenre((prev) =>
        pointerRef.current !== "mouse" && prev === genre ? null : genre,
      );
    },
    onFocus: (e) => {
      if (e.currentTarget.matches?.(":focus-visible")) setActiveGenre(genre);
    },
    onBlur: () => setActiveGenre(null),
  });

  const personalStats = useMemo(() => {
    const pool = [...watchlist, ...recentlyViewed];
    if (pool.length === 0) return null;

    const seen = new Set();
    const genreCounts = new Map();
    const ratings = [];

    for (const m of pool) {
      if (!m?.title || seen.has(m.title)) continue;
      seen.add(m.title);
      const r = parseFloat(m.imdb_rating || m.vote_average);
      if (r > 0) ratings.push(r);
      (m.genres || []).forEach((g) => {
        genreCounts.set(g, (genreCounts.get(g) || 0) + 1);
      });
    }

    const totalGenres =
      [...genreCounts.values()].reduce((s, c) => s + c, 0) || 1;
    const genreAffinity = [...genreCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([genre, count]) => ({
        genre,
        count,
        pct: Math.round((count / totalGenres) * 100),
      }));

    const avgPersonalRating = ratings.length
      ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(2)
      : null;

    return {
      uniqueCount: seen.size,
      avgPersonalRating,
      genreAffinity,
    };
  }, [watchlist, recentlyViewed]);

  if (error) {
    return (
      <div className="mx-auto max-w-[1440px] px-5 pt-24 sm:px-10 lg:px-12">
        <div
          role="alert"
          className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-5 py-4 text-sm text-rose-200"
        >
          <p className="font-semibold text-white">
            Couldn&apos;t load insights
          </p>
          <p className="mt-0.5 text-[#b4b9c4]">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-[1440px] space-y-6 px-5 pt-20 pb-20 sm:px-10 md:pt-8 lg:px-12">
        <div className="skeleton h-12 w-64 rounded-xl" />
        <div className="skeleton h-4 w-96 max-w-full rounded-lg" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton h-32 rounded-2xl" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="skeleton h-80 rounded-3xl" />
          <div className="skeleton h-80 rounded-3xl" />
        </div>
      </div>
    );
  }

  const topGenres = data.top_genres || [];
  const totalMovies = Number(data.total_movies) || 0;
  const maxGenre = Math.max(...topGenres.map((g) => g.count), 1);

  const colors = new Map(
    topGenres.map((g, i) => [g.genre, GENRE_PALETTE[i % GENRE_PALETTE.length]]),
  );
  const ranks = new Map(topGenres.map((g, i) => [g.genre, i + 1]));
  const genres =
    sortMode === "az"
      ? [...topGenres].sort((a, b) => a.genre.localeCompare(b.genre))
      : topGenres;

  const topAffinity = personalStats?.genreAffinity?.[0];
  const rank = RANK_MODES.find((m) => m.id === rankId) || RANK_MODES[0];
  const ngramLabel = data.ngram_range?.join(", ") ?? "1, 2";
  const maxFeatures = Number(data.tfidf_features) || 50000;

  const recentList = [
    ...new Set((recentSearches || []).map(recentLabel).filter(Boolean)),
  ].slice(0, 6);

  return (
    <div className="relative mx-auto max-w-[1440px] space-y-8 px-5 pt-20 pb-28 sm:px-10 md:pt-8 lg:px-12">
      {/* Header */}
      <div className="ins-rise flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-sm font-medium text-slate-300">
            <BarChart3 className="h-4 w-4 text-slate-400" />
            <span>Catalog &amp; taste</span>
          </div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Insights
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-[#b4b9c4] sm:text-base">
            How{" "}
            <code className="text-xs text-slate-200">movies_metadata.csv</code>{" "}
            is cleaned, lemmatized, and turned into TF-IDF cosine matches—plus
            what your own activity shows.
          </p>
        </div>

        <Link
          to="/how-it-works"
          className="group inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-[#10141c] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-white hover:text-black"
        >
          How it works
          <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
        </Link>
      </div>

      {/* 1. Key engine metrics row */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Database}
          sublabel="df.pkl"
          label="Indexed catalog movies"
          delay={0}
        >
          <CountValue value={data.total_movies} />
        </StatCard>

        <StatCard
          icon={Cpu}
          sublabel="tfidf_matrix.pkl"
          label="TF-IDF vocabulary features"
          delay={60}
        >
          <CountValue value={data.tfidf_features} />
        </StatCard>

        <StatCard
          icon={Layers}
          sublabel={`ngram (${ngramLabel})`}
          label="Unigrams + Lemmatized tags"
          delay={120}
        >
          <span className="block text-xl leading-tight sm:text-2xl">
            1–2 N-grams
            <span className="block text-xs font-medium text-white/50">
              WordNet + Stopwords
            </span>
          </span>
        </StatCard>

        <StatCard
          icon={Star}
          sublabel="vote_average"
          label="Mean catalog rating"
          delay={180}
        >
          <CountValue value={data.avg_rating} decimals={2} suffix="/ 10" />
        </StatCard>
      </section>

      {/* 2. Side-by-side: What's in the catalog + Live Genre Graph */}
      <section className="ins-rise ins-box p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
              What&apos;s in the catalog
            </h2>
            <p className="mt-1 text-xs text-[#8e94a4]">
              Hover any genre row on the left to highlight its column in the
              graph on the right.
            </p>
          </div>

          <div
            role="group"
            aria-label="Sort genres"
            className="flex items-center gap-1 rounded-full border border-white/10 bg-[#080a0f] p-1 text-xs"
          >
            {[
              { v: "count", l: "Most titles" },
              { v: "az", l: "A – Z" },
            ].map((o) => (
              <button
                key={o.v}
                type="button"
                onClick={() => setSortMode(o.v)}
                aria-pressed={sortMode === o.v}
                className={`rounded-full px-3.5 py-1.5 font-semibold transition ${
                  sortMode === o.v
                    ? "bg-white text-black"
                    : "text-[#8e94a4] hover:text-white"
                }`}
              >
                {o.l}
              </button>
            ))}
          </div>
        </div>

        {/* Side-by-side: Left Genre Rows | Right Live Column Graph */}
        <div className="mt-6 grid items-stretch gap-6 lg:grid-cols-12">
          <div className="grid gap-1.5 sm:grid-cols-2 lg:col-span-6">
            {genres.map((item, i) => {
              const share = ((item.count / (totalMovies || 1)) * 100).toFixed(
                1,
              );
              const isActive = activeGenre === item.genre;
              const color = colors.get(item.genre);
              return (
                <div
                  key={item.genre}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isActive}
                  {...bind(item.genre)}
                  className={`ins-genre-card cursor-pointer rounded-xl border border-white/[0.06] px-3 py-2 outline-none focus-visible:ring-1 focus-visible:ring-white/30 ${
                    isActive
                      ? "bg-white/[0.07]"
                      : activeGenre
                        ? "opacity-55"
                        : "hover:bg-white/[0.03]"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="flex min-w-0 items-center gap-2 font-semibold text-white">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: color }}
                      />
                      <span className="w-4 shrink-0 font-mono text-[10px] text-[#6b7280]">
                        {String(ranks.get(item.genre)).padStart(2, "0")}
                      </span>
                      <span className="truncate">{item.genre}</span>
                    </span>
                    <span className="shrink-0 text-[#9ca3af] tabular-nums">
                      {item.count.toLocaleString()}{" "}
                      <span className="font-semibold text-white">
                        ({share}%)
                      </span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                    <div
                      className="ins-bar ins-genre-bar h-full rounded-full"
                      style={{
                        width: `${(item.count / maxGenre) * 100}%`,
                        backgroundColor: color,
                        opacity: activeGenre ? (isActive ? 1 : 0.5) : 0.9,
                        "--d": `${120 + i * 35}ms`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-6">
            <GenreColumnGraph
              items={genres}
              colors={colors}
              total={totalMovies}
              active={activeGenre}
              bind={bind}
              onClear={() => setActiveGenre(null)}
            />
          </div>
        </div>
      </section>

      {/* 3. Your taste + Preprocessing pipeline side by side */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Your taste */}
        <section className="ins-rise ins-box flex flex-col justify-between gap-5 p-5 sm:p-7 lg:col-span-5">
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
                Your taste
              </h2>
              <p className="mt-1 text-xs text-[#8e94a4]">
                Built from your Watchlist, viewing history and searches.
              </p>
            </div>

            <div className="flex items-center gap-4 rounded-2xl border border-white/[0.07] bg-[#080a0f] p-4">
              <RatingMeter value={personalStats?.avgPersonalRating} />
              <div className="min-w-0 flex-1">
                {topAffinity ? (
                  <p className="text-sm leading-snug text-[#d4d8e1]">
                    You lean towards{" "}
                    <strong className="font-display text-base text-white">
                      {topAffinity.genre}
                    </strong>
                    , around {topAffinity.pct}% of your explored genres.
                  </p>
                ) : (
                  <p className="text-sm leading-snug text-[#9ca3af]">
                    Your taste profile fills up as you explore and save films.
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {[
                { icon: Bookmark, value: watchlist.length, label: "Watchlist" },
                { icon: Eye, value: recentlyViewed.length, label: "Viewed" },
                {
                  icon: Search,
                  value: recentSearches?.length || 0,
                  label: "Searches",
                },
              ].map(({ icon: Icon, value, label }) => (
                <div
                  key={label}
                  className="rounded-2xl border border-white/[0.08] bg-[#090c12] p-3.5"
                >
                  <Icon className="h-4 w-4 text-slate-300" />
                  <p className="mt-3 font-display text-2xl leading-none font-bold text-white tabular-nums">
                    {value}
                  </p>
                  <p className="mt-1 text-[11px] text-[#9ca3af]">{label}</p>
                </div>
              ))}
            </div>

            {personalStats && personalStats.genreAffinity.length > 0 ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">
                    Genre affinity
                  </span>
                  <span className="text-[#9ca3af]">
                    {personalStats.uniqueCount} titles
                  </span>
                </div>
                {personalStats.genreAffinity.map((item, i) => {
                  const color =
                    colors.get(item.genre) ||
                    GENRE_PALETTE[i % GENRE_PALETTE.length];
                  return (
                    <div key={item.genre} className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-[#d4d8e1]">{item.genre}</span>
                        <span className="font-semibold text-white tabular-nums">
                          {item.pct}%
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="ins-bar h-full rounded-full"
                          style={{
                            width: `${item.pct}%`,
                            backgroundColor: color,
                            "--d": `${140 + i * 50}ms`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-white/[0.12] bg-[#080a0f] p-5 text-center">
                <p className="text-sm font-semibold text-white">
                  No personal viewing data yet
                </p>
                <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-[#9ca3af]">
                  Save movies to your Watchlist or open titles to compute your
                  genre breakdown.
                </p>
                <Link
                  to="/vibe"
                  className="mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-black transition hover:bg-neutral-200"
                >
                  Start with Vibe AI
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </div>

          {recentList.length > 0 && (
            <div className="space-y-2.5 border-t border-white/[0.07] pt-4">
              <p className="text-xs font-semibold text-[#8e94a4]">
                Recent vibe searches
              </p>
              <div className="flex flex-wrap gap-1.5">
                {recentList.map((q) => (
                  <Link
                    key={q}
                    to={`/vibe?q=${encodeURIComponent(q)}`}
                    title={q}
                    className="max-w-full truncate rounded-full border border-white/10 bg-[#0d1017] px-3 py-1 text-xs text-[#e4e6eb] transition hover:bg-white/[0.06]"
                  >
                    {q}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Preprocessing pipeline & artifacts */}
        <section className="ins-rise ins-box flex flex-col justify-between gap-5 p-5 sm:p-7 lg:col-span-7">
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
                  Preprocessing &amp; model artifacts
                </h2>
                <p className="mt-1 text-xs text-[#8e94a4]">
                  Exact steps from your training notebook before serving live
                  recommendations.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#080a0f] px-3 py-1 font-mono text-[11px] text-slate-300">
                <Filter className="h-3 w-3" />
                max_features={maxFeatures.toLocaleString()}
              </span>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              {PIPELINE_STEPS.map((item, idx) => (
                <div
                  key={item.step}
                  className="ins-box p-4"
                  style={{ animationDelay: `${idx * 50}ms` }}
                >
                  <span className="font-mono text-[11px] font-semibold text-[#9ca3af]">
                    STEP {item.step}
                  </span>
                  <h3 className="mt-1 font-display text-base font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#b4b9c4]">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-2.5 border-t border-white/[0.07] pt-4 sm:grid-cols-2">
            {ARTIFACTS.map((a) => (
              <div
                key={a.file}
                className="flex items-start gap-2.5 rounded-xl border border-white/[0.06] bg-[#080a0f] p-3"
              >
                <FileCode2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <p className="truncate font-mono text-xs font-semibold text-white">
                    {a.file}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#8e94a4]">{a.role}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* 4. How results are ranked */}
      <section className="ins-rise space-y-4">
        <div>
          <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
            How results are ranked
          </h2>
          <p className="mt-1 text-xs text-[#8e94a4]">
            Switch between similarity modes to inspect how scores are combined.
          </p>
        </div>

        <div className="ins-box p-5 sm:p-7">
          <div
            role="tablist"
            aria-label="Ranking style"
            className="flex w-full items-center gap-1 rounded-full border border-white/10 bg-[#080a0f] p-1 text-xs sm:w-fit"
          >
            {RANK_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={rankId === m.id}
                onClick={() => setRankId(m.id)}
                className={`flex-1 rounded-full px-3 py-2 text-center leading-tight font-semibold transition sm:flex-none sm:px-5 ${
                  rankId === m.id
                    ? "bg-white text-black"
                    : "text-[#8e94a4] hover:text-white"
                }`}
              >
                {m.name}
              </button>
            ))}
          </div>

          <div
            key={rank.id}
            className="ins-rise mt-6 grid gap-6 md:grid-cols-[1fr_1.15fr] md:gap-10"
          >
            <div className="relative">
              <span
                aria-hidden="true"
                className="font-display text-6xl leading-none font-bold text-white/[0.06] sm:text-7xl"
              >
                {rank.n}
              </span>
              <h3 className="-mt-4 font-display text-2xl font-bold text-white">
                {rank.name}
              </h3>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-[#b4b9c4]">
                {rank.body}
              </p>
              <code className="mt-4 inline-block rounded-lg border border-white/10 bg-[#080a0f] px-3 py-1.5 font-mono text-xs font-semibold break-words text-slate-200">
                {rank.formula}
              </code>
            </div>

            <div className="rounded-2xl border border-white/[0.07] bg-[#080a0f] p-4 sm:p-5">
              <p className="text-xs font-semibold text-[#8e94a4]">
                Score recipe
              </p>
              <div className="mt-3 flex h-4 w-full gap-1 overflow-hidden rounded-full">
                {rank.parts.map((p) => (
                  <div
                    key={p.k}
                    className="ins-bar h-full rounded-full"
                    style={{ width: `${p.w}%`, backgroundColor: p.color }}
                  />
                ))}
              </div>
              <div className="mt-4 space-y-2.5">
                {rank.parts.map((p) => (
                  <div
                    key={p.k}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="flex items-center gap-2 text-[#d4d8e1]">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: p.color }}
                      />
                      {p.k}
                    </span>
                    <span className="font-display text-base font-bold text-white tabular-nums">
                      {p.w}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-white/[0.07] pt-5 text-[11px] font-medium text-[#b4b9c4]">
            {[
              "Query / Title",
              "Clean & lemmatize",
              `TF-IDF (${maxFeatures.toLocaleString()} max feats)`,
              "Cosine similarity",
              "Top-N films",
            ].map((step, i, arr) => (
              <span key={step} className="inline-flex items-center gap-2">
                <span className="rounded-full border border-white/10 bg-[#080a0f] px-3 py-1">
                  {step}
                </span>
                {i < arr.length - 1 && (
                  <ArrowRight className="h-3 w-3 text-[#6b7280]" />
                )}
              </span>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
