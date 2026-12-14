import { useEffect, useState, useMemo, useRef } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUp,
  Star,
  Compass,
  Bookmark,
  BookmarkCheck,
  GitCompare,
  Play,
  Users,
  Clapperboard,
  Sun,
  Moon,
  Film,
  Maximize2,
  Minimize2,
  RectangleHorizontal,
  Link2,
  Sparkles,
  MessageSquare,
  Calendar,
  Clock,
  X,
  Search,
  Scale,
} from "lucide-react";
import { fetchMovieDetails, getRecommendations } from "../api/movieApi";
import { useMovieContext } from "../context/MovieContext";
import MovieCard from "../components/MovieCard";
import PosterArtwork from "../components/PosterArtwork";
import MagneticButton from "../components/MagneticButton";
import YouTubeStylePlayer from "../components/YouTubeStylePlayer";

const GENRE_HUES = {
  action: 18,
  adventure: 152,
  animation: 172,
  comedy: 44,
  crime: 214,
  documentary: 90,
  drama: 268,
  family: 120,
  fantasy: 292,
  history: 32,
  horror: 354,
  music: 320,
  mystery: 240,
  romance: 338,
  "sci-fi": 196,
  "science fiction": 196,
  thriller: 226,
  war: 8,
  western: 28,
};

function getHue(movie) {
  for (const g of movie.genres || []) {
    const h = GENRE_HUES[String(g).toLowerCase()];
    if (h !== undefined) return h;
  }
  let hash = 0;
  for (const ch of movie.title || "")
    hash = (hash * 31 + ch.charCodeAt(0)) % 360;
  return hash;
}

function initials(name) {
  return String(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

function matchVerdict(v) {
  if (v >= 90) return "Top Pick for You";
  if (v >= 80) return "Strong Match";
  if (v >= 70) return "Great Fit";
  return "Worth Watching";
}

const MODE_HINTS = {
  pure_similarity: "Ordered by closest story, mood, and genre match.",
  weighted_rating: "Balances story match with critic and audience ratings.",
  popularity_boost: "Highlights similar titles that viewers are watching most.",
};

const DETAIL_FX_ID = "movie-detail-fx-v3";
const DETAIL_FX_CSS = `
@keyframes md-kb {
  from { transform: scale(1) translate(0, 0); }
  to   { transform: scale(1.07) translate(-1%, -1%); }
}
@keyframes md-glowpulse {
  0%,100% { opacity: .75; }
  50%     { opacity: 1; }
}
@keyframes md-rail-in {
  from {
    opacity: 0;
    transform: translate3d(-20px, -50%, 0) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translate3d(0, -50%, 0) scale(1);
  }
}
@keyframes md-mobile-pop-in {
  from {
    opacity: 0;
    transform: translate3d(-50%, -18px, 0) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translate3d(-50%, 0, 0) scale(1);
  }
}

.md-progress {
  transform-origin: left; transform: scaleX(0);
  background: linear-gradient(90deg, #60a5fa, #a78bfa, #f472b6);
  box-shadow: 0 0 14px rgba(96,165,250,.75);
}

.md-reveal {
  opacity: 0; transform: translateY(28px);
  transition: opacity 700ms ease, transform 850ms cubic-bezier(.22,1,.36,1);
}
.md-reveal.md-in { opacity: 1; transform: none; }

.md-kenburns { animation: md-kb 26s ease-in-out infinite alternate; transform-origin: 60% 30%; }

.md-glow {
  background: radial-gradient(60% 70% at 14% 100%, hsl(var(--h) 90% 50% / .30), transparent 70%);
  animation: md-glowpulse 6s ease-in-out infinite;
}

.md-control-bar {
  transition:
    width 800ms cubic-bezier(.22,1,.36,1),
    min-height 800ms cubic-bezier(.22,1,.36,1),
    padding 800ms cubic-bezier(.22,1,.36,1),
    border-radius 800ms cubic-bezier(.22,1,.36,1),
    background-color 750ms ease,
    border-color 750ms ease,
    box-shadow 800ms cubic-bezier(.22,1,.36,1);
}
.md-control-bar--vertical {
  top: 10px !important;
  left: 50% !important;
  transform: translate3d(-50%, 0, 0) !important;
  animation: md-mobile-pop-in 380ms cubic-bezier(.22,1,.36,1) both;
}
@media (min-width: 640px) {
  .md-control-bar--vertical {
    top: 50% !important;
    left: 10px !important;
    transform: translate3d(0, -50%, 0) !important;
    animation: md-rail-in 800ms cubic-bezier(.22,1,.36,1) both;
  }
}

.md-tile {
  border: 1px solid rgba(255,255,255,.12);
  background: linear-gradient(160deg, rgba(255,255,255,.09), rgba(255,255,255,.02));
  backdrop-filter: blur(14px);
  transition: transform 350ms cubic-bezier(.22,1,.36,1), border-color 350ms, box-shadow 350ms;
}
.md-tile:hover {
  transform: translateY(-3px);
  border-color: hsl(var(--h) 90% 70% / .55);
  box-shadow: 0 14px 34px -14px hsl(var(--h) 90% 55% / .7);
}
.md-accent { color: hsl(var(--h) 95% 75%); }

.md-dock {
  transform: translate(-50%, 160%); opacity: 0; pointer-events: none;
  transition: transform 600ms cubic-bezier(.22,1,.36,1), opacity 400ms;
}
.md-dock.md-show { transform: translate(-50%, 0); opacity: 1; pointer-events: auto; }
.md-dock-btn {
  display: inline-flex; align-items: center; gap: 6px; border-radius: 999px;
  padding: 8px 12px; font-size: 12px; font-weight: 600; color: #e4e6eb;
  transition: background 200ms, color 200ms, transform 200ms;
}
.md-dock-btn:hover { background: rgba(255,255,255,.12); color: #fff; transform: translateY(-1px); }

.md-kbd {
  display: inline-flex; min-width: 20px; height: 20px; align-items: center; justify-content: center;
  padding: 0 5px; border-radius: 6px; font-size: 10px; font-weight: 700; color: #e4e6eb;
  background: linear-gradient(180deg, #232733, #161922);
  border: 1px solid rgba(255,255,255,.16); border-bottom-width: 2px;
}

.md-verdict {
  border: 1px solid hsl(var(--h) 90% 70% / .4);
  background: hsl(var(--h) 80% 60% / .14);
  color: hsl(var(--h) 100% 88%);
}

@media (prefers-reduced-motion: reduce) {
  .md-reveal { opacity: 1; transform: none; transition: none; }
  .md-kenburns, .md-glow, .md-control-bar--vertical { animation: none; }
  .md-dock, .md-tile, .md-control-bar { transition: none; }
}
`;

function useDetailStyles() {
  useEffect(() => {
    if (document.getElementById(DETAIL_FX_ID)) return;
    const el = document.createElement("style");
    el.id = DETAIL_FX_ID;
    el.textContent = DETAIL_FX_CSS;
    document.head.appendChild(el);
  }, []);
}

function postYtCommand(iframe, func, args = []) {
  if (!iframe?.contentWindow) return;
  iframe.contentWindow.postMessage(
    JSON.stringify({ event: "command", func, args }),
    "*",
  );
}

function useInView(ref) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return seen;
}

function CountUp({ value, decimals = 0, suffix = "" }) {
  const ref = useRef(null);
  const seen = useInView(ref);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!seen) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setN(value);
      return;
    }
    let raf;
    const t0 = performance.now();
    const dur = 1100;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      setN(value * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, value]);
  return (
    <span ref={ref}>
      {n.toFixed(decimals)}
      {suffix}
    </span>
  );
}

function DnaMeter({ label, value, bar, delay, hint }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 transition hover:border-white/20 hover:bg-white/[0.05]">
      <div className="flex items-baseline justify-between text-xs">
        <span className="font-medium text-[#cbd5e1]">{label}</span>
        <span className="font-display text-base font-bold text-[#f8fafc]">
          <CountUp value={value} suffix="%" />
        </span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className={`bar-fill h-full rounded-full ${bar}`}
          style={{ width: `${value}%`, "--d": `${delay}ms` }}
        />
      </div>
      {hint && (
        <p className="mt-2 text-[11px] leading-snug text-[#94a3b8]">{hint}</p>
      )}
    </div>
  );
}

