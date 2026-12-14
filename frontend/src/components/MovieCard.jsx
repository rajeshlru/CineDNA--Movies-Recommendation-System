import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Star,
  Bookmark,
  BookmarkCheck,
  Play,
  Info,
  X,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useMovieContext } from "../context/MovieContext";
import PosterArtwork from "./PosterArtwork";

/* ------------------------------------------------------------------ */
/* Genre accent hues                                                  */
/* ------------------------------------------------------------------ */

const GENRE_HUES = {
  action: 16,
  adventure: 152,
  animation: 174,
  comedy: 44,
  crime: 214,
  documentary: 92,
  drama: 268,
  family: 122,
  fantasy: 292,
  history: 32,
  horror: 352,
  music: 318,
  mystery: 242,
  romance: 338,
  "sci-fi": 196,
  "science fiction": 196,
  thriller: 224,
  war: 6,
  western: 28,
};

function getHue(movie) {
  for (const g of movie.genres || []) {
    const h = GENRE_HUES[String(g).toLowerCase()];
    if (h !== undefined) return h;
  }
  let hash = 0;
  for (const ch of movie.title || "") {
    hash = (hash * 31 + ch.charCodeAt(0)) % 360;
  }
  return hash;
}

const CARD_FX_ID = "movie-card-fx-v9";
const CARD_FX_CSS = `
@keyframes mc-shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}
@keyframes mc-pop {
  0% { transform: scale(1); }
  45% { transform: scale(1.25); }
  100% { transform: scale(1); }
}
@keyframes mc-pulse-dot {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.4; transform: scale(0.82); }
}

.mc-stage {
  perspective: 1100px;
}

.mc-tilt {
  transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg));
  transform-style: preserve-3d;
  transition: transform 420ms cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
}

.mc-tilt.mc-live {
  transition: transform 75ms linear;
}

.mc-skeleton {
  background: linear-gradient(
    105deg,
    #0e1017 22%,
    hsl(var(--h) 42% 20% / 0.42) 50%,
    #0e1017 78%
  );
  background-size: 200% 100%;
  animation: mc-shimmer 1.8s linear infinite;
}

/* Whole-card popup zoom */
.mc-card-pop {
  transform: scale(1);
  transition: transform 460ms cubic-bezier(0.2, 1.32, 0.4, 1);
  will-change: transform;
}

.group:hover .mc-card-pop,
.group:focus-within .mc-card-pop {
  transform: scale(1.06);
}

/* Soft background light glow behind card on hover */
.mc-bg-glow {
  position: absolute;
  inset: -14px;
  border-radius: 1.5rem;
  background: radial-gradient(
    circle at 50% 45%,
    hsl(var(--h) 92% 60% / 0.28) 0%,
    hsl(var(--h) 85% 52% / 0.12) 48%,
    transparent 74%
  );
  filter: blur(22px);
  opacity: 0;
  transform: scale(0.92);
  transition:
    opacity 380ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 460ms cubic-bezier(0.2, 1.32, 0.4, 1);
  pointer-events: none;
  z-index: -1;
}

.group:hover .mc-bg-glow,
.group:focus-within .mc-bg-glow {
  opacity: 1;
  transform: scale(1.05);
}

/* Gradient rim highlight */
.mc-rim {
  position: relative;
  border-radius: 1rem;
  background: linear-gradient(
    145deg,
    rgba(255, 255, 255, 0.22),
    hsl(var(--h) 85% 65% / 0.12) 45%,
    rgba(255, 255, 255, 0.05) 100%
  );
  padding: 1px;
  box-shadow: 0 16px 34px -14px rgba(0, 0, 0, 0.88);
  transition:
    box-shadow 400ms cubic-bezier(0.22, 1, 0.36, 1),
    background 400ms ease;
}

.group:hover .mc-rim,
.group:focus-within .mc-rim {
  background: linear-gradient(
    145deg,
    rgba(255, 255, 255, 0.42),
    hsl(var(--h) 90% 66% / 0.48) 50%,
    rgba(255, 255, 255, 0.14) 100%
  );
  box-shadow:
    0 24px 48px -14px rgba(0, 0, 0, 0.96),
    0 0 24px -8px hsl(var(--h) 90% 60% / 0.28);
}

.mc-sheet-items > * {
  opacity: 0;
  transform: translateY(10px);
  transition:
    opacity 240ms ease,
    transform 340ms cubic-bezier(0.22, 1, 0.36, 1);
}

.group:hover .mc-sheet-items > *,
.group:focus-within .mc-sheet-items > * {
  opacity: 1;
  transform: translateY(0);
}

.group:hover .mc-sheet-items > *:nth-child(1) { transition-delay: 20ms; }
.group:hover .mc-sheet-items > *:nth-child(2) { transition-delay: 55ms; }
.group:hover .mc-sheet-items > *:nth-child(3) { transition-delay: 95ms; }
.group:hover .mc-sheet-items > *:nth-child(4) { transition-delay: 135ms; }

.mc-genre-pill {
  border: 1px solid hsl(var(--h) 85% 72% / 0.3);
  background: hsl(var(--h) 78% 55% / 0.16);
  color: hsl(var(--h) 96% 89%);
}

.mc-accent-text {
  color: hsl(var(--h) 92% 72%);
}

.mc-accent-bar {
  background: linear-gradient(
    90deg,
    hsl(var(--h) 92% 60%),
    hsl(calc(var(--h) + 34) 92% 68%)
  );
}

.mc-title-underline {
  position: relative;
}

.mc-title-underline::after {
  content: "";
  position: absolute;
  left: 0;
  bottom: -2px;
  width: 100%;
  height: 1.5px;
  border-radius: 999px;
  background: hsl(var(--h) 92% 66%);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 340ms cubic-bezier(0.22, 1, 0.36, 1);
}

.group:hover .mc-title-underline::after {
  transform: scaleX(1);
}

.group:hover .mc-title {
  text-overflow: clip;
}

.mc-marq {
  display: inline-block;
  transition: transform 2.2s linear;
}

.group:hover .mc-marq {
  transform: translateX(calc(var(--shift, 0px) * -1));
  transition-delay: 350ms;
}

.mc-video {
  opacity: 0;
  transition: opacity 450ms ease;
}

.mc-video.mc-on {
  opacity: 1;
}

.mc-popping {
  animation: mc-pop 360ms cubic-bezier(0.22, 1, 0.36, 1);
}

@media (prefers-reduced-motion: reduce) {
  .mc-tilt,
  .mc-tilt.mc-live,
  .mc-card-pop,
  .mc-bg-glow,
  .mc-rim {
    transform: none !important;
    transition: none !important;
  }
  .mc-skeleton,
  .mc-popping {
    animation: none !important;
  }
  .mc-sheet-items > *,
  .mc-marq,
  .mc-title-underline::after {
    transition: none !important;
  }
  .mc-sheet-items > * {
    opacity: 1;
    transform: none;
  }
  .group:hover .mc-marq {
    transform: none;
  }
}
`;

