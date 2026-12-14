import { useState, useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  SlidersHorizontal,
  Wand2,
  Layers,
  Play,
  Bookmark,
  BookmarkCheck,
  ArrowRight,
  ArrowLeft,
  Check,
  Trash2,
  X,
  Loader2,
  Pause,
  Sparkles,
  Terminal,
} from "lucide-react";
import {
  searchMovies,
  getRecommendations,
  getBlendRecommendations,
  getVibeRecommendations,
  fetchInsights,
  fetchMovieDetails,
} from "../api/movieApi";
import { useMovieContext } from "../context/MovieContext";

/* ================================================================== */
/* WIRING: connected directly to your real movieApi.js functions.     */
/* ================================================================== */

const CALLS = {
  search: (q) => searchMovies(q, 8),
  recommend: (title, ranking_mode) =>
    getRecommendations({ title, ranking_mode, top_n: 6 }),
  blend: (titles) => getBlendRecommendations({ titles, top_n: 6 }),
  vibe: (prompt) => getVibeRecommendations({ prompt, top_n: 6 }),
};

function useCine() {
  const c = useMovieContext() || {};
  const watchlist = c.watchlist ?? c.watchlistItems ?? [];
  const recent = c.recentlyViewed ?? c.recent_viewed ?? [];
  const titleOf = (x) =>
    typeof x === "string" ? x : (x?.title ?? x?.movie?.title ?? "");
  const isSaved = (t) =>
    typeof c.isSaved === "function"
      ? c.isSaved(t)
      : watchlist.some((w) => titleOf(w).toLowerCase() === t.toLowerCase());

  return {
    watchlist: watchlist.map(titleOf).filter(Boolean),
    recent: recent.map(titleOf).filter(Boolean),
    isSaved,
    toggleWatchlist: c.toggleWatchlist ?? c.toggleWatchlistItem,
    clearRecent:
      c.clearRecentlyViewed ?? c.clearViewingHistory ?? c.clearHistory,
    openTrailer: c.openTrailer ?? c.watchTrailer ?? c.setActiveTrailer,
    pushToast: c.pushToast,
  };
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const MODES = [
  {
    id: "pure_similarity",
    label: "Closest story",
    hint: "Ranks only by how alike the stories are.",
  },
  {
    id: "weighted_rating",
    label: "Rating boost",
    hint: "Mostly story match, with a nudge for well-rated films.",
  },
  {
    id: "popularity_boost",
    label: "Popularity boost",
    hint: "Mostly story match, with a nudge for crowd favourites.",
  },
];

const VIBE_PRESETS = [
  "A cozy rainy night with a heartwarming story",
  "A clever mind-bending heist with a twist",
  "An epic space survival adventure",
];

function toList(res) {
  if (Array.isArray(res)) return res;
  return (
    res?.recommendations ??
    res?.results ??
    res?.movies ??
    res?.suggestions ??
    []
  );
}

function movieOf(i) {
  if (typeof i === "string") return { title: i };
  const rawScore = i.similarity_score ?? i.score ?? null;
  return {
    ...i,
    title: i.title ?? "",
    year: i.release_year ?? i.year ?? null,
    rating: i.imdb_rating ?? i.vote_average ?? null,
    score: rawScore == null ? null : rawScore <= 1 ? rawScore * 100 : rawScore,
    poster: i.poster_url ?? null,
  };
}

function useDebounced(value, ms = 250) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function useRequest(fn, deps, enabled = true) {
  const [state, setState] = useState({
    data: null,
    loading: false,
    error: null,
  });
  useEffect(() => {
    if (!enabled) {
      setState({ data: null, loading: false, error: null });
      return;
    }
    let off = false;
    setState((s) => ({ ...s, loading: true, error: null }));
    Promise.resolve()
      .then(fn)
      .then((data) => !off && setState({ data, loading: false, error: null }))
      .catch(
        (error) =>
          !off &&
          setState({
            data: null,
            loading: false,
            error: error || new Error("failed"),
          }),
      );
    return () => {
      off = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}

function scrollIntoViewSmooth(el, block = "nearest") {
  if (!el) return;
  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({
    behavior: prefersReduced ? "auto" : "smooth",
    block,
  });
}

function useScrollToFetched(ref, readyKey) {
  const prevKeyRef = useRef("");
  useEffect(() => {
    if (!readyKey || prevKeyRef.current === readyKey) return;
    prevKeyRef.current = readyKey;
    const frame = requestAnimationFrame(() => {
      scrollIntoViewSmooth(ref.current, "nearest");
    });
    return () => cancelAnimationFrame(frame);
  }, [ref, readyKey]);
}

/* ------------------------------------------------------------------ */
/* Shared UI                                                           */
/* ------------------------------------------------------------------ */

function DemoShell({ label, children }) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/[0.1] bg-gradient-to-b from-[#0f121b] to-[#0a0c12] p-5 shadow-2xl sm:p-7">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[#93c5fd]/60 to-transparent"
      />
      <p className="mb-4 flex items-start gap-2 text-sm text-[#9ca3af]">
        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#93c5fd]" />
        {label}
      </p>
      {children}
    </div>
  );
}

function Notice({ children }) {
  return (
    <p className="rounded-2xl border border-rose-500/20 bg-[#14151a] px-4 py-3.5 text-sm leading-relaxed text-[#cbd5e1]">
      {children}
    </p>
  );
}

function Busy() {
  return (
    <div className="flex items-center gap-2.5 px-1 py-4 text-sm text-[#9ca3af]">
      <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
      Loading from CineMatch...
    </div>
  );
}

const FAIL =
  "Couldn't load this from the CineMatch server. Make sure the backend is running, then try again.";

function Highlight({ text, q }) {
  const i = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1;
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <span className="text-white underline decoration-[#3b82f6] decoration-2 underline-offset-4">
        {text.slice(i, i + q.length)}
      </span>
      {text.slice(i + q.length)}
    </>
  );
}

function Poster({ src, title }) {
  return src ? (
    <img
      src={src}
      alt=""
      loading="lazy"
      className="h-[60px] w-11 shrink-0 rounded-lg border border-white/10 object-cover"
    />
  ) : (
    <div className="flex h-[60px] w-11 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#1b1d26] text-xs font-bold text-[#8e94a4]">
      {title.slice(0, 1)}
    </div>
  );
}

function SaveButton({ movie, cine }) {
  const on = cine.isSaved(movie.title);
  return (
    <button
      type="button"
      onClick={() => cine.toggleWatchlist?.(movie)}
      disabled={!cine.toggleWatchlist}
      aria-pressed={on}
      aria-label={
        on ? `Remove ${movie.title} from watchlist` : `Save ${movie.title}`
      }
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition ${
        on
          ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
          : "border-white/15 text-[#b4b9c4] hover:border-white/30 hover:text-white"
      } disabled:opacity-30`}
    >
      {on ? (
        <BookmarkCheck className="h-4 w-4" />
      ) : (
        <Bookmark className="h-4 w-4" />
      )}
    </button>
  );
}

function MovieRow({ movie, cine, right, style, className = "" }) {
  return (
    <div
      style={style}
      className={`flex items-center gap-3.5 rounded-2xl border border-white/[0.06] bg-[#14151a] px-3.5 py-1.5 ${className}`}
    >
      <Poster src={movie.poster} title={movie.title} />
      <div className="min-w-0 flex-1">
        <Link
          to={`/movie/${encodeURIComponent(movie.title)}`}
          state={{ movie }}
          className="block truncate text-sm font-semibold text-white hover:underline hover:decoration-[#3b82f6] hover:underline-offset-4 sm:text-[15px]"
        >
          {movie.title}
        </Link>
        <p className="truncate text-xs text-[#8e94a4]">
          {[movie.year, movie.rating ? `★ ${movie.rating}` : null]
            .filter(Boolean)
            .join("  ·  ")}
        </p>
      </div>
      {right}
      <SaveButton movie={movie} cine={cine} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Steps (each demo calls your real backend + smoothly focuses results) */
/* ------------------------------------------------------------------ */

function SearchDemo({ seed, setSeed, cine }) {
  const [q, setQ] = useState("");
  const query = useDebounced(q.trim(), 250);
  const resultsRef = useRef(null);

  const { data, loading, error } = useRequest(
    () => CALLS.search(query),
    [query],
    query.length > 0,
  );
  const results = useMemo(() => toList(data).map(movieOf).slice(0, 6), [data]);

  const scrollKey =
    !loading && query && results.length > 0
      ? `${query}:${results.map((r) => r.title).join(",")}`
      : "";
  useScrollToFetched(resultsRef, scrollKey);

  return (
    <DemoShell label="Try it: search any film in the catalog, then pick one. Your pick carries through the next steps.">
      <label className="relative block">
        <span className="sr-only">Search a movie</span>
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8e94a4]" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search a movie title..."
          className="w-full rounded-full border border-white/12 bg-[#14151a] py-3.5 pl-11 pr-5 text-sm text-white outline-none transition placeholder:text-[#6f7585] focus:border-[#3b82f6] focus:ring-2 focus:ring-[#3b82f6]/30 sm:text-base"
        />
      </label>

      <div ref={resultsRef} className="mt-4 min-h-[220px] space-y-2">
        {!query && (
          <p className="px-1 pt-3 text-sm text-[#8e94a4]">
            Suggestions appear as you type. Titles that start with your letters
            come first, then titles that contain them.
          </p>
        )}
        {loading && <Busy />}
        {error && <Notice>{FAIL}</Notice>}
        {!loading && !error && query && results.length === 0 && (
          <p className="px-1 pt-3 text-sm text-[#8e94a4]">
            No titles found for “{query}”.
          </p>
        )}
        {results.map((m) => {
          const picked = seed.title.toLowerCase() === m.title.toLowerCase();
          return (
            <div
              key={m.title}
              className="flex items-center gap-3.5 rounded-2xl border border-white/[0.06] bg-[#14151a] px-3.5 py-1.5"
            >
              <Poster src={m.poster} title={m.title} />
              <div className="min-w-0 flex-1 text-sm text-[#cbd5e1]">
                <span className="block truncate font-medium">
                  <Highlight text={m.title} q={query} />
                </span>
                {m.year && (
                  <span className="text-xs text-[#6f7585]">{m.year}</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setSeed(m);
                  cine.pushToast?.(`Picked ${m.title}`);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  picked
                    ? "border-[#3b82f6] bg-[#2563eb] text-white"
                    : "border-white/15 text-[#b4b9c4] hover:border-white/30 hover:text-white"
                }`}
              >
                {picked && <Check className="h-3.5 w-3.5" />}
                {picked ? "Picked" : "Pick"}
              </button>
            </div>
          );
        })}
      </div>
    </DemoShell>
  );
}

function RecommendDemo({ seed, cine }) {
  const [modeId, setModeId] = useState(MODES[0].id);
  const mode = MODES.find((m) => m.id === modeId);
  const listRef = useRef(null);
  const ROW = 72;

  const { data, loading, error } = useRequest(
    () => CALLS.recommend(seed.title, modeId),
    [seed.title, modeId],
  );
  const ranked = useMemo(() => toList(data).map(movieOf).slice(0, 6), [data]);

  const scrollKey =
    !loading && ranked.length > 0
      ? `${seed.title}:${modeId}:${ranked.map((r) => r.title).join(",")}`
      : "";
  useScrollToFetched(listRef, scrollKey);

  return (
    <DemoShell
      label={`Because you picked “${seed.title}”. Switch how the list is ranked.`}
    >
      <div role="tablist" className="mb-3 flex flex-wrap gap-2">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={m.id === modeId}
            onClick={() => setModeId(m.id)}
            className={`rounded-full border px-4 py-2 text-xs font-semibold transition sm:text-sm ${
              m.id === modeId
                ? "border-[#3b82f6] bg-[#2563eb] text-white"
                : "border-white/15 text-[#b4b9c4] hover:border-white/30 hover:text-white"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>
      <p className="mb-4 text-xs text-[#8e94a4] sm:text-sm">{mode.hint}</p>

      {loading && ranked.length === 0 && <Busy />}
      {error && <Notice>{FAIL}</Notice>}

      <div
        ref={listRef}
        className={`relative transition-opacity duration-300 ${loading ? "opacity-50" : "opacity-100"}`}
        style={{ height: ranked.length * ROW }}
      >
        {ranked.map((m, i) => (
          <MovieRow
            key={m.title}
            movie={m}
            cine={cine}
            className="absolute inset-x-0 h-[64px] transition-transform duration-500 ease-out"
            style={{ transform: `translateY(${i * ROW}px)` }}
            right={
              m.score != null && (
                <div className="hidden w-36 items-center gap-2.5 sm:flex">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-[#3b82f6] transition-all duration-500"
                      style={{
                        width: `${Math.min(100, Math.round(m.score))}%`,
                      }}
                    />
                  </div>
                  <span className="w-10 text-right text-xs font-semibold text-[#cbd5e1]">
                    {Math.round(m.score)}%
                  </span>
                </div>
              )
            }
          />
        ))}
      </div>
    </DemoShell>
  );
}

function VibeDemo({ cine }) {
  const [text, setText] = useState(VIBE_PRESETS[0]);
  const [submitted, setSubmitted] = useState(VIBE_PRESETS[0]);
  const [submitCount, setSubmitCount] = useState(0);
  const resultsRef = useRef(null);

  const { data, loading, error } = useRequest(
    () => CALLS.vibe(submitted),
    [submitted],
    submitted.length > 0,
  );
  const results = useMemo(() => toList(data).map(movieOf).slice(0, 6), [data]);
  const tokens = data?.processed_tokens ?? [];

  const run = (t) => {
    const v = (t ?? text).trim();
    if (!v) return;
    setSubmitted(v);
    setSubmitCount((c) => c + 1);
  };

  const scrollKey =
    !loading && results.length > 0 && submitCount > 0
      ? `${submitCount}:${submitted}:${results.map((r) => r.title).join(",")}`
      : "";
  useScrollToFetched(resultsRef, scrollKey);

  return (
    <DemoShell label="Try it: describe a mood, or tap an idea, then press Find films.">
      <div className="mb-3.5 flex flex-wrap gap-2">
        {VIBE_PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => {
              setText(p);
              run(p);
            }}
            className={`rounded-full border px-3.5 py-1.5 text-xs transition sm:text-sm ${
              text === p
                ? "border-[#3b82f6] bg-[#2563eb]/20 text-white"
                : "border-white/15 text-[#b4b9c4] hover:border-white/30 hover:text-white"
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={2}
        aria-label="Describe the mood you want"
        placeholder="Describe what you feel like watching"
        className="w-full resize-none rounded-2xl border border-white/12 bg-[#14151a] p-4 text-sm text-white outline-none transition placeholder:text-[#6f7585] focus:border-[#3b82f6] focus:ring-2 focus:ring-[#3b82f6]/30 sm:text-base"
      />
      <button
        type="button"
        onClick={() => run()}
        disabled={!text.trim() || loading}
        className="btn-cinema-primary mt-3.5 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold disabled:opacity-40 sm:text-sm"
      >
        <Wand2 className="h-4 w-4" />
        Find films
      </button>

      {loading && <Busy />}
      {error && (
        <div className="mt-3">
          <Notice>{FAIL}</Notice>
        </div>
      )}

      <div ref={resultsRef}>
        {tokens.length > 0 && (
          <>
            <p className="mb-2 mt-5 text-xs text-[#8e94a4]">
              What CineMatch listened for
            </p>
            <div className="flex flex-wrap gap-1.5">
              {tokens.map((k) => (
                <span
                  key={k}
                  className="rounded-md bg-[#2563eb]/20 px-2.5 py-1 text-xs font-medium text-[#bfdbfe]"
                >
                  {k}
                </span>
              ))}
            </div>
          </>
        )}

        {results.length > 0 && (
          <div className="mt-4 space-y-2">
            {results.map((m) => (
              <MovieRow
                key={m.title}
                movie={m}
                cine={cine}
                right={
                  m.score != null && (
                    <span className="text-xs font-semibold text-[#93c5fd]">
                      {Math.round(m.score)}%
                    </span>
                  )
                }
              />
            ))}
          </div>
        )}
      </div>
    </DemoShell>
  );
}

function BlendDemo({ seed, cine }) {
  const [titles, setTitles] = useState([seed.title]);
  const [q, setQ] = useState("");
  const query = useDebounced(q.trim(), 250);
  const [blendKey, setBlendKey] = useState("");
  const [blendCount, setBlendCount] = useState(0);
  const resultsRef = useRef(null);

  useEffect(() => {
    setTitles((t) =>
      t.includes(seed.title) ? t : [seed.title, ...t.slice(1)],
    );
  }, [seed.title]);

  const suggest = useRequest(
    () => CALLS.search(query),
    [query],
    query.length > 0,
  );
  const suggestions = useMemo(
    () =>
      toList(suggest.data)
        .map(movieOf)
        .filter((m) => !titles.includes(m.title))
        .slice(0, 4),
    [suggest.data, titles],
  );

  const blend = useRequest(
    () => CALLS.blend(blendKey.split("|")),
    [blendKey],
    blendKey.length > 0,
  );
  const results = useMemo(
    () => toList(blend.data).map(movieOf).slice(0, 6),
    [blend.data],
  );

  const add = (t) => {
    if (titles.length < 4 && !titles.includes(t)) setTitles([...titles, t]);
    setQ("");
  };

  const handleBlend = () => {
    setBlendKey(titles.join("|"));
    setBlendCount((c) => c + 1);
  };

  const scrollKey =
    !blend.loading && results.length > 0 && blendCount > 0
      ? `${blendCount}:${blendKey}:${results.map((r) => r.title).join(",")}`
      : "";
  useScrollToFetched(resultsRef, scrollKey);

  return (
    <DemoShell label="Try it: add up to four films, then blend them.">
      <div className="flex flex-wrap gap-2">
        {titles.map((t) => (
          <span
            key={t}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3b82f6] bg-[#2563eb] px-3.5 py-1.5 text-xs font-semibold text-white"
          >
            {t}
            {titles.length > 1 && (
              <button
                type="button"
                aria-label={`Remove ${t}`}
                onClick={() => setTitles(titles.filter((x) => x !== t))}
                className="rounded-full p-0.5 hover:bg-white/20"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </span>
        ))}
      </div>

      {titles.length < 4 && (
        <div className="relative mt-3.5">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Add another film"
            aria-label="Add another film"
            className="w-full rounded-full border border-white/12 bg-[#14151a] px-4 py-3 text-sm text-white outline-none transition placeholder:text-[#6f7585] focus:border-[#3b82f6] focus:ring-2 focus:ring-[#3b82f6]/30"
          />
          {suggestions.length > 0 && (
            <div className="mt-2 space-y-1">
              {suggestions.map((m) => (
                <button
                  key={m.title}
                  type="button"
                  onClick={() => add(m.title)}
                  className="block w-full rounded-xl bg-[#14151a] px-3.5 py-2 text-left text-sm text-[#b4b9c4] transition hover:bg-white/[0.07] hover:text-white"
                >
                  {m.title}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={handleBlend}
        disabled={titles.length < 2 || blend.loading}
        className="btn-cinema-primary mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold disabled:opacity-40 sm:text-sm"
      >
        <Layers className="h-4 w-4" />
        {titles.length < 2 ? "Add one more film" : "Blend these films"}
      </button>

      {blend.loading && <Busy />}
      {blend.error && (
        <div className="mt-3">
          <Notice>{FAIL}</Notice>
        </div>
      )}

      <div ref={resultsRef}>
        {results.length > 0 && (
          <>
            <div className="mt-5 flex items-center gap-3 text-xs text-[#8e94a4]">
              <span className="h-px flex-1 bg-white/10" />
              Right between {titles.join(", ")}
              <span className="h-px flex-1 bg-white/10" />
            </div>
            <div className="mt-3 space-y-2">
              {results.map((m) => (
                <MovieRow
                  key={m.title}
                  movie={m}
                  cine={cine}
                  right={
                    m.score != null && (
                      <span className="text-xs font-semibold text-[#93c5fd]">
                        {Math.round(m.score)}% match
                      </span>
                    )
                  }
                />
              ))}
            </div>
          </>
        )}
      </div>
    </DemoShell>
  );
}

function TrailerDemo({ seed, cine }) {
  const detailsRef = useRef(null);
  const { data, loading, error } = useRequest(
    () => fetchMovieDetails(seed.title),
    [seed.title],
  );
  const movie = { ...seed, ...(data || {}) };
  const meta = [
    movie.genres?.slice(0, 3).join(", "),
    movie.release_year,
    movie.runtime,
  ].filter(Boolean);
  const rating = movie.imdb_rating || movie.vote_average;

  const scrollKey = !loading && data ? `${seed.title}:details` : "";
  useScrollToFetched(detailsRef, scrollKey);

  return (
    <DemoShell
      label={`Details for “${seed.title}”, straight from the catalog.`}
    >
      <div ref={detailsRef}>
        {loading && <Busy />}
        {error && <Notice>{FAIL}</Notice>}
        {!loading && !error && (
          <div className="flex flex-col gap-5 sm:flex-row">
            {movie.poster_url ? (
              <img
                src={movie.poster_url}
                alt={`${movie.title} poster`}
                className="h-56 w-36 shrink-0 rounded-2xl border border-white/10 object-cover shadow-lg"
              />
            ) : (
              <div className="flex h-56 w-36 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-[#1b1d26] font-display text-3xl font-bold text-[#8e94a4]">
                {movie.title.slice(0, 1)}
              </div>
            )}
            <div className="min-w-0 space-y-3.5">
              <h3 className="font-display text-2xl font-bold text-white">
                {movie.title}
              </h3>
              <p className="text-xs text-[#8e94a4] sm:text-sm">
                {[...meta, rating ? `★ ${rating}` : null]
                  .filter(Boolean)
                  .join("  ·  ")}
              </p>
              {movie.overview && (
                <p className="line-clamp-4 text-sm leading-relaxed text-[#b4b9c4] sm:text-base">
                  {movie.overview}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {cine.openTrailer ? (
                  <button
                    type="button"
                    onClick={() => cine.openTrailer(movie)}
                    className="btn-cinema-primary inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold sm:text-sm"
                  >
                    <Play className="h-4 w-4 fill-white text-white" />
                    Play trailer
                  </button>
                ) : null}
                <Link
                  to={`/movie/${encodeURIComponent(movie.title)}`}
                  state={{ movie }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/10 sm:text-sm"
                >
                  Open full page
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </DemoShell>
  );
}

function WatchlistDemo({ seed, cine }) {
  return (
    <DemoShell label="Try it: save your pick. This is your real watchlist and history.">
      <MovieRow movie={movieOf(seed)} cine={cine} />

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/[0.08] bg-[#14151a]/70 p-4">
          <p className="text-xs font-semibold text-white sm:text-sm">
            Watchlist{" "}
            <span className="text-[#8e94a4]">({cine.watchlist.length})</span>
          </p>
          <p className="mt-1.5 min-h-[20px] text-xs leading-relaxed text-[#b4b9c4] sm:text-sm">
            {cine.watchlist.length
              ? cine.watchlist.slice(0, 8).join(", ")
              : "Nothing saved yet"}
          </p>
        </div>
        <div className="rounded-2xl border border-white/[0.08] bg-[#14151a]/70 p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-white sm:text-sm">
              Recently viewed{" "}
              <span className="text-[#8e94a4]">({cine.recent.length})</span>
            </p>
            {cine.clearRecent && (
              <button
                type="button"
                onClick={() => cine.clearRecent()}
                className="inline-flex items-center gap-1 text-xs text-[#8e94a4] transition hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>
          <p className="mt-1.5 min-h-[20px] text-xs leading-relaxed text-[#b4b9c4] sm:text-sm">
            {cine.recent.length
              ? cine.recent.slice(0, 8).join(", ")
              : "History is empty"}
          </p>
        </div>
      </div>
      <p className="mt-3 text-xs text-[#8e94a4]">
        Clearing history never touches your watchlist.
      </p>
    </DemoShell>
  );
}

/* ------------------------------------------------------------------ */
/* The journey                                                         */
/* ------------------------------------------------------------------ */

const STEPS = [
  {
    id: "search",
    nav: "Find a movie",
    icon: Search,
    title: "Start with a movie you already love",
    blurb:
      "Type a title and suggestions appear instantly. Titles that start with what you typed come first, then titles that contain it, with the more popular films higher up.",
    behind:
      "Search checks the title list as you type: prefix matches first, then substring matches, sorted by popularity and capped so the dropdown stays quick.",
    cta: { label: "Search movies", to: "/recommendations" },
    Demo: SearchDemo,
  },
  {
    id: "match",
    nav: "Get matches",
    icon: SlidersHorizontal,
    title: "See films with a similar story",
    blurb:
      "CineMatch compares what each film is about: its plot, genres and keywords. You choose whether to rank purely by story, or to favour better-rated or more popular films.",
    behind:
      "Plots, genres and keywords are turned into TF-IDF vectors and compared with cosine similarity. Rating boost is 75% similarity + 25% rating; popularity boost is 80% + 20%. You can also filter by minimum rating and genre.",
    cta: { label: "Try recommendations", to: "/recommendations" },
    Demo: RecommendDemo,
  },
  {
    id: "vibe",
    nav: "Describe a mood",
    icon: Wand2,
    title: "No title in mind? Describe the feeling",
    blurb:
      "Write something like “a cozy rainy night” and CineMatch picks out the words that matter, then looks for films whose stories use the same language.",
    behind:
      "Your text is cleaned, common words are removed and the rest are reduced to their base form, then passed through the same TF-IDF model as the catalog. The exact words it used are shown back to you.",
    cta: { label: "Try Vibe", to: "/vibe" },
    Demo: VibeDemo,
  },
  {
    id: "blend",
    nav: "Mix your favourites",
    icon: Layers,
    title: "Blend films into something new",
    blurb:
      "Pick up to four films and CineMatch finds movies that sit right in the middle of them, without suggesting the ones you picked.",
    behind:
      "The selected films' vectors are averaged into one centroid and scored against the whole catalog, excluding the seed films.",
    cta: { label: "Open the blender", to: "/blend" },
    Demo: BlendDemo,
  },
  {
    id: "watch",
    nav: "Watch and explore",
    icon: Play,
    title: "Watch the trailer, then dig deeper",
    blurb:
      "Each film opens with its poster, cast, rating and a trailer you can watch right there. You can dim the room, change the volume or go fullscreen.",
    behind:
      "Details come from OMDb; artwork and preview clips from iTunes; trailers are found on YouTube. Results are cached so repeat visits load faster.",
    cta: { label: "Watch a trailer", to: "/movie/Inception" },
    Demo: TrailerDemo,
  },
  {
    id: "save",
    nav: "Save for later",
    icon: Bookmark,
    title: "Keep what you find",
    blurb:
      "Save films to your watchlist and CineMatch remembers what you searched and viewed. Everything stays on your device.",
    behind:
      "Watchlist, recent searches and viewing history are stored separately in your browser, so clearing one never affects another.",
    cta: { label: "Open watchlist", to: "/watchlist" },
    Demo: WatchlistDemo,
  },
];

const FAQ = [
  {
    q: "How does CineMatch know two films are similar?",
    a: "It reads each film's plot, genres and keywords and measures how much their language overlaps. Films that talk about similar things end up close together.",
  },
  {
    q: "Where is my watchlist stored?",
    a: "On your own device, in your browser. It is not tied to an account, and clearing your history leaves it alone.",
  },
  {
    q: "Where do posters, ratings and trailers come from?",
    a: "Posters, cast and IMDb ratings come from OMDb, extra artwork and preview clips from iTunes, and trailers from YouTube.",
  },
];

/* ================================================================== */
/* PIPELINE LAB: the real recipe from the notebook, run live           */
/* ================================================================== */

const HIW_FX_ID = "hiw-page-fx-v1";
const HIW_FX_CSS = `
@keyframes hiw-rise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
@keyframes hiw-pop { from { opacity: 0; transform: scale(.85); } to { opacity: 1; transform: none; } }
@keyframes hiw-sweep { 0% { transform: translateX(-100%); } 100% { transform: translateX(260%); } }
.hiw-rise { animation: hiw-rise 480ms cubic-bezier(.22,1,.36,1) both; }

/* film strip: sprocket holes along the edges */
.hiw-strip { position: relative; border-radius: 18px; background: #090b11; border: 1px solid rgba(255,255,255,.09); }
.hiw-strip::before, .hiw-strip::after {
  content: ""; position: absolute; pointer-events: none; z-index: 1; height: 6px; left: 16px; right: 16px; border-radius: 2px;
  background-image: repeating-linear-gradient(to right, rgba(255,255,255,.17) 0 9px, transparent 9px 21px);
}
.hiw-strip::before { top: 8px; }
.hiw-strip::after { bottom: 8px; }
@media (min-width: 1024px) {
  .hiw-strip--v::before, .hiw-strip--v::after {
    height: auto; width: 6px; top: 16px; bottom: 16px;
    background-image: repeating-linear-gradient(to bottom, rgba(255,255,255,.17) 0 9px, transparent 9px 21px);
  }
  .hiw-strip--v::before { left: 9px; right: auto; }
  .hiw-strip--v::after { right: 9px; left: auto; }
}

/* token chips */
.hiw-chip {
  display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 8px;
  font-size: 13px; font-weight: 600; color: #e4e6eb;
  border: 1px solid rgba(255,255,255,.14); background: rgba(255,255,255,.05);
  animation: hiw-pop 320ms cubic-bezier(.3,1.4,.5,1) both; animation-delay: var(--d, 0ms);
}
.hiw-chip-stop { color: #6b7280; text-decoration: line-through; border-color: rgba(244,63,94,.28); background: rgba(244,63,94,.07); }
.hiw-chip-lem { color: #a7f3d0; border-color: rgba(52,211,153,.45); background: rgba(16,185,129,.12); }
.hiw-chip-uni { color: #bfdbfe; border-color: rgba(96,165,250,.38); background: rgba(37,99,235,.15); }
.hiw-chip-bi { color: #f5d0fe; border-color: rgba(232,121,249,.38); background: rgba(192,38,211,.13); }
.hiw-chip-shared { color: #fde68a; border-color: rgba(251,191,36,.5); background: rgba(245,158,11,.14); }
.hiw-rm { color: #fb7185; background: rgba(244,63,94,.18); border-radius: 3px; text-decoration: line-through; padding: 0 2px; }
.hiw-sweep { animation: hiw-sweep 1.4s ease-in-out infinite; }

@media (prefers-reduced-motion: reduce) {
  .hiw-rise, .hiw-chip, .hiw-sweep { animation: none !important; }
}
`;

function useHiwStyles() {
  useEffect(() => {
    if (document.getElementById(HIW_FX_ID)) return;
    const el = document.createElement("style");
    el.id = HIW_FX_ID;
    el.textContent = HIW_FX_CSS;
    document.head.appendChild(el);
  }, []);
}

/* the same English stop list the notebook loads from NLTK */
const STOP_WORDS = new Set(
  "i me my myself we our ours ourselves you you're you've you'll you'd your yours yourself yourselves he him his himself she she's her hers herself it it's its itself they them their theirs themselves what which who whom this that that'll these those am is are was were be been being have has had having do does did doing a an the and but if or because as until while of at by for with about against between into through during before after above below to from up down in out on off over under again further then once here there when where why how all any both each few more most other some such no nor not only own same so than too very s t can will just don don't should should've now d ll m o re ve y ain aren aren't couldn couldn't didn didn't doesn doesn't hadn hadn't hasn hasn't haven haven't isn isn't ma mightn mightn't mustn mustn't needn needn't shan shan't shouldn shouldn't wasn wasn't weren weren't won won't wouldn wouldn't".split(
    " ",
  ),
);

const IRREGULAR = {
  children: "child",
  men: "man",
  women: "woman",
  mice: "mouse",
  feet: "foot",
  teeth: "tooth",
  thieves: "thief",
  wolves: "wolf",
  lives: "life",
  knives: "knife",
  wives: "wife",
  series: "series",
  species: "species",
};

/* A small preview of WordNet's noun lemmatizer (plurals to singular) */
function lemmaOf(w) {
  if (IRREGULAR[w]) return IRREGULAR[w];
  if (w.length < 4) return w;
  if (/(ss|us|is|ous)$/.test(w)) return w;
  if (/ies$/.test(w) && w.length > 4) return `${w.slice(0, -3)}y`;
  if (/(ches|shes|sses|xes|zes)$/.test(w)) return w.slice(0, -2);
  if (/s$/.test(w)) return w.slice(0, -1);
  return w;
}

function processText(f) {
  const combined = `${f.overview} ${f.genres} ${f.tagline}`;
  const lower = combined.toLowerCase();
  const stripped = lower.replace(/[^a-z\s]/g, "");
  const words = stripped.split(/\s+/).filter(Boolean);
  const kept = words.filter((w) => !STOP_WORDS.has(w));
  const lemmas = kept.map(lemmaOf);
  const bigrams = lemmas.slice(1).map((w, i) => `${lemmas[i]} ${w}`);
  return {
    combined,
    lower,
    words,
    kept,
    lemmas,
    bigrams,
    terms: [...lemmas, ...bigrams],
  };
}

function termCosine(a, b) {
  const count = (arr) => {
    const m = new Map();
    arr.forEach((t) => m.set(t, (m.get(t) || 0) + 1));
    return m;
  };
  const ca = count(a);
  const cb = count(b);
  let dot = 0;
  let na = 0;
  let nb = 0;
  ca.forEach((v, k) => {
    na += v * v;
    if (cb.has(k)) dot += v * cb.get(k);
  });
  cb.forEach((v) => {
    nb += v * v;
  });
  const shared = [...ca.keys()].filter((k) => cb.has(k));
  return { sim: na && nb ? dot / Math.sqrt(na * nb) : 0, shared };
}

const LAB_PRESETS = [
  {
    name: "Heist",
    overview:
      "A crew of clever thieves plans one last impossible heist, but their leader is haunted by the past.",
    genres: "Action Crime Thriller",
    tagline: "One last job.",
  },
  {
    name: "Deep space",
    overview:
      "Lonely astronauts drift through deep space, chasing a mysterious signal that was never meant to be found.",
    genres: "Science Fiction Mystery",
    tagline: "Some signals should stay unanswered.",
  },
  {
    name: "Road trip",
    overview:
      "Two old friends take a road trip across the country and uncover the stories behind their families.",
    genres: "Comedy Drama",
    tagline: "The journey is the destination.",
  },
];

/* Code lines are copied from the notebook, in the same style */
const LAB_STAGES = [
  {
    label: "Combine",
    title: "Glue the text together",
    desc: "Every film's overview, genres and tagline are joined into one block of text called tags.",
    code: [
      `df['tags'] = df['overview']+ " " + df['genres'] +" "+ df['tagline']`,
    ],
    note: "One block per film, so a single vector can describe its plot, its genres and its mood.",
  },
  {
    label: "Lowercase",
    title: "Make every letter lowercase",
    desc: "“Heist” and “heist” should count as the same word.",
    code: [
      "def preprocess_text(text):",
      "  #lowercase",
      "  text = str(text).lower()",
    ],
    note: "A tiny step, but without it the same word would be counted as two different ones.",
  },
  {
    label: "Clean",
    title: "Strip the punctuation",
    desc: "Anything that isn't a letter or a space is removed, then the text is split into words.",
    code: [
      "  #removed the punctuations",
      "  text = re.sub(r'[^a-zA-Z\\s]', '', text)",
      "",
      "  words = text.split()",
    ],
    note: "The red characters on the left are exactly what the regex throws away.",
  },
  {
    label: "Stopwords",
    title: "Drop the filler words",
    desc: "Words like the, and, of carry no story. They are struck out here.",
    code: [
      "  #remove stopwords",
      "  words = [word for word in words if word not in stop_words]",
    ],
    note: "The stop list comes from NLTK's English words.",
  },
  {
    label: "Lemmatize",
    title: "Reduce words to their base form",
    desc: "Plurals fold back to one word, so stories and story match.",
    code: [
      "  #lemmatize",
      "  words = [lemmatizer.lemmatize(word) for word in words]",
      "",
      '  return " ".join(words)',
    ],
    note: "This preview is a simplified version of NLTK's WordNet lemmatizer, which reduces nouns the same way.",
  },
  {
    label: "TF-IDF",
    title: "Turn words and word pairs into numbers",
    desc: "Single words and two-word phrases become features. Terms that are common here but rare across the catalog get the biggest weight.",
    code: [
      "tfidf = TfidfVectorizer(max_features=50000,ngram_range=(1,2),stop_words='english')",
      "",
      "tfidf_matrix = tfidf.fit_transform(df['tags'])",
    ],
    note: "The vectorizer also applies scikit-learn's own English stop list, then keeps the 50,000 strongest terms.",
  },
  {
    label: "Cosine",
    title: "Measure how alike two films are",
    desc: "Each film is a vector. The smaller the angle between two vectors, the more alike their stories.",
    code: [
      "sim_score = cosine_similarity(tfidf_matrix[idx], tfidf_matrix).flatten()",
      "similar_idx = sim_score.argsort()[::-1][1:n+1]",
    ],
    note: "The top scores become your recommendations. Ranking modes then nudge them with rating or popularity.",
  },
];

/* A tiny Python colouriser so the code looks like the notebook */
function PyLine({ text }) {
  const re =
    /(#.*$)|('[^']*'|"[^"]*")|\b(def|return|import|from|for|in|if|not)\b|\b(\d+)\b/g;
  const out = [];
  let last = 0;
  let m;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const cls = m[1]
      ? "text-slate-500 italic"
      : m[2]
        ? "text-emerald-300"
        : m[3]
          ? "text-fuchsia-300"
          : "text-amber-300";
    out.push(
      <span key={k++} className={cls}>
        {m[0]}
      </span>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function PipelineLab({ insights, sectionRef }) {
  const [presetIdx, setPresetIdx] = useState(0);
  const [fields, setFields] = useState(LAB_PRESETS[0]);
  const [stage, setStage] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [cmpIdx, setCmpIdx] = useState(1);

  const p = useMemo(() => processText(fields), [fields]);
  const cmp = useMemo(() => {
    const other = processText(LAB_PRESETS[cmpIdx]);
    return termCosine(p.terms, other.terms);
  }, [p, cmpIdx]);

  useEffect(() => {
    if (!playing) return undefined;
    if (stage >= LAB_STAGES.length - 1) {
      setPlaying(false);
      return undefined;
    }
    const t = setTimeout(() => setStage((s) => s + 1), 1800);
    return () => clearTimeout(t);
  }, [playing, stage]);

  const st = LAB_STAGES[stage];
  const last = LAB_STAGES.length - 1;
  const set = (key) => (e) =>
    setFields((f) => ({ ...f, [key]: e.target.value }));

  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (stage >= last) setStage(0);
    setPlaying(true);
  };

  const body = () => {
    switch (stage) {
      case 0:
        return (
          <p className="text-[15px] leading-relaxed">
            <span className="text-sky-300">{fields.overview}</span>{" "}
            <span className="text-violet-300">{fields.genres}</span>{" "}
            <span className="text-amber-300">{fields.tagline}</span>
          </p>
        );
      case 1:
        return (
          <p className="text-[15px] leading-relaxed text-[#e4e6eb]">
            {p.lower}
          </p>
        );
      case 2:
        return (
          <p className="text-[15px] leading-relaxed text-[#e4e6eb]">
            {[...p.lower].map((ch, i) =>
              /[^a-z\s]/.test(ch) ? (
                <span key={i} className="hiw-rm">
                  {ch}
                </span>
              ) : (
                ch
              ),
            )}
          </p>
        );
      case 3:
        return (
          <div className="flex flex-wrap gap-1.5">
            {p.words.map((w, i) => (
              <span
                key={`${w}-${i}`}
                className={`hiw-chip ${STOP_WORDS.has(w) ? "hiw-chip-stop" : ""}`}
                style={{ "--d": `${Math.min(i, 30) * 18}ms` }}
              >
                {w}
              </span>
            ))}
          </div>
        );
      case 4:
        return (
          <div className="flex flex-wrap gap-1.5">
            {p.kept.map((w, i) => {
              const l = p.lemmas[i];
              return l !== w ? (
                <span
                  key={`${w}-${i}`}
                  className="hiw-chip hiw-chip-lem"
                  style={{ "--d": `${Math.min(i, 30) * 18}ms` }}
                >
                  <s className="text-[11px] opacity-60">{w}</s>
                  <ArrowRight className="h-3 w-3" />
                  {l}
                </span>
              ) : (
                <span
                  key={`${w}-${i}`}
                  className="hiw-chip"
                  style={{ "--d": `${Math.min(i, 30) * 18}ms` }}
                >
                  {w}
                </span>
              );
            })}
          </div>
        );
      case 5:
        return (
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-xs font-semibold text-[#93c5fd]">
                {p.lemmas.length} single words
              </p>
              <div className="flex flex-wrap gap-1.5">
                {p.lemmas.slice(0, 40).map((w, i) => (
                  <span
                    key={`${w}-${i}`}
                    className="hiw-chip hiw-chip-uni"
                    style={{ "--d": `${i * 14}ms` }}
                  >
                    {w}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold text-[#f0abfc]">
                {p.bigrams.length} two-word phrases
              </p>
              <div className="flex flex-wrap gap-1.5">
                {p.bigrams.slice(0, 24).map((w, i) => (
                  <span
                    key={`${w}-${i}`}
                    className="hiw-chip hiw-chip-bi"
                    style={{ "--d": `${200 + i * 14}ms` }}
                  >
                    {w}
                  </span>
                ))}
                {p.bigrams.length > 24 && (
                  <span className="px-1 py-1 text-xs text-[#8e94a4]">
                    +{p.bigrams.length - 24} more
                  </span>
                )}
              </div>
            </div>
            {insights?.tfidf_features ? (
              <p className="border-t border-white/[0.07] pt-3 text-xs text-[#8e94a4]">
                Across the full catalog this builds a vocabulary of{" "}
                <span className="font-semibold text-white">
                  {Number(insights.tfidf_features).toLocaleString()}
                </span>{" "}
                terms
                {insights.total_movies
                  ? ` for ${Number(insights.total_movies).toLocaleString()} films`
                  : ""}
                .
              </p>
            ) : null}
          </div>
        );
      default: {
        const pct = Math.round(cmp.sim * 100);
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#8e94a4]">
              Compare with
              {LAB_PRESETS.map((pr, i) => (
                <button
                  key={pr.name}
                  type="button"
                  onClick={() => setCmpIdx(i)}
                  className={`rounded-full border px-3 py-1 font-semibold transition ${
                    cmpIdx === i
                      ? "border-[#3b82f6] bg-[#2563eb] text-white"
                      : "border-white/15 text-[#b4b9c4] hover:border-white/30 hover:text-white"
                  }`}
                >
                  {pr.name}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-4">
              <span className="font-display text-5xl leading-none font-bold text-white">
                {pct}%
              </span>
              <div className="min-w-0 flex-1">
                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#38bdf8] via-[#e879f9] to-[#fbbf24] transition-all duration-700"
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>
                <p className="mt-1.5 text-xs text-[#8e94a4]">
                  similarity with “{LAB_PRESETS[cmpIdx].name}”
                </p>
              </div>
            </div>

            {cmp.shared.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {cmp.shared.slice(0, 16).map((t) => (
                  <span key={t} className="hiw-chip hiw-chip-shared">
                    {t}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#8e94a4]">
                No terms in common. Their stories use different language.
              </p>
            )}

            <p className="border-t border-white/[0.07] pt-3 text-xs leading-relaxed text-[#8e94a4]">
              Preview uses plain term counts. The real model also weights every
              term by TF-IDF.
            </p>
          </div>
        );
      }
    }
  };

  return (
    <section ref={sectionRef} className="scroll-mt-20 space-y-7">
      <div className="max-w-3xl space-y-3.5">
        <div className="flex items-center gap-2.5 text-sm font-semibold text-[#93c5fd]">
          <Terminal className="h-4 w-4" />
          Under the hood
        </div>
        <h2 className="font-display text-3xl font-bold tracking-tight text-[#f4f5f7] sm:text-5xl">
          Watch a sentence become a vector
        </h2>
        <p className="text-base leading-relaxed text-[#b4b9c4] sm:text-lg">
          This is the real recipe CineMatch uses on every film, running live on
          your own words. Step through it and the notebook code lights up beside
          you.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        <div className="min-w-0 space-y-5">
          {/* inputs */}
          <div className="rounded-3xl border border-white/[0.1] bg-gradient-to-b from-[#0f121b] to-[#0a0c12] p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#8e94a4]">
                Try a film:
              </span>
              {LAB_PRESETS.map((pr, i) => (
                <button
                  key={pr.name}
                  type="button"
                  onClick={() => {
                    setPresetIdx(i);
                    setFields(pr);
                  }}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    presetIdx === i &&
                    fields.overview === pr.overview &&
                    fields.genres === pr.genres &&
                    fields.tagline === pr.tagline
                      ? "border-[#3b82f6] bg-[#2563eb] text-white"
                      : "border-white/15 text-[#b4b9c4] hover:border-white/30 hover:text-white"
                  }`}
                >
                  {pr.name}
                </button>
              ))}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-[11px] font-bold tracking-wider text-sky-300 uppercase">
                  overview
                </span>
                <textarea
                  value={fields.overview}
                  onChange={set("overview")}
                  rows={2}
                  className="w-full resize-none rounded-xl border border-white/12 bg-[#14151a] p-3 text-sm text-white outline-none transition focus:border-[#3b82f6] focus:ring-2 focus:ring-[#3b82f6]/30"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-bold tracking-wider text-violet-300 uppercase">
                  genres
                </span>
                <input
                  value={fields.genres}
                  onChange={set("genres")}
                  className="w-full rounded-xl border border-white/12 bg-[#14151a] px-3 py-2.5 text-sm text-white outline-none transition focus:border-[#3b82f6] focus:ring-2 focus:ring-[#3b82f6]/30"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-bold tracking-wider text-amber-300 uppercase">
                  tagline
                </span>
                <input
                  value={fields.tagline}
                  onChange={set("tagline")}
                  className="w-full rounded-xl border border-white/12 bg-[#14151a] px-3 py-2.5 text-sm text-white outline-none transition focus:border-[#3b82f6] focus:ring-2 focus:ring-[#3b82f6]/30"
                />
              </label>
            </div>
          </div>

          {/* film strip of stages */}
          <div className="hiw-strip">
            <div
              role="tablist"
              aria-label="Pipeline stages"
              className="no-scrollbar flex gap-2 overflow-x-auto px-4 pt-7 pb-7"
            >
              {LAB_STAGES.map((s, i) => {
                const active = i === stage;
                const done = i < stage;
                return (
                  <button
                    key={s.label}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setPlaying(false);
                      setStage(i);
                    }}
                    className={`flex min-w-[88px] flex-1 shrink-0 flex-col items-start gap-0.5 rounded-lg border px-3 py-2.5 text-left transition ${
                      active
                        ? "border-white bg-white text-[#0b0c10] shadow-[0_0_28px_-6px_rgba(147,197,253,.75)]"
                        : done
                          ? "border-sky-400/35 bg-sky-500/10 text-sky-100"
                          : "border-white/10 bg-white/[0.03] text-[#8e94a4] hover:border-white/30 hover:text-white"
                    }`}
                  >
                    <span className="font-display text-lg leading-none font-bold">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="text-[11px] font-semibold">{s.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ranking weights recap */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#0e1017]/80 p-4">
            <p className="text-xs font-semibold text-white">
              Then the ranking mode adds its nudge
            </p>
            <div className="mt-3 space-y-2 text-xs text-[#b4b9c4]">
              {[
                ["Closest story", "similarity only"],
                ["Rating boost", "0.75·sim + 0.25·rating"],
                ["Popularity boost", "0.80·sim + 0.20·pop"],
              ].map(([n, f]) => (
                <div
                  key={n}
                  className="flex items-center justify-between gap-3"
                >
                  <span>{n}</span>
                  <code className="rounded-md border border-white/12 bg-black/40 px-2 py-0.5 text-[11px] font-semibold text-white">
                    {f}
                  </code>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* the notebook + stage panel */}
        <div className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#07090f] shadow-2xl">
            <div className="flex items-center gap-2 border-b border-white/[0.08] bg-white/[0.03] px-4 py-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-300/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
              <span className="ml-2 truncate text-xs font-medium text-[#8e94a4]">
                notebook.ipynb
              </span>
              <span className="ml-auto text-[11px] text-[#6b7280]">
                cell {stage + 1} / {LAB_STAGES.length}
              </span>
            </div>
            <div key={stage} className="hiw-rise overflow-x-auto p-4">
              {st.code.map((ln, i) => (
                <div key={i} className="flex font-mono text-[12.5px] leading-6">
                  <span className="w-6 shrink-0 pr-3 text-right text-slate-600 select-none">
                    {i + 1}
                  </span>
                  <code className="whitespace-pre text-slate-200">
                    <PyLine text={ln} />
                  </code>
                </div>
              ))}
            </div>
            <p className="border-t border-white/[0.08] px-4 py-3 text-xs leading-relaxed text-[#8e94a4]">
              {st.note}
            </p>
          </div>

          {/* stage panel */}
          <div className="relative mt-5 overflow-hidden rounded-3xl border border-white/[0.1] bg-gradient-to-b from-[#0f121b] to-[#0a0c12] p-5 sm:p-6">
            {playing && (
              <div className="absolute inset-x-0 top-0 h-[2px] overflow-hidden bg-white/10">
                <div className="hiw-sweep h-full w-2/5 bg-[#60a5fa]" />
              </div>
            )}

            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#93c5fd]">
                  Stage {stage + 1} of {LAB_STAGES.length}
                </p>
                <h3 className="mt-0.5 font-display text-xl font-bold text-white sm:text-2xl">
                  {st.title}
                </h3>
                <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[#b4b9c4]">
                  {st.desc}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setStage((s) => Math.max(s - 1, 0));
                  }}
                  disabled={stage === 0}
                  aria-label="Previous stage"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white transition hover:bg-white/10 disabled:opacity-30"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={togglePlay}
                  className="btn-cinema-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
                >
                  {playing ? (
                    <Pause className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="h-3.5 w-3.5 fill-white text-white" />
                  )}
                  {playing ? "Pause" : stage >= last ? "Replay" : "Play"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setStage((s) => Math.min(s + 1, last));
                  }}
                  disabled={stage === last}
                  aria-label="Next stage"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white transition hover:bg-white/10 disabled:opacity-30"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div
              key={`${stage}-${stage === last ? cmpIdx : ""}`}
              className="hiw-rise mt-5 min-h-[170px] rounded-2xl border border-white/[0.07] bg-black/30 p-4 sm:p-5"
            >
              {body()}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] font-medium text-[#b4b9c4]">
              <span className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1">
                {p.words.length} words in
              </span>
              <ArrowRight className="h-3 w-3 text-[#6b7280]" />
              <span className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1">
                {p.kept.length} after stopwords
              </span>
              <ArrowRight className="h-3 w-3 text-[#6b7280]" />
              <span className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1">
                {p.terms.length} terms (1 and 2 words)
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function HowItWorksPage() {
  const [insights, setInsights] = useState(null);
  const [selectedStep, setSelectedStep] = useState(0);
  const [seed, setSeed] = useState({ title: "Inception" });
  const stepStageRef = useRef(null);
  const labRef = useRef(null);
  const cine = useCine();
  useHiwStyles();

  useEffect(() => {
    fetchInsights()
      .then(setInsights)
      .catch(() => {});
  }, []);

  const selectStepWithScroll = (idx) => {
    setSelectedStep(idx);
    requestAnimationFrame(() => {
      scrollIntoViewSmooth(stepStageRef.current, "start");
    });
  };

  const current = STEPS[selectedStep];
  const Demo = current.Demo;
  const Icon = current.icon;
  const last = STEPS.length - 1;

  return (
    <div className="mx-auto max-w-[1520px] space-y-20 px-6 pt-20 pb-28 sm:px-10 md:pt-12 lg:px-14">
      {/* Intro */}
      <header className="relative max-w-4xl space-y-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 -z-10 h-72 w-72 rounded-full bg-[#2563eb]/20 blur-[90px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-10 left-1/2 -z-10 h-64 w-64 rounded-full bg-[#e879f9]/10 blur-[90px]"
        />
        <div className="hiw-rise inline-flex items-center gap-2 text-sm font-medium text-[#93c5fd]">
          <Sparkles className="h-4 w-4" />
          How it works
        </div>
        <h1 className="hiw-rise font-display text-4xl font-extrabold leading-[1.04] tracking-tight text-[#f4f5f7] sm:text-6xl lg:text-7xl">
          From a movie you love to{" "}
          <span className="bg-gradient-to-r from-[#93c5fd] via-[#e879f9] to-[#fbbf24] bg-clip-text text-transparent">
            your next favourite
          </span>
        </h1>
        <p className="max-w-3xl text-base leading-relaxed text-[#b4b9c4] sm:text-xl">
          CineMatch looks at what films are actually about, not just their
          genre. Here is the whole journey in six steps, and every step runs on
          the real thing, so you can try it right here.
        </p>
        <p className="text-sm font-medium text-[#8e94a4] sm:text-base">
          {insights?.total_movies
            ? `Searching across ${insights.total_movies.toLocaleString()} films.`
            : "Searching across a large movie catalog."}
        </p>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          {insights?.tfidf_features ? (
            <>
              <span className="rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-[#e4e6eb]">
                {Number(insights.tfidf_features).toLocaleString()} terms learned
              </span>
              <span className="rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-[#e4e6eb]">
                words + two-word phrases
              </span>
            </>
          ) : null}
          <button
            type="button"
            onClick={() => scrollIntoViewSmooth(labRef.current, "start")}
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.06] px-4 py-1.5 text-xs font-semibold text-white transition hover:-translate-y-0.5 hover:border-white hover:bg-white hover:text-black"
          >
            <Terminal className="h-3.5 w-3.5" />
            Jump to the lab
          </button>
        </div>
      </header>

      {/* Journey */}
      <section
        aria-label="How it works, step by step"
        className="grid gap-8 lg:grid-cols-[300px_1fr] lg:gap-14"
      >
        <div className="hiw-strip hiw-strip--v min-w-0 lg:sticky lg:top-24 lg:mt-20 lg:self-start">
          <nav
            aria-label="Steps"
            className="no-scrollbar flex gap-2.5 overflow-x-auto px-4 pt-7 pb-7 lg:block lg:space-y-2 lg:overflow-visible lg:px-8 lg:py-5"
          >
            {STEPS.map((s, idx) => {
              const active = idx === selectedStep;
              const done = idx < selectedStep;
              const StepIcon = s.icon;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => selectStepWithScroll(idx)}
                  aria-current={active ? "step" : undefined}
                  className={`flex shrink-0 items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-sm transition lg:w-full lg:text-[15px] ${
                    active
                      ? "border-white bg-white font-bold text-[#0b0c10] shadow-[0_0_30px_-6px_rgba(147,197,253,.7)]"
                      : done
                        ? "border-[#2563eb]/40 bg-[#2563eb]/10 text-white"
                        : "border-white/10 bg-white/[0.03] text-[#b4b9c4] hover:border-white/30 hover:text-white"
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      active
                        ? "bg-[#0b0c10] text-white"
                        : done
                          ? "bg-[#2563eb] text-white"
                          : "border border-white/20 text-[#8e94a4]"
                    }`}
                  >
                    {done ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                  </span>
                  <span className="whitespace-nowrap">{s.nav}</span>
                  <StepIcon
                    className={`ml-auto hidden h-4 w-4 lg:block ${active ? "text-[#0b0c10]/60" : "text-white/30"}`}
                  />
                </button>
              );
            })}
          </nav>
        </div>

        <div
          ref={stepStageRef}
          key={current.id}
          className="animate-fade-up min-w-0 scroll-mt-20 space-y-7"
        >
          <div className="space-y-3.5">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-[#93c5fd]">
              <Icon className="h-4 w-4" />
              Step {selectedStep + 1} of {STEPS.length}
            </div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#f4f5f7] sm:text-5xl">
              {current.title}
            </h2>
            <p className="max-w-3xl text-base leading-relaxed text-[#b4b9c4] sm:text-lg">
              {current.blurb}
            </p>
          </div>

          {/* Your pick follows you through the journey */}
          {selectedStep > 0 && (
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#8e94a4] sm:text-sm">
              Using your pick:
              <span className="rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1 font-semibold text-white">
                {seed.title}
              </span>
              <button
                type="button"
                onClick={() => selectStepWithScroll(0)}
                className="text-[#93c5fd] underline underline-offset-4 hover:text-white"
              >
                Change
              </button>
            </div>
          )}

          <Demo seed={seed} setSeed={setSeed} cine={cine} />

          <details className="group rounded-2xl border border-white/[0.08] bg-[#0e1017]/80 px-6 py-4 text-sm sm:text-base">
            <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-[#e4e6eb] marker:hidden">
              Curious what happens behind the scenes?
              <span className="text-[#8e94a4] transition group-open:rotate-45">
                +
              </span>
            </summary>
            <p className="mt-3 max-w-3xl leading-relaxed text-[#b4b9c4]">
              {current.behind}
            </p>
          </details>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-6">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  selectStepWithScroll(Math.max(selectedStep - 1, 0))
                }
                disabled={selectedStep === 0}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30 sm:text-sm"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <button
                type="button"
                onClick={() =>
                  selectStepWithScroll(Math.min(selectedStep + 1, last))
                }
                disabled={selectedStep === last}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30 sm:text-sm"
              >
                Next step
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            <Link
              to={
                current.id === "match" || current.id === "watch"
                  ? current.id === "match"
                    ? `/recommendations?title=${encodeURIComponent(seed.title)}`
                    : `/movie/${encodeURIComponent(seed.title)}`
                  : current.cta.to
              }
              className="btn-cinema-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
            >
              {current.cta.label}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Pipeline lab */}
      <PipelineLab insights={insights} sectionRef={labRef} />

      {/* Quick answers */}
      <section className="grid gap-8 lg:grid-cols-[300px_1fr] lg:gap-14">
        <h2 className="font-display text-2xl font-bold text-[#f4f5f7] sm:text-3xl">
          Quick answers
        </h2>
        <div className="divide-y divide-white/[0.08] rounded-3xl border border-white/[0.08] bg-[#0e1017]/70">
          {FAQ.map((f) => (
            <details key={f.q} className="group px-6 py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-[#f4f5f7] marker:hidden sm:text-base">
                {f.q}
                <span className="text-[#8e94a4] transition group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#b4b9c4] sm:text-base">
                {f.a}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* Closing */}
      <section className="relative flex flex-col items-start justify-between gap-6 overflow-hidden rounded-3xl border border-white/[0.1] bg-gradient-to-br from-[#16203a] via-[#14151a] to-[#1d1230] p-8 sm:flex-row sm:items-center sm:p-11">
        <div className="max-w-2xl space-y-2">
          <h2 className="font-display text-2xl font-bold text-[#f4f5f7] sm:text-4xl">
            Ready to find something to watch?
          </h2>
          <p className="text-sm text-[#b4b9c4] sm:text-base">
            Start with one film you love and see where it leads.
          </p>
        </div>
        <Link
          to="/recommendations"
          className="btn-cinema-primary inline-flex items-center gap-2 rounded-full px-7 py-4 text-sm font-semibold sm:text-base"
        >
          Find my next movie
          <ArrowRight className="h-4 w-4" />
        </Link>
      </section>
    </div>
  );
}