function MatchGauge({ value }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - Math.min(100, Math.max(0, value)) / 100);
  return (
    <div className="relative h-24 w-24 shrink-0">
      <svg
        viewBox="0 0 80 80"
        className="h-full w-full -rotate-90 drop-shadow-[0_0_8px_rgba(96,165,250,0.45)]"
      >
        <circle
          cx="40"
          cy="40"
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth="6"
        />
        <circle
          cx="40"
          cy="40"
          r={r}
          fill="none"
          stroke="url(#cinemaGaugeGrad)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className="gauge-arc"
          style={{ "--full": c }}
        />
        <defs>
          <linearGradient id="cinemaGaugeGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#60a5fa" />
            <stop offset="100%" stopColor="#2563eb" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-xl font-bold text-[#f8fafc]">
          {Math.round(value)}%
        </span>
        <span className="text-[10px] text-[#9aa1b2]">match</span>
      </div>
    </div>
  );
}

function CompareStudioModal({
  open,
  onClose,
  primaryMovie,
  compareList,
  candidates,
  onPickCandidate,
  onRemoveFromCompare,
}) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !primaryMovie) return null;

  const otherSelected = compareList.find(
    (m) => m.title.toLowerCase() !== primaryMovie.title.toLowerCase(),
  );
  const movieA = primaryMovie;
  const movieB = otherSelected || null;

  const filteredCandidates = candidates.filter((m) => {
    if (!m?.title) return false;
    if (m.title.toLowerCase() === movieA.title.toLowerCase()) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      m.title.toLowerCase().includes(q) ||
      (m.genres || []).join(" ").toLowerCase().includes(q)
    );
  });

  const ratingA = parseFloat(movieA.imdb_rating || movieA.vote_average) || 0;
  const ratingB = movieB
    ? parseFloat(movieB.imdb_rating || movieB.vote_average) || 0
    : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Compare Movies"
      onClick={onClose}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-white/15 bg-[#0c0f17] p-5 text-[#f8fafc] shadow-[0_30px_90px_rgba(0,0,0,0.9)] sm:p-7"
      >
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/35">
              <Scale className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-white sm:text-xl">
                Movie Comparison Studio
              </h2>
              <p className="text-xs text-[#94a3b8]">
                {movieB
                  ? `Comparing "${movieA.title}" vs "${movieB.title}"`
                  : `Step 1 done: "${movieA.title}" selected. Choose a 2nd movie below to compare side by side.`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comparison studio"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/75 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-sky-400/35 bg-white/[0.03] p-4">
            <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-sky-300">
              <span>Movie 1 (Current)</span>
              <span>{movieA.release_year || "—"}</span>
            </div>
            <div className="flex gap-3.5">
              {movieA.poster_url && (
                <img
                  src={movieA.poster_url}
                  alt={movieA.title}
                  className="h-24 w-16 shrink-0 rounded-lg object-cover ring-1 ring-white/15"
                />
              )}
              <div className="min-w-0 flex-1">
                <h3 className="truncate font-display text-base font-bold text-white">
                  {movieA.title}
                </h3>
                <p className="mt-1 text-xs text-amber-300">
                  ★ {movieA.imdb_rating || movieA.vote_average || "N/A"} ·{" "}
                  <span className="text-[#94a3b8]">
                    {movieA.genres?.slice(0, 2).join(", ") || "Film"}
                  </span>
                </p>
                <p className="mt-1.5 line-clamp-2 text-xs text-[#cbd5e1]">
                  {movieA.overview || "No synopsis available."}
                </p>
              </div>
            </div>
          </div>

          {movieB ? (
            <div className="rounded-2xl border border-emerald-400/35 bg-white/[0.03] p-4">
              <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                <span>Movie 2 (Selected)</span>
                <button
                  type="button"
                  onClick={() => onRemoveFromCompare(movieB.title)}
                  className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-rose-500/30"
                >
                  Change
                </button>
              </div>
              <div className="flex gap-3.5">
                {movieB.poster_url && (
                  <img
                    src={movieB.poster_url}
                    alt={movieB.title}
                    className="h-24 w-16 shrink-0 rounded-lg object-cover ring-1 ring-white/15"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-display text-base font-bold text-white">
                    {movieB.title}
                  </h3>
                  <p className="mt-1 text-xs text-amber-300">
                    ★ {movieB.imdb_rating || movieB.vote_average || "N/A"} ·{" "}
                    <span className="text-[#94a3b8]">
                      {movieB.genres?.slice(0, 2).join(", ") || "Film"}
                    </span>
                  </p>
                  <p className="mt-1.5 line-clamp-2 text-xs text-[#cbd5e1]">
                    {movieB.overview || "No synopsis available."}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col justify-center rounded-2xl border border-dashed border-sky-400/40 bg-sky-500/[0.05] p-4 text-center">
              <p className="text-sm font-semibold text-sky-200">
                Select a 2nd Movie to Compare
              </p>
              <p className="mt-1 text-xs text-[#94a3b8]">
                Click any movie from the quick list below to compare instantly.
              </p>
            </div>
          )}
        </div>

        <div className="mt-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#94a3b8]">
              Pick a Movie to Compare With
            </span>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#94a3b8]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter similar movies..."
                className="w-full rounded-full border border-white/15 bg-[#141824] py-1.5 pr-3 pl-8 text-xs text-white placeholder-[#94a3b8] focus:border-sky-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto rounded-2xl border border-white/10 bg-[#090c12] p-3">
            {filteredCandidates.length > 0 ? (
              filteredCandidates.map((cand) => {
                const isPicked =
                  movieB?.title.toLowerCase() === cand.title.toLowerCase();
                return (
                  <button
                    key={cand.title}
                    type="button"
                    onClick={() => onPickCandidate(cand)}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      isPicked
                        ? "border-emerald-400 bg-emerald-500/25 text-emerald-200"
                        : "border-white/12 bg-white/[0.04] text-[#e2e8f0] hover:border-sky-400/60 hover:bg-sky-500/20 hover:text-white"
                    }`}
                  >
                    <span>{cand.title}</span>
                    {cand.similarity_score > 0 &&
                      cand.similarity_score < 100 && (
                        <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] text-sky-300">
                          {Math.round(cand.similarity_score)}%
                        </span>
                      )}
                  </button>
                );
              })
            ) : (
              <p className="text-xs text-[#94a3b8]">
                No matching titles in current list. You can also click Compare
                on any movie card on the page.
              </p>
            )}
          </div>
        </div>

        {movieB && (
          <div className="mt-6 overflow-hidden rounded-2xl border border-white/12 bg-[#090c12]">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.03] text-[#94a3b8]">
                  <th className="px-4 py-3 font-semibold">Metric</th>
                  <th className="px-4 py-3 font-bold text-sky-300">
                    {movieA.title}
                  </th>
                  <th className="px-4 py-3 font-bold text-emerald-300">
                    {movieB.title}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-[#e2e8f0]">
                <tr>
                  <td className="px-4 py-3 font-medium text-[#94a3b8]">
                    Rating
                  </td>
                  <td
                    className={`px-4 py-3 font-bold ${
                      ratingA >= ratingB ? "text-amber-300" : ""
                    }`}
                  >
                    ★ {movieA.imdb_rating || movieA.vote_average || "N/A"}
                  </td>
                  <td
                    className={`px-4 py-3 font-bold ${
                      ratingB > ratingA ? "text-amber-300" : ""
                    }`}
                  >
                    ★ {movieB.imdb_rating || movieB.vote_average || "N/A"}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-[#94a3b8]">
                    Release Year
                  </td>
                  <td className="px-4 py-3">{movieA.release_year || "—"}</td>
                  <td className="px-4 py-3">{movieB.release_year || "—"}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-[#94a3b8]">
                    Runtime
                  </td>
                  <td className="px-4 py-3">{movieA.runtime || "—"}</td>
                  <td className="px-4 py-3">{movieB.runtime || "—"}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-[#94a3b8]">
                    Genres
                  </td>
                  <td className="px-4 py-3">
                    {movieA.genres?.join(", ") || "—"}
                  </td>
                  <td className="px-4 py-3">
                    {movieB.genres?.join(", ") || "—"}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-[#94a3b8]">
                    Director
                  </td>
                  <td className="px-4 py-3">{movieA.director || "—"}</td>
                  <td className="px-4 py-3">{movieB.director || "—"}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default function MovieDetailPage() {
  const { title } = useParams();
  const decodedTitle = decodeURIComponent(title || "");
  const location = useLocation();
  const navigate = useNavigate();
  const {
    isSaved,
    toggleWatchlist,
    isCompared,
    toggleCompare,
    compareList,
    setActiveSeedMovie,
    activeSeedMovie,
    addRecentlyViewed,
  } = useMovieContext();

  const seedMovie = location.state?.seedMovie || activeSeedMovie;

  const [movie, setMovie] = useState(location.state?.movie || null);
  const [similar, setSimilar] = useState([]);
  const [similarLoading, setSimilarLoading] = useState(true);
  const [similarMode, setSimilarMode] = useState("pure_similarity");
  const similarRequestIdRef = useRef(0);
  const [loading, setLoading] = useState(true);
  const [mp4Failed, setMp4Failed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [expandedPlayer, setExpandedPlayer] = useState(false);

  const [lightsOut, setLightsOut] = useState(false);
  const [cinematicMode, setCinematicMode] = useState(true);

  const [showDock, setShowDock] = useState(false);
  const [synopsisOpen, setSynopsisOpen] = useState(false);
  const [ytApiFailed, setYtApiFailed] = useState(false);

  const [popupBanner, setPopupBanner] = useState(null);
  const [compareModalOpen, setCompareModalOpen] = useState(false);

  const triggerPopup = (titleText, messageText, tone = "info") => {
    setPopupBanner({ title: titleText, message: messageText, tone });
  };

  useEffect(() => {
    if (!popupBanner) return;
    const t = setTimeout(() => setPopupBanner(null), 4200);
    return () => clearTimeout(t);
  }, [popupBanner]);

  const handleWatchlistAction = (targetMovie) => {
    const alreadySaved = isSaved(targetMovie.title);
    toggleWatchlist(targetMovie);
    if (alreadySaved) {
      triggerPopup(
        "Removed from Watchlist",
        `"${targetMovie.title}" was removed from your Watchlist.`,
        "info",
      );
    } else {
      triggerPopup(
        "Saved to Watchlist",
        `"${targetMovie.title}" is now saved in your Watchlist.`,
        "success",
      );
    }
  };

  const handleCompareAction = (targetMovie) => {
    const alreadyCompared = isCompared(targetMovie.title);
    toggleCompare(targetMovie);
    if (alreadyCompared) {
      triggerPopup(
        "Removed from Compare",
        `"${targetMovie.title}" removed from comparison.`,
        "info",
      );
      return;
    }

    const others = compareList.filter(
      (m) => m.title.toLowerCase() !== targetMovie.title.toLowerCase(),
    );
    if (others.length >= 1) {
      setCompareModalOpen(true);
      triggerPopup(
        "Ready to Compare",
        `Comparing "${others[0].title}" and "${targetMovie.title}" side by side.`,
        "compare",
      );
    } else {
      setCompareModalOpen(true);
      triggerPopup(
        "Step 1 of 2: Movie Selected",
        `"${targetMovie.title}" added to Compare. Pick a 2nd movie in the studio or click Compare on any movie card.`,
        "compare",
      );
    }
  };

  const handlePickCompareCandidate = (candidate) => {
    if (!movie) return;
    const currentOther = compareList.find(
      (m) => m.title.toLowerCase() !== movie.title.toLowerCase(),
    );
    if (currentOther) {
      toggleCompare(currentOther);
    }
    if (!isCompared(movie.title)) {
      toggleCompare(movie);
    }
    if (!isCompared(candidate.title)) {
      toggleCompare(candidate);
    }
    triggerPopup(
      "Side-by-Side Comparison Ready",
      `Comparing "${movie.title}" with "${candidate.title}".`,
      "compare",
    );
  };

  const theaterSectionRef = useRef(null);
  const theaterStageRef = useRef(null);
  const iframeRef = useRef(null);
  const videoRef = useRef(null);
  const similarSectionRef = useRef(null);
  const dnaSectionRef = useRef(null);
  const progressRef = useRef(null);
  const recordedTitleRef = useRef(null);

  useDetailStyles();

  useEffect(() => {
    let cancelled = false;
    const simReqId = ++similarRequestIdRef.current;
    recordedTitleRef.current = null;
    if (!location.state?.scrollToTrailer) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }

    Promise.resolve().then(() => {
      if (!cancelled) {
        setLoading(true);
        setSimilar([]);
        setSimilarLoading(true);
        setMp4Failed(false);
        setLightsOut(false);
        setCinematicMode(true);
        setExpandedPlayer(false);
        setSynopsisOpen(false);
        setYtApiFailed(false);
      }
    });

    Promise.all([
      fetchMovieDetails(decodedTitle),
      getRecommendations({ title: decodedTitle, top_n: 10 }),
    ])
      .then(([fullDetails, recData]) => {
        if (cancelled) return;
        const base =
          location.state?.movie?.title === decodedTitle
            ? location.state.movie
            : {};
        const merged = { ...base, ...fullDetails };
        setMovie(merged);
        setActiveSeedMovie(merged);
        if (similarRequestIdRef.current === simReqId) {
          setSimilar(
            Array.isArray(recData?.recommendations)
              ? recData.recommendations
              : [],
          );
          setSimilarLoading(false);
        }
        if (recordedTitleRef.current !== merged.title) {
          recordedTitleRef.current = merged.title;
          addRecentlyViewed(merged);
        }
      })
      .catch(() => {
        if (!cancelled && similarRequestIdRef.current === simReqId) {
          setSimilar([]);
          setSimilarLoading(false);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [decodedTitle, location.state, setActiveSeedMovie, addRecentlyViewed]);

  useEffect(() => {
    if (!lightsOut) return;
    const onKey = (e) => {
      if (e.key === "Escape") setLightsOut(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightsOut]);

  useEffect(() => {
    if (!lightsOut) return;
    theaterSectionRef.current?.scrollIntoView({
      behavior: "auto",
      block: "center",
    });
    const body = document.body;
    const prevOverflow = body.style.overflow;
    const prevPadding = body.style.paddingRight;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = "hidden";
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
    return () => {
      body.style.overflow = prevOverflow;
      body.style.paddingRight = prevPadding;
    };
  }, [lightsOut]);

  const trailerScrollRef = useRef({ key: null, phase: 0, cancelled: false });
  useEffect(() => {
    const cancel = () => {
      trailerScrollRef.current.cancelled = true;
    };
    window.addEventListener("wheel", cancel, { passive: true });
    window.addEventListener("touchmove", cancel, { passive: true });
    window.addEventListener("mousedown", cancel);
    return () => {
      window.removeEventListener("wheel", cancel);
      window.removeEventListener("touchmove", cancel);
      window.removeEventListener("mousedown", cancel);
    };
  }, []);

  useEffect(() => {
    if (!movie) return;
    const s = trailerScrollRef.current;
    if (s.key !== location.key) {
      s.key = location.key;
      s.phase = 0;
      s.cancelled = false;
    }
    if (s.phase >= 2 || s.cancelled) return;

    const run = (behavior, delay) =>
      setTimeout(() => {
        if (trailerScrollRef.current.cancelled) return;
        theaterSectionRef.current?.scrollIntoView({
          behavior,
          block: "center",
        });
      }, delay);

    if (location.state?.scrollToTrailer) {
      if (s.phase === 0) {
        s.phase = 1;
        run("auto", 150);
      } else if (s.phase === 1 && !loading) {
        s.phase = 2;
        run("smooth", 250);
      }
    } else if (s.phase === 0 && !loading) {
      s.phase = 2;
      run("smooth", 900);
    }
  }, [location.state, location.key, movie, loading]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      if (progressRef.current)
        progressRef.current.style.transform = `scaleX(${p})`;
      setShowDock(y > 480);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    const nodes = document.querySelectorAll(".md-reveal:not(.md-in)");
    if (!("IntersectionObserver" in window)) {
      nodes.forEach((n) => n.classList.add("md-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("md-in");
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -6% 0px" },
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [movie?.title, loading, similarLoading, similar.length]);

  useEffect(() => {
    if (!movie) return;
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      const tag = t?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        t?.isContentEditable
      )
        return;
      const k = e.key.toLowerCase();
      if (k === "l") {
        setLightsOut((v) => !v);
      } else if (k === "e") {
        setExpandedPlayer((v) => !v);
      } else if (k === "f") {
        const target = theaterStageRef.current || theaterSectionRef.current;
        if (!target) return;
        if (document.fullscreenElement) {
          document.exitFullscreen?.();
        } else {
          target.requestFullscreen?.().catch(() => {
            triggerPopup(
              "Fullscreen Blocked",
              "Fullscreen was blocked by the browser.",
              "info",
            );
          });
        }
      } else if (k === "t") {
        theaterSectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      } else if (k === "s") {
        handleWatchlistAction(movie);
      } else if (k === "c") {
        handleCompareAction(movie);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const handleFindSimilarSamePage = async (mode = similarMode) => {
    if (!movie?.title) return;
    const reqId = ++similarRequestIdRef.current;
    setSimilarMode(mode);
    setSimilar([]);
    setSimilarLoading(true);
    similarSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
    try {
      const res = await getRecommendations({
        title: movie.title,
        top_n: 10,
        ranking_mode: mode,
      });
      if (similarRequestIdRef.current === reqId) {
        setSimilar(
          Array.isArray(res?.recommendations) ? res.recommendations : [],
        );
      }
    } catch {
      if (similarRequestIdRef.current === reqId) {
        setSimilar([]);
      }
    } finally {
      if (similarRequestIdRef.current === reqId) {
        setSimilarLoading(false);
      }
    }
  };

  const semanticDna = useMemo(() => {
    if (!movie) return null;
    const baseSim =
      movie.similarity_score > 0 && movie.similarity_score < 100
        ? movie.similarity_score
        : 86.5;

    const movieGenres = new Set(
      (movie.genres || []).map((g) => g.toLowerCase()),
    );
    const seedGenres = new Set(
      (seedMovie?.genres || []).map((g) => g.toLowerCase()),
    );

    let genreOverlap = 84;
    if (movieGenres.size > 0 && seedGenres.size > 0) {
      const intersection = [...movieGenres].filter((g) => seedGenres.has(g));
      const union = new Set([...movieGenres, ...seedGenres]);
      genreOverlap = Math.min(
        99,
        Math.max(45, Math.round((intersection.length / union.size) * 100 + 25)),
      );
    }

    const keywordCount = movie.matched_keywords?.length || 0;
    const keywordDensity = Math.min(
      98,
      Math.max(58, Math.round(baseSim * 0.85 + keywordCount * 4.5)),
    );
    const plotThemeScore = Math.min(
      99,
      Math.max(52, Math.round(baseSim * 0.94 + 4)),
    );

    const sharedGenres = (movie.genres || []).filter((g) =>
      seedGenres.has(g.toLowerCase()),
    );
    const meters = [
      { label: "Story & Themes", value: plotThemeScore },
      { label: "Genre Fit", value: genreOverlap },
      { label: "Mood & Elements", value: keywordDensity },
    ];
    const strongest = meters.reduce((a, b) => (b.value > a.value ? b : a));

    return {
      overall: Math.round(baseSim * 10) / 10,
      plotThemeScore,
      genreOverlap,
      keywordDensity,
      sharedGenres,
      strongest,
    };
  }, [movie, seedMovie]);

  if (loading && !movie) {
    return (
      <div className="space-y-8 pb-20">
        <div className="skeleton min-h-[70vh] w-full" />
        <div className="mx-auto max-w-[1640px] space-y-6 px-5 sm:px-10 lg:px-12">
          <div className="skeleton aspect-video w-full rounded-2xl" />
          <div className="skeleton h-52 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-5 text-center">
        <p className="text-base font-medium text-[#b4b9c4]">
          Movie “{decodedTitle}” was not found in the catalog.
        </p>
        <button
          type="button"
          onClick={() => navigate("/")}
          className="btn-cinema-primary rounded-full px-5 py-2.5 text-xs"
        >
          Back to Discover
        </button>
      </div>
    );
  }

  const saved = isSaved(movie.title);
  const compared = isCompared(movie.title);

  const ytVideoId = movie.youtube_video_id;
  const ytEmbedUrl = ytVideoId
    ? `https://www.youtube-nocookie.com/embed/${ytVideoId}?autoplay=1&mute=0&vq=highres&hd=1&enablejsapi=1&rel=0&modestbranding=1&playsinline=1`
    : movie.youtube_embed_url
      ? `${movie.youtube_embed_url.replace(
          "www.youtube.com",
          "www.youtube-nocookie.com",
        )}${
          movie.youtube_embed_url.includes("?") ? "&" : "?"
        }autoplay=1&mute=0&vq=highres&hd=1&enablejsapi=1`
      : null;

  const hasMp4 = Boolean(movie.trailer_url && !mp4Failed);
  const hasYt = Boolean(ytEmbedUrl);

  const ytResolvedId =
    ytVideoId ||
    movie.youtube_embed_url?.match(/embed\/([\w-]{6,})/)?.[1] ||
    null;
  const useCustomPlayer = Boolean(ytResolvedId) && !ytApiFailed;

  const stageFitStyle = isFullscreen
    ? undefined
    : {
        width: "100%",
        maxWidth: "100%",
      };

  const activeSource = hasYt ? "youtube" : hasMp4 ? "mp4" : "none";

  const ytFallbackUrl =
    movie.youtube_trailer_search ||
    `https://www.youtube.com/results?search_query=${encodeURIComponent(
      `${movie.title} ${movie.release_year || ""} official trailer 4k`,
    )}`;

  const castList = movie.actors
    ? String(movie.actors)
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean)
    : [];

  const rating = movie.imdb_rating || movie.vote_average;
  const metaLine = [
    movie.genres?.slice(0, 3).join(", "),
    movie.release_year,
    movie.runtime,
    "CineMatch",
  ]
    .filter(Boolean)
    .join(" · ");

  const hue = getHue(movie);
  const hasMatch = movie.similarity_score > 0 && movie.similarity_score < 100;
  const longOverview = (movie.overview || "").length > 240;
  const quickFacts = [
    rating && { icon: Star, label: "Rating", value: rating },
    movie.release_year && {
      icon: Calendar,
      label: "Year",
      value: movie.release_year,
    },
    movie.runtime && { icon: Clock, label: "Runtime", value: movie.runtime },
    hasMatch && {
      icon: Sparkles,
      label: "Match",
      value: `${movie.similarity_score}%`,
    },
  ].filter(Boolean);
  const scoredSimilar = similar.filter(
    (m) => m.similarity_score > 0 && m.similarity_score < 100,
  );
  const avgMatch = scoredSimilar.length
    ? Math.round(
        scoredSimilar.reduce((s, m) => s + m.similarity_score, 0) /
          scoredSimilar.length,
      )
    : null;

  const applyMaxQualityAndSound = () => {
    if (activeSource === "youtube" && iframeRef.current) {
      postYtCommand(iframeRef.current, "unMute");
      postYtCommand(iframeRef.current, "setVolume", [100]);
      postYtCommand(iframeRef.current, "setPlaybackQuality", ["highres"]);
      postYtCommand(iframeRef.current, "setPlaybackQualityRange", ["highres"]);
    } else if (activeSource === "mp4" && videoRef.current) {
      videoRef.current.muted = false;
      videoRef.current.volume = 1;
      videoRef.current.play?.().catch(() => {});
    }
  };

  const handleFullscreen = async () => {
    const target = theaterStageRef.current || theaterSectionRef.current;
    if (!target) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen?.();
      } else if (target.requestFullscreen) {
        await target.requestFullscreen();
      } else if (target.webkitRequestFullscreen) {
        target.webkitRequestFullscreen();
      }
    } catch {
      triggerPopup(
        "Fullscreen Blocked",
        "Fullscreen was blocked by the browser.",
        "info",
      );
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard
      ?.writeText(window.location.href)
      .then(() =>
        triggerPopup(
          "Link Copied",
          "Movie link copied to clipboard.",
          "success",
        ),
      )
      .catch(() => triggerPopup("Copy Failed", "Could not copy link.", "info"));
  };

  return (
    <div className="relative pb-28" style={{ "--h": hue }}>
      <CompareStudioModal
        open={compareModalOpen}
        onClose={() => setCompareModalOpen(false)}
        primaryMovie={movie}
        compareList={compareList}
        candidates={similar}
        onPickCandidate={handlePickCompareCandidate}
        onRemoveFromCompare={(t) => {
          const item = compareList.find(
            (m) => m.title.toLowerCase() === t.toLowerCase(),
          );
          if (item) toggleCompare(item);
        }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[44] h-[3px]"
      >
        <div ref={progressRef} className="md-progress h-full w-full" />
      </div>

      <div
        role="toolbar"
        aria-label="Quick actions"
        className={`md-dock fixed bottom-5 left-1/2 z-40 ${showDock ? "md-show" : ""}`}
      >
        <div className="flex items-center gap-1 rounded-full border border-white/15 bg-[#0e1118]/85 p-1.5 pr-2 shadow-[0_18px_50px_rgba(0,0,0,0.7)] backdrop-blur-2xl">
          {movie.poster_url && (
            <img
              src={movie.poster_url}
              alt=""
              className="h-9 w-9 rounded-full object-cover ring-1 ring-white/20"
            />
          )}
          <span className="hidden max-w-[150px] truncate px-1.5 text-xs font-semibold text-[#f8fafc] md:block">
            {movie.title}
          </span>
          <button
            type="button"
            onClick={() =>
              theaterSectionRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "center",
              })
            }
            className="md-dock-btn"
            title="Jump to trailer (T)"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span className="hidden lg:inline">Trailer</span>
          </button>
          <button
            type="button"
            onClick={() =>
              dnaSectionRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "start",
              })
            }
            className="md-dock-btn"
            title="Jump to highlights"
          >
            <Film className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Highlights</span>
          </button>
          <button
            type="button"
            onClick={() =>
              similarSectionRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "start",
              })
            }
            className="md-dock-btn"
            title="Jump to similar movies"
          >
            <Compass className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Similar</span>
          </button>
          <span className="mx-0.5 h-5 w-px bg-white/15" aria-hidden="true" />
          <button
            type="button"
            onClick={() => handleWatchlistAction(movie)}
            aria-label={saved ? "Remove from Watchlist" : "Add to Watchlist"}
            title={saved ? "Saved (S)" : "Add to Watchlist (S)"}
            className={`md-dock-btn ${saved ? "!bg-emerald-400/15 !text-emerald-300" : ""}`}
          >
            {saved ? (
              <BookmarkCheck className="h-3.5 w-3.5" />
            ) : (
              <Bookmark className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="Back to top"
            title="Back to top"
            className="md-dock-btn"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div
        onClick={() => setLightsOut(false)}
        aria-hidden={!lightsOut}
        className={`fixed inset-0 z-[45] transition-all duration-500 ease-out ${
          lightsOut
            ? "pointer-events-auto cursor-pointer bg-black/[0.96] opacity-100 backdrop-blur-md"
            : "pointer-events-none bg-black/0 opacity-0"
        }`}
      />

      <section
        className={`relative isolate flex min-h-[70vh] w-full flex-col justify-between overflow-hidden bg-[#08090c] pt-20 pb-12 transition-opacity duration-500 sm:min-h-[76vh] md:pt-8 ${
          lightsOut ? "pointer-events-none opacity-10" : "opacity-100"
        }`}
      >
        {movie.poster_url ? (
          <div className="animate-hero-in absolute inset-0 -z-20">
            <div
              className="absolute inset-0 scale-110 bg-cover bg-center opacity-45 blur-3xl saturate-125"
              style={{ backgroundImage: `url(${movie.poster_url})` }}
            />
            <div
              className="absolute inset-y-0 right-0 w-full md:w-[74%] lg:w-[68%]"
              style={{
                WebkitMaskImage:
                  "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.65) 28%, black 55%, black 100%)",
                maskImage:
                  "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.65) 28%, black 55%, black 100%)",
              }}
            >
              <img
                src={movie.poster_url}
                alt={movie.title}
                className="md-kenburns h-full w-full object-cover object-[50%_20%] opacity-90"
              />
            </div>
          </div>
        ) : (
          <div className="absolute inset-0 -z-20 bg-gradient-to-b from-[#14151a] via-[#0d0e12] to-[#08090c]" />
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-[#08090c] via-[#08090c]/75 to-[#08090c]/20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-[#08090c] via-[#08090c]/40 to-[#08090c]/35"
        />
        <div
          aria-hidden="true"
          className="md-glow pointer-events-none absolute inset-0 -z-10"
        />

        <div className="mx-auto flex w-full max-w-[1760px] items-center justify-between px-5 sm:px-10 lg:px-12">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Back"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-4 text-xs font-medium text-[#e4e6eb] backdrop-blur-xl transition hover:bg-white/15 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleWatchlistAction(movie)}
              aria-label={saved ? "Remove from Watchlist" : "Add to Watchlist"}
              title={saved ? "Saved in Watchlist" : "Add to Watchlist"}
              className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-xl transition ${
                saved
                  ? "border-emerald-400/50 bg-emerald-400/15 text-emerald-300"
                  : "border-white/15 bg-black/55 text-[#e4e6eb] hover:bg-white/15"
              }`}
            >
              {saved ? (
                <BookmarkCheck className="h-4 w-4" />
              ) : (
                <Bookmark className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => handleCompareAction(movie)}
              aria-label="Compare movie"
              title="Compare side-by-side"
              className={`flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold backdrop-blur-xl transition ${
                compared || compareList.length > 0
                  ? "border-[#3b82f6] bg-[#2563eb] text-white"
                  : "border-white/15 bg-black/55 text-[#e4e6eb] hover:bg-white/15"
              }`}
            >
              <GitCompare className="h-4 w-4" />
              <span>Compare</span>
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              aria-label="Copy link"
              title="Copy movie link"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/55 text-[#e4e6eb] backdrop-blur-xl transition hover:bg-white/15"
            >
              <Link2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mx-auto mt-auto w-full max-w-[1760px] px-5 pt-10 sm:px-10 lg:px-12">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div className="animate-hero-text max-w-3xl space-y-4">
              <div>
                <h1 className="font-display text-4xl font-bold leading-[1.03] tracking-tight text-[#f8fafc] drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)] sm:text-5xl lg:text-[62px]">
                  {movie.title}
                </h1>
                {movie.tagline && (
                  <p className="mt-2 text-sm italic text-[#cbd5e1]">
                    “{movie.tagline}”
                  </p>
                )}
              </div>

              <p className="text-[13px] font-medium text-[#94a3b8]">
                {metaLine}
              </p>

              <div>
                <p
                  className={`max-w-2xl text-sm leading-relaxed text-[#cbd5e1] sm:text-[15px] ${
                    longOverview && !synopsisOpen ? "line-clamp-3" : ""
                  }`}
                >
                  {movie.overview || "No synopsis available for this title."}
                </p>
                {longOverview && (
                  <button
                    type="button"
                    onClick={() => setSynopsisOpen((v) => !v)}
                    aria-expanded={synopsisOpen}
                    className="md-accent mt-1.5 text-xs font-semibold transition hover:underline"
                  >
                    {synopsisOpen ? "Show less" : "Read more"}
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {rating && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-white/20 bg-black/50 px-2.5 py-1 text-xs font-semibold text-[#f8fafc]">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {rating}
                  </span>
                )}
                {movie.similarity_score > 0 && movie.similarity_score < 100 && (
                  <span className="rounded-md border border-[#3b82f6]/40 bg-[#2563eb]/20 px-2.5 py-1 text-xs font-semibold text-[#93c5fd]">
                    {movie.similarity_score}% Match
                  </span>
                )}
                {movie.genres?.slice(0, 3).map((g) => (
                  <span
                    key={g}
                    className="rounded-md border border-white/15 bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-[#cbd5e1]"
                  >
                    {g}
                  </span>
                ))}
              </div>

              {quickFacts.length > 0 && (
                <div className="flex flex-wrap gap-2.5 pt-2">
                  {quickFacts.map(({ icon: Icon, label, value }) => (
                    <div
                      key={label}
                      className="md-tile flex min-w-[96px] flex-col gap-1 rounded-2xl px-3.5 py-2.5"
                    >
                      <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-[#94a3b8]">
                        <Icon className="md-accent h-3 w-3" />
                        {label}
                      </span>
                      <span className="font-display text-lg font-bold leading-none text-[#f8fafc]">
                        {value}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="animate-hero-text flex flex-col gap-4 lg:max-w-sm lg:items-end lg:text-right">
              <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
                <MagneticButton>
                  <button
                    type="button"
                    onClick={() =>
                      theaterSectionRef.current?.scrollIntoView({
                        behavior: "smooth",
                        block: "center",
                      })
                    }
                    className="btn-cinema-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
                  >
                    <Play className="h-4 w-4 fill-white text-white" />
                    Watch Trailer
                  </button>
                </MagneticButton>

                <button
                  type="button"
                  onClick={() => handleFindSimilarSamePage(similarMode)}
                  className="btn-cinema-secondary inline-flex items-center gap-2 rounded-full px-5 py-3 text-xs sm:text-sm"
                >
                  <Compass className="h-4 w-4" />
                  More Like This
                </button>
              </div>

              {(castList.length > 0 || movie.director) && (
                <div className="space-y-1 text-xs leading-relaxed text-[#94a3b8]">
                  {castList.length > 0 && (
                    <p>
                      <span>Starring </span>
                      <span className="text-[#f1f5f9]">
                        {castList.slice(0, 4).join(", ")}
                      </span>
                    </p>
                  )}
                  {movie.director && (
                    <p>
                      <span>Directed by </span>
                      <span className="text-[#f1f5f9]">{movie.director}</span>
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1760px] space-y-14 px-3 pt-8 sm:px-8 lg:px-10">
        <section
          id="trailer-theater"
          className={`relative isolate space-y-4 transition-all duration-500 ${
            lightsOut ? "z-[55] pt-11 sm:pt-0 sm:pl-12" : "z-20"
          }`}
        >
          <div
            className={`md-control-bar ${
              lightsOut
                ? "md-control-bar--vertical fixed top-2.5 left-1/2 z-[80] flex w-fit max-w-[calc(100vw-16px)] -translate-x-1/2 flex-row items-center justify-center gap-1 rounded-full border border-blue-400/35 bg-[#0b0e17]/95 px-2 py-1 shadow-[0_24px_70px_rgba(0,0,0,0.9)] backdrop-blur-2xl sm:top-1/2 sm:left-2.5 sm:z-[70] sm:w-10 sm:max-w-none sm:-translate-x-0 sm:-translate-y-1/2 sm:flex-col sm:justify-start sm:gap-2.5 sm:px-1 sm:py-2.5"
                : "sticky top-4 z-[60] flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#0e1118]/90 px-4 py-2.5 shadow-[0_16px_48px_rgba(0,0,0,0.75)] backdrop-blur-2xl"
            }`}
          >
            <div
              className={
                lightsOut
                  ? "flex flex-row items-center gap-1 border-r border-white/10 pr-1.5 sm:flex-col sm:gap-2 sm:border-r-0 sm:border-b sm:pr-0 sm:pb-2"
                  : "flex flex-wrap items-center gap-2.5"
              }
            >
              <span
                title="Theater View"
                className={`inline-flex items-center justify-center rounded-full border border-sky-400/35 bg-sky-500/20 font-semibold text-sky-200 ${
                  lightsOut
                    ? "h-6 w-6 sm:h-7 sm:w-7"
                    : "gap-1.5 px-3 py-1 text-xs"
                }`}
              >
                <Film className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
              </span>

              {!lightsOut && (
                <span className="font-display text-sm font-semibold text-[#f8fafc] sm:text-base">
                  {movie.title}
                </span>
              )}
            </div>

            <div
              className={
                lightsOut
                  ? "flex flex-row items-center gap-1 sm:flex-col sm:gap-2"
                  : "flex flex-wrap items-center gap-2"
              }
            >
              <div
                role="group"
                aria-label="Theater lighting mode"
                className={`inline-flex items-center rounded-full border border-white/15 bg-[#161922] shadow-inner ${
                  lightsOut
                    ? "flex-row gap-0.5 p-0.5 sm:flex-col sm:gap-1"
                    : "p-1"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setLightsOut(false)}
                  aria-pressed={!lightsOut}
                  aria-label="Lights On"
                  title="Lights On"
                  className={`inline-flex items-center justify-center rounded-full font-semibold transition-all duration-300 ${
                    lightsOut
                      ? "h-6 w-6 sm:h-7 sm:w-7"
                      : "gap-1.5 px-3 py-1.5 text-xs"
                  } ${
                    !lightsOut
                      ? "bg-amber-400/20 text-amber-200 ring-1 ring-amber-300/45 shadow-[0_0_16px_rgba(251,191,36,0.28)]"
                      : "text-[#94a3b8] hover:text-[#f8fafc]"
                  }`}
                >
                  <Sun className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
                  {!lightsOut && <span>Lights On</span>}
                </button>

                <button
                  type="button"
                  onClick={() => setLightsOut(true)}
                  aria-pressed={lightsOut}
                  aria-label="Lights Off"
                  title="Lights Off"
                  className={`inline-flex items-center justify-center rounded-full font-semibold transition-all duration-300 ${
                    lightsOut
                      ? "h-6 w-6 sm:h-7 sm:w-7"
                      : "gap-1.5 px-3 py-1.5 text-xs"
                  } ${
                    lightsOut
                      ? "bg-[#2563eb] text-white ring-1 ring-blue-300/45 shadow-[0_0_22px_rgba(37,99,235,0.55)]"
                      : "text-[#94a3b8] hover:text-[#f8fafc]"
                  }`}
                >
                  <Moon className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
                  {!lightsOut && <span>Lights Off</span>}
                </button>
              </div>

              {!lightsOut && (
                <button
                  type="button"
                  onClick={() => setCinematicMode((prev) => !prev)}
                  aria-pressed={cinematicMode}
                  aria-label="Cinematic Mode"
                  title="Cinematic Mode"
                  className={`inline-flex items-center justify-center rounded-full border font-semibold transition-all duration-300 gap-1.5 px-3.5 py-2 text-xs ${
                    cinematicMode
                      ? "border-sky-400/50 bg-sky-500/25 text-sky-100 shadow-[0_0_18px_rgba(56,189,248,0.25)]"
                      : "border-white/15 bg-[#161922] text-[#cbd5e1] hover:border-white/25"
                  }`}
                >
                  <Film className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
                  <span>Cinematic</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setExpandedPlayer((prev) => !prev)}
                aria-pressed={expandedPlayer}
                aria-label={
                  expandedPlayer ? "Default width" : "Expand player width"
                }
                title="Expand player width (E)"
                className={`inline-flex items-center justify-center rounded-full border font-semibold transition-all duration-300 ${
                  lightsOut
                    ? "h-6 w-6 sm:h-7 sm:w-7"
                    : "gap-1.5 px-3.5 py-2 text-xs"
                } ${
                  expandedPlayer
                    ? "border-violet-400/55 bg-violet-500/25 text-violet-100 shadow-[0_0_18px_rgba(167,139,250,0.28)]"
                    : "border-white/15 bg-[#161922] text-[#cbd5e1] hover:border-white/25 hover:text-white"
                }`}
              >
                <RectangleHorizontal className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
                {!lightsOut && (
                  <span>{expandedPlayer ? "Default" : "Expand"}</span>
                )}
              </button>

              <button
                type="button"
                onClick={handleFullscreen}
                aria-label={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                title="Fullscreen"
                className={`inline-flex items-center justify-center rounded-full border border-white/15 bg-[#161922] font-semibold text-[#f8fafc] transition hover:border-white/30 hover:bg-[#1f2430] ${
                  lightsOut
                    ? "h-6 w-6 sm:h-7 sm:w-7"
                    : "gap-1.5 px-3.5 py-2 text-xs"
                }`}
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
                ) : (
                  <Maximize2 className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
                )}
                {!lightsOut && (
                  <span className="hidden sm:inline">
                    {isFullscreen ? "Exit" : "Fullscreen"}
                  </span>
                )}
              </button>
            </div>
          </div>

          <div
            className={`relative w-full transition-all duration-500 ${
              expandedPlayer
                ? "rounded-3xl p-2 sm:p-3 lg:p-4"
                : cinematicMode
                  ? "rounded-3xl p-2.5 sm:p-4 lg:p-5"
                  : "rounded-2xl p-2 sm:p-3"
            } ${
              lightsOut
                ? "bg-transparent"
                : "border border-white/12 bg-gradient-to-br from-[#191d2b]/95 via-[#11141e]/95 to-[#1f182b]/95 shadow-[0_28px_90px_rgba(0,0,0,0.72)] backdrop-blur-xl"
            }`}
          >
            {!lightsOut && movie.poster_url && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-3xl"
              >
                <div
                  className="absolute -inset-12 scale-125 bg-cover bg-center opacity-40 blur-3xl saturate-150 transition-all duration-700"
                  style={{ backgroundImage: `url(${movie.poster_url})` }}
                />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_18%,rgba(251,191,36,0.16),transparent_45%),radial-gradient(circle_at_82%_82%,rgba(59,130,246,0.2),transparent_50%)]" />
              </div>
            )}

            {lightsOut && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-4 -z-10 rounded-3xl bg-[radial-gradient(ellipse_at_center,rgba(37,99,235,0.34),transparent_72%)] blur-2xl"
              />
            )}

            {cinematicMode && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] tracking-wider uppercase">
                <span
                  className={`font-semibold ${
                    lightsOut ? "text-blue-300" : "text-amber-200/90"
                  }`}
                >
                  {lightsOut
                    ? "Theater Mode · Lights Off"
                    : "Theater Mode · Lights On"}
                </span>
                <span className="text-[#94a3b8]">
                  High Definition · Sound On · {movie.release_year || "HD"}
                </span>
              </div>
            )}

            <div
              ref={(el) => {
                theaterStageRef.current = el;
                theaterSectionRef.current = el;
              }}
              style={stageFitStyle}
              className={`relative mx-auto w-full overflow-hidden border bg-black transition-all duration-500 [&:fullscreen]:h-screen [&:fullscreen]:w-screen [&:fullscreen]:max-w-none [&:fullscreen]:rounded-none [&:fullscreen]:border-0 ${
                cinematicMode ? "rounded-2xl" : "rounded-xl"
              } ${
                lightsOut
                  ? "border-blue-400/50 ring-1 ring-blue-400/35 shadow-[0_0_140px_rgba(37,99,235,0.32)]"
                  : "border-white/20 ring-1 ring-amber-200/15 shadow-[0_26px_80px_rgba(0,0,0,0.85)]"
              }`}
            >
              <div
                className={`relative w-full bg-[#050608] transition-all duration-500 ${
                  isFullscreen ? "h-full w-full" : "aspect-video"
                }`}
              >
                {activeSource === "youtube" ? (
                  useCustomPlayer ? (
                    <YouTubeStylePlayer
                      key={ytResolvedId}
                      videoId={ytResolvedId}
                      title={movie.title}
                      poster={movie.poster_url}
                      isFullscreen={isFullscreen}
                      onToggleFullscreen={handleFullscreen}
                      lightsOut={lightsOut}
                      onToggleLights={() => setLightsOut((v) => !v)}
                      cinematicMode={cinematicMode}
                      onToggleCinematic={() => setCinematicMode((v) => !v)}
                      onToast={(msg) =>
                        triggerPopup("Player Notice", msg, "info")
                      }
                      onFail={() => setYtApiFailed(true)}
                    />
                  ) : (
                    <iframe
                      ref={iframeRef}
                      key={ytEmbedUrl}
                      src={ytEmbedUrl}
                      title={`${movie.title} Official Trailer`}
                      onLoad={applyMaxQualityAndSound}
                      referrerPolicy="strict-origin-when-cross-origin"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                      allowFullScreen
                      className="h-full w-full border-0"
                    />
                  )
                ) : activeSource === "mp4" ? (
                  <video
                    ref={videoRef}
                    key={movie.trailer_url}
                    src={movie.trailer_url}
                    autoPlay
                    controls
                    playsInline
                    onLoadedMetadata={applyMaxQualityAndSound}
                    onError={() => setMp4Failed(true)}
                    className="h-full w-full object-contain"
                  />
                ) : !loading ? (
                  <div className="relative flex h-full w-full flex-col items-center justify-center gap-4 overflow-hidden bg-[#08090c] p-8 text-center">
                    {movie.poster_url && (
                      <div
                        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-25 blur-2xl"
                        style={{ backgroundImage: `url(${movie.poster_url})` }}
                      />
                    )}
                    <div className="relative flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[#f4f5f7]">
                      <Play className="ml-0.5 h-6 w-6 fill-current" />
                    </div>
                    <div className="relative max-w-md space-y-1">
                      <h3 className="text-base font-semibold text-[#f4f5f7]">
                        Watch {movie.title} Trailer
                      </h3>
                      <p className="text-xs text-[#b4b9c4]">
                        Trailer preview isn&apos;t available inline for this
                        title. Open it directly on YouTube.
                      </p>
                    </div>
                    <a
                      href={ytFallbackUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-cinema-primary relative inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs"
                    >
                      <Play className="h-3.5 w-3.5 fill-white" />
                      Watch on YouTube
                    </a>
                  </div>
                ) : (
                  <div className="skeleton h-full w-full" />
                )}
              </div>
            </div>

            {!lightsOut && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-xs text-[#cbd5e1] backdrop-blur-md">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-amber-300 shadow-[0_0_10px_rgba(252,211,77,0.85)]" />
                  <span className="font-medium text-[#f8fafc]">
                    Theater Mode · Lights On
                  </span>
                  <span className="text-[#94a3b8]">
                    · Wide stage with ambient poster lighting
                  </span>
                </div>
                <span className="text-[#94a3b8]">
                  Switch to{" "}
                  <strong className="text-[#f8fafc]">Lights Off</strong> to dim
                  the room
                </span>
              </div>
            )}

            <div className="mt-3 hidden flex-wrap items-center gap-x-4 gap-y-1.5 px-1 text-[11px] text-[#94a3b8] md:flex">
              <span className="font-semibold uppercase tracking-wider">
                Shortcuts
              </span>
              {[
                ["L", "Lights"],
                ["E", "Expand"],
                ["F", "Fullscreen"],
                ["T", "Trailer"],
                ["S", "Save"],
                ["C", "Compare"],
              ].map(([k, l]) => (
                <span key={k} className="inline-flex items-center gap-1.5">
                  <kbd className="md-kbd">{k}</kbd>
                  {l}
                </span>
              ))}
              <span className="inline-flex items-center gap-1.5">
                <kbd className="md-kbd">Esc</kbd>
                Exit lights-off
              </span>
            </div>
          </div>
        </section>

        <div
          className={`space-y-14 transition-opacity duration-500 ${
            lightsOut ? "pointer-events-none opacity-10" : "opacity-100"
          }`}
        >
          <section
            ref={dnaSectionRef}
            className="md-reveal grid scroll-mt-10 items-center gap-8 rounded-3xl border border-white/10 bg-gradient-to-br from-[#141720] via-[#12141c] to-[#0e1017] p-6 shadow-2xl lg:grid-cols-[270px_1fr] lg:p-8"
          >
            <div className="mx-auto flex w-52 shrink-0 items-center justify-center lg:mx-0 lg:w-full lg:self-center">
              <div className="aspect-[2/3] w-full overflow-hidden rounded-2xl border border-white/12 bg-black shadow-[0_20px_50px_rgba(0,0,0,0.75)]">
                <PosterArtwork
                  movie={movie}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
            <div className="space-y-6">
              {semanticDna && (
                <div className="space-y-5 rounded-2xl border border-white/10 bg-[#111520] p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
                    <h3 className="font-display text-base font-semibold text-[#eef1f6]">
                      Why You&apos;ll Like This
                    </h3>
                    {seedMovie && seedMovie.title !== movie.title && (
                      <p className="text-xs text-[#9aa3b5]">
                        Based on{" "}
                        <span className="font-medium text-[#d4dae6]">
                          {seedMovie.title}
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                    <div className="sm:w-44">
                      <div className="font-display text-4xl font-bold tracking-tight text-blue-400">
                        <CountUp
                          value={semanticDna.overall}
                          decimals={1}
                          suffix="%"
                        />
                      </div>
                      <p className="mt-1 text-xs font-medium text-[#d4dae6]">
                        {matchVerdict(semanticDna.overall)}
                      </p>
                      <p className="text-[11px] text-[#8892a4]">
                        Taste match score
                      </p>
                    </div>

                    <div className="grid w-full flex-1 gap-4 sm:grid-cols-3">
                      {[
                        {
                          label: "Story & Themes",
                          value: semanticDna.plotThemeScore,
                          bar: "bg-blue-600",
                          hint: "Plot & tone fit",
                        },
                        {
                          label: "Genre Match",
                          value: semanticDna.genreOverlap,
                          bar: "bg-emerald-500",
                          hint: "Shared storytelling style",
                        },
                        {
                          label: "Vibe & Details",
                          value: semanticDna.keywordDensity,
                          bar: "bg-amber-400",
                          hint: "Mood & story elements",
                        },
                      ].map((m) => (
                        <div key={m.label} className="space-y-1.5">
                          <div className="flex items-baseline justify-between text-xs">
                            <span className="font-medium text-[#cfd6e3]">
                              {m.label}
                            </span>
                            <span className="font-semibold text-[#eef1f6]">
                              <CountUp value={m.value} suffix="%" />
                            </span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                            <div
                              className={`h-full rounded-full ${m.bar}`}
                              style={{ width: `${m.value}%` }}
                            />
                          </div>
                          <p className="text-[11px] text-[#8892a4]">{m.hint}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 pt-3.5 text-xs text-[#9aa3b5]">
                    <span>
                      Strongest:{" "}
                      <strong className="font-semibold text-blue-400">
                        {semanticDna.strongest.label}
                      </strong>{" "}
                      ({semanticDna.strongest.value}%)
                    </span>
                    <span>
                      Common genres:{" "}
                      <strong className="font-semibold text-emerald-400">
                        {semanticDna.sharedGenres.length}
                      </strong>
                    </span>
                    <span>
                      Common themes:{" "}
                      <strong className="font-semibold text-amber-400">
                        {movie.matched_keywords?.length || 0}
                      </strong>
                    </span>
                    {seedMovie &&
                      seedMovie.title !== movie.title &&
                      semanticDna.sharedGenres.length > 0 && (
                        <span>
                          Shared:{" "}
                          <span className="text-[#d4dae6]">
                            {semanticDna.sharedGenres.join(", ")}
                          </span>
                        </span>
                      )}
                  </div>

                  {movie.matched_keywords?.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <span className="text-xs text-[#8892a4]">Themes:</span>
                      {movie.matched_keywords.map((kw) => (
                        <button
                          key={kw}
                          type="button"
                          onClick={() =>
                            navigate(`/vibe?q=${encodeURIComponent(kw)}`)
                          }
                          className="rounded-lg border border-white/10 bg-[#0d111a] px-2.5 py-1 text-xs text-[#cfd6e3] transition hover:bg-white/[0.06] hover:text-white"
                        >
                          #{kw}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                {(movie.director || castList.length > 0) && (
                  <div className="space-y-4 rounded-2xl border border-white/10 bg-[#111520] p-5 text-xs">
                    {movie.director && (
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-400">
                          Director
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[#eef1f6]">
                          {movie.director}
                        </p>
                      </div>
                    )}

                    {castList.length > 0 && (
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                          Cast
                        </p>
                        <p className="mt-1.5 text-[13px] leading-relaxed text-[#cfd6e3]">
                          {castList.join(", ")}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-3 rounded-2xl border border-white/10 bg-[#111520] p-5 text-xs">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                    Ratings &amp; Audience Score
                  </p>

                  <div className="space-y-2.5">
                    {[
                      ["IMDb Rating", movie.imdb_rating],
                      ["Audience Score", movie.vote_average],
                    ].map(([label, raw]) => {
                      const n = parseFloat(raw);
                      if (!Number.isFinite(n)) return null;
                      return (
                        <div key={label} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-[#cfd6e3]">{label}</span>
                            <span className="font-semibold text-[#eef1f6]">
                              {n.toFixed(1)}{" "}
                              <span className="font-normal text-[#8892a4]">
                                / 10
                              </span>
                            </span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full bg-amber-400"
                              style={{
                                width: `${Math.min(100, n * 10)}%`,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section
            id="similar-section"
            ref={similarSectionRef}
            className="md-reveal space-y-5 scroll-mt-10"
          >
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#f8fafc] sm:text-2xl">
                  More Like “{movie.title}”
                </h2>
                <p className="mt-0.5 text-xs text-[#94a3b8]">
                  Titles with a similar story, mood, and genre
                </p>
                {similarLoading ? (
                  <div className="mt-2 flex items-center gap-2 text-[11px] font-medium text-sky-300">
                    <span className="h-2 w-2 animate-ping rounded-full bg-sky-400" />
                    <span>Finding similar titles...</span>
                  </div>
                ) : (
                  similar.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-0.5 text-[#cbd5e1]">
                        {similar.length} titles
                      </span>
                      {avgMatch !== null && (
                        <span className="md-verdict rounded-full px-2.5 py-0.5 font-semibold">
                          Avg match {avgMatch}%
                        </span>
                      )}
                    </div>
                  )
                )}
              </div>

              <div className="flex flex-col items-end gap-1.5">
                <div className="flex items-center rounded-xl border border-white/12 bg-[#14151a] p-1 text-xs">
                  {[
                    { value: "pure_similarity", label: "Best Match" },
                    { value: "weighted_rating", label: "Top Rated" },
                    { value: "popularity_boost", label: "Trending" },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleFindSimilarSamePage(opt.value)}
                      className={`rounded-lg px-3 py-1.5 font-medium transition ${
                        similarMode === opt.value
                          ? "bg-[#2563eb] font-semibold text-white shadow-[0_0_18px_rgba(37,99,235,0.5)]"
                          : "text-[#94a3b8] hover:text-[#f8fafc]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <p className="max-w-xs text-right text-[11px] text-[#94a3b8]">
                  {MODE_HINTS[similarMode]}
                </p>
              </div>
            </div>

            {similarLoading ? (
              <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 sm:gap-6">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div key={i} className="skeleton aspect-[2/3] rounded-xl" />
                ))}
              </div>
            ) : similar.length > 0 ? (
              <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 sm:gap-6">
                {similar.map((item, idx) => (
                  <MovieCard
                    key={`${item.index}-${item.title}`}
                    movie={item}
                    seedMovie={movie}
                    index={idx}
                    showTrailerAction
                  />
                ))}
              </div>
            ) : (
              <div className="cinema-card rounded-2xl p-8 text-center text-xs text-[#94a3b8]">
                No similar titles found for this movie.
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