function useCardStyles() {
  useEffect(() => {
    if (document.getElementById(CARD_FX_ID)) return;
    const style = document.createElement("style");
    style.id = CARD_FX_ID;
    style.textContent = CARD_FX_CSS;
    document.head.appendChild(style);
  }, []);
}

/* ------------------------------------------------------------------ */
/* Circular Match Score Ring                                          */
/* ------------------------------------------------------------------ */

function MatchRing({ value }) {
  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(Number(value) || 0, 100));
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <span
      className="relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#090b10]/85 shadow-lg ring-1 ring-white/15 backdrop-blur-md"
      title={`${clamped}% match`}
    >
      <svg viewBox="0 0 36 36" className="h-9 w-9 -rotate-90">
        <circle
          cx="18"
          cy="18"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="2.75"
        />
        <circle
          cx="18"
          cy="18"
          r={radius}
          fill="none"
          strokeWidth="2.75"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{
            stroke: "hsl(var(--h) 92% 64%)",
            transition:
              "stroke-dashoffset 700ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        />
      </svg>
      <span className="absolute text-[10px] font-extrabold tracking-tight text-white">
        {clamped}
        <span className="mc-accent-text text-[7.5px] font-bold">%</span>
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* MovieCard Component                                                */
/* ------------------------------------------------------------------ */

export default function MovieCard({
  movie,
  seedMovie = null,
  index = 0,
  showTrailerAction = false,
  onRemove = null,
  removeLabel = null,
  draggable = false,
  onDragStart = null,
  footerBadge = null,
}) {
  const navigate = useNavigate();
  const { isSaved, toggleWatchlist } = useMovieContext();

  const saved = isSaved(movie.title);

  const tiltRef = useRef(null);
  const titleRef = useRef(null);
  const videoRef = useRef(null);
  const previewTimer = useRef(null);

  const [previewing, setPreviewing] = useState(false);
  const [videoOn, setVideoOn] = useState(false);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [popKey, setPopKey] = useState(0);

  useCardStyles();

  const hue = getHue(movie);
  const hasPreviewClip = Boolean(movie.trailer_url);
  const rawRating = movie.imdb_rating || movie.vote_average;
  const rating =
    typeof rawRating === "number" ? rawRating.toFixed(1) : rawRating;
  const hasMatch = movie.similarity_score > 0 && movie.similarity_score < 100;
  const isTopPick = hasMatch && movie.similarity_score >= 90;

  useEffect(() => {
    return () => clearTimeout(previewTimer.current);
  }, []);

  const openDetails = () => {
    navigate(`/movie/${encodeURIComponent(movie.title)}`, {
      state: { movie, seedMovie },
    });
  };

  const openTrailerPage = () => {
    navigate(`/movie/${encodeURIComponent(movie.title)}`, {
      state: { movie, seedMovie, scrollToTrailer: true },
    });
  };

  const handleSaveClick = (e) => {
    e.stopPropagation();
    toggleWatchlist(movie);
    if (!saved) {
      setPopKey((k) => k + 1);
    }
  };

  const handleToggleMute = (e) => {
    e.stopPropagation();
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
    }
  };

  const handleTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid || !vid.duration) return;
    setProgress(Math.min(100, (vid.currentTime / vid.duration) * 100));
  };

  const handleMove = (e) => {
    const el = tiltRef.current;
    if (!el || e.pointerType === "touch") return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    el.classList.add("mc-live");
    el.style.setProperty("--ry", `${((px - 0.5) * 9).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${((0.5 - py) * 9).toFixed(2)}deg`);
  };

  const handleEnter = (e) => {
    if (e.pointerType === "touch") return;

    const titleEl = titleRef.current;
    if (titleEl && titleEl.parentElement) {
      const shift = Math.max(
        0,
        titleEl.scrollWidth - titleEl.parentElement.clientWidth,
      );
      titleEl.style.setProperty("--shift", `${shift}px`);
    }

    if (hasPreviewClip) {
      clearTimeout(previewTimer.current);
      previewTimer.current = setTimeout(() => {
        setPreviewing(true);
      }, 600);
    }
  };

  const handleLeave = () => {
    const el = tiltRef.current;
    if (el) {
      el.classList.remove("mc-live");
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
    }
    clearTimeout(previewTimer.current);
    setPreviewing(false);
    setVideoOn(false);
    setProgress(0);
    setMuted(true);
  };

  const contextHint =
    seedMovie?.title && hasMatch
      ? `${Math.round(movie.similarity_score)}% match with ${seedMovie.title}`
      : hasMatch
        ? `${Math.round(movie.similarity_score)}% taste match`
        : null;

  return (
    <article
      draggable={draggable}
      onDragStart={onDragStart ? (e) => onDragStart(e, movie) : undefined}
      onPointerEnter={handleEnter}
      onPointerLeave={handleLeave}
      style={{
        animationDelay: `${Math.min(index * 30, 300)}ms`,
        "--h": hue,
      }}
      className="animate-card-in group relative flex h-full flex-col"
    >
      {/* Background light glow on card hover */}
      <div aria-hidden="true" className="mc-bg-glow" />

      {/* Whole-card popup zoom wrapper */}
      <div className="mc-card-pop relative flex h-full flex-col">
        <div className="mc-stage relative">
          <div
            ref={tiltRef}
            onPointerMove={handleMove}
            className="mc-tilt relative"
          >
            {/* Gradient Rim Wrapper */}
            <div className="mc-rim">
              {/* Poster Container */}
              <div
                onClick={openDetails}
                className="relative aspect-[2/3] w-full cursor-pointer overflow-hidden rounded-[15px] bg-[#11131a]"
              >
                {/* Loading shimmer */}
                <div
                  aria-hidden="true"
                  className="mc-skeleton absolute inset-0"
                />

                {/* Movie Poster */}
                <PosterArtwork
                  movie={movie}
                  className="relative h-full w-full object-cover"
                />

                {/* Hover trailer preview clip */}
                {previewing && hasPreviewClip && (
                  <video
                    ref={videoRef}
                    src={movie.trailer_url}
                    muted={muted}
                    loop
                    autoPlay
                    playsInline
                    onTimeUpdate={handleTimeUpdate}
                    onPlaying={() => setVideoOn(true)}
                    onError={() => setPreviewing(false)}
                    className={`mc-video absolute inset-0 h-full w-full object-cover ${
                      videoOn ? "mc-on" : ""
                    }`}
                  />
                )}

                {/* Base vignette */}
                <div className="pointer-events-none absolute inset-0 z-[3] bg-gradient-to-t from-[#07090e]/90 via-black/10 via-50% to-[#07090e]/45 transition-opacity duration-300 group-hover:opacity-40" />

                {/* Top Row: Match Score & Rating / Remove */}
                <div className="absolute inset-x-2.5 top-2.5 z-20 flex items-start justify-between gap-2">
                  {hasMatch ? (
                    <MatchRing value={Math.round(movie.similarity_score)} />
                  ) : (
                    <span />
                  )}

                  {onRemove ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemove(movie.title);
                      }}
                      aria-label={removeLabel || `Remove ${movie.title}`}
                      title={removeLabel || `Remove ${movie.title}`}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-[#090b10]/85 text-white/85 backdrop-blur-md transition duration-200 hover:bg-rose-600 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    rating && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/30 bg-[#090b10]/85 px-2.5 py-1 text-[11px] font-bold text-amber-200 shadow-md backdrop-blur-md transition duration-200 group-hover:border-amber-300/50">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {rating}
                      </span>
                    )
                  )}
                </div>

                {/* Bottom-Left Status Pill & Audio Control during Preview */}
                {videoOn ? (
                  <div className="absolute inset-x-3 bottom-3 z-20 flex items-center justify-between gap-2 transition-opacity duration-200 group-hover:opacity-95">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#090b10]/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-md">
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-rose-500"
                        style={{
                          animation: "mc-pulse-dot 1.3s ease-in-out infinite",
                        }}
                      />
                      Preview
                    </span>

                    <button
                      type="button"
                      onClick={handleToggleMute}
                      aria-label={muted ? "Unmute preview" : "Mute preview"}
                      title={muted ? "Unmute preview" : "Mute preview"}
                      className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-[#090b10]/85 text-white/90 backdrop-blur-md transition hover:bg-white/20"
                    >
                      {muted ? (
                        <VolumeX className="h-3.5 w-3.5" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                ) : (
                  isTopPick && (
                    <span
                      style={{
                        backgroundColor: "hsl(var(--h) 92% 62%)",
                      }}
                      className="absolute bottom-3 left-3 z-20 inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#090b10] shadow-md transition-all duration-200 group-hover:translate-y-1 group-hover:opacity-0"
                    >
                      Top Pick
                    </span>
                  )
                )}

                {/* Hover Action & Info Sheet */}
                <div
                  className={`pointer-events-none absolute inset-0 z-10 flex flex-col justify-end p-3.5 opacity-0 transition-opacity duration-250 ease-out group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 ${
                    videoOn
                      ? "bg-gradient-to-t from-[#07090e]/95 via-[#07090e]/70 to-transparent"
                      : "bg-gradient-to-t from-[#07090e] via-[#090d16]/92 via-62% to-transparent backdrop-blur-[1.5px]"
                  }`}
                >
                  <div className="mc-sheet-items space-y-2 pb-3">
                    {/* Title & Meta Pills */}
                    <div>
                      <h4 className="line-clamp-2 text-[15px] font-extrabold leading-snug tracking-tight text-white drop-shadow-sm">
                        {movie.title}
                      </h4>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10.5px] font-semibold text-white/80">
                        {movie.release_year && (
                          <span className="rounded-md border border-white/10 bg-white/10 px-1.5 py-0.5 text-white/90">
                            {movie.release_year}
                          </span>
                        )}
                        {movie.genres?.slice(0, 2).map((genre) => (
                          <span
                            key={genre}
                            className="mc-genre-pill rounded-md px-1.5 py-0.5"
                          >
                            {genre}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Contextual match line */}
                    {contextHint && (
                      <p className="mc-accent-text truncate text-[11px] font-semibold">
                        {contextHint}
                      </p>
                    )}

                    {/* Short Synopsis */}
                    <p className="line-clamp-3 text-[11.5px] leading-relaxed text-white/75">
                      {movie.overview ||
                        "Explore cast, official trailer, and similar titles."}
                    </p>

                    {/* Primary & Quick Actions */}
                    <div className="flex items-center gap-1.5 pt-0.5">
                      {showTrailerAction ? (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openTrailerPage();
                            }}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-2 text-[11.5px] font-bold text-[#090b10] shadow-sm transition duration-150 hover:bg-white/90 active:scale-[0.98]"
                          >
                            <Play className="h-3.5 w-3.5 fill-current" />
                            <span>Trailer</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openDetails();
                            }}
                            title="Movie Details"
                            aria-label={`Details for ${movie.title}`}
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white backdrop-blur-md transition duration-150 hover:bg-white/20 active:scale-[0.98]"
                          >
                            <Info className="h-3.5 w-3.5" />
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openDetails();
                          }}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-2 text-[11.5px] font-bold text-[#090b10] shadow-sm transition duration-150 hover:bg-white/90 active:scale-[0.98]"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" />
                          <span>Explore</span>
                        </button>
                      )}

                      {/* Watchlist Toggle */}
                      <button
                        type="button"
                        onClick={handleSaveClick}
                        title={
                          saved ? "Remove from Watchlist" : "Add to Watchlist"
                        }
                        aria-label={
                          saved ? "Remove from Watchlist" : "Add to Watchlist"
                        }
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border backdrop-blur-md transition duration-150 active:scale-[0.98] ${
                          saved
                            ? "border-emerald-400/50 bg-emerald-500/25 text-emerald-300"
                            : "border-white/15 bg-white/10 text-white hover:bg-white/20"
                        }`}
                      >
                        <span
                          key={popKey}
                          className={
                            popKey > 0
                              ? "mc-popping inline-flex"
                              : "inline-flex"
                          }
                        >
                          {saved ? (
                            <BookmarkCheck className="h-3.5 w-3.5" />
                          ) : (
                            <Bookmark className="h-3.5 w-3.5" />
                          )}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Thin preview playback bar at bottom edge */}
                {videoOn && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[2.5px] bg-white/15">
                    <div
                      className="mc-accent-bar h-full transition-[width] duration-150"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Card Footer Metadata */}
        <div className="mt-2.5 flex flex-1 flex-col justify-between gap-1.5 px-0.5">
          <div>
            <h3
              onClick={openDetails}
              className="mc-title mc-title-underline inline-block max-w-full cursor-pointer truncate text-[13.5px] font-bold tracking-tight text-[#f4f5f7] transition-colors duration-200 group-hover:text-white"
            >
              <span ref={titleRef} className="mc-marq">
                {movie.title}
              </span>
            </h3>
            <p className="mt-0.5 truncate text-[11.5px] font-medium text-[#9499a8] transition-colors duration-200 group-hover:text-[#c2c7d4]">
              {[movie.release_year, movie.genres?.slice(0, 2).join(" · ")]
                .filter(Boolean)
                .join(" • ") || "Feature Film"}
            </p>
          </div>

          {/* Footer Badge & Mobile Quick Actions */}
          <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px] text-[#9499a8]">
            <div className="flex items-center gap-2">
              {footerBadge ||
                (hasMatch && (
                  <span className="mc-accent-text font-semibold">
                    {movie.similarity_score}% Match
                  </span>
                ))}
            </div>

            <div className="flex items-center gap-1 md:hidden">
              <button
                type="button"
                onClick={handleSaveClick}
                aria-label={
                  saved ? "Remove from Watchlist" : "Add to Watchlist"
                }
                className="rounded-lg p-1.5 text-[#c2c7d4] transition hover:bg-white/10 active:scale-95"
              >
                {saved ? (
                  <BookmarkCheck className="h-4 w-4 text-emerald-400" />
                ) : (
                  <Bookmark className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
