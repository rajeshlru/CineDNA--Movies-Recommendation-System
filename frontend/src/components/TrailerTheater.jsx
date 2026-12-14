import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  X,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Tv,
  Film,
  ExternalLink,
  Maximize2,
  Lightbulb,
  LightbulbOff,
  Link2,
  ArrowUpRight,
  Sparkles,
  Star,
} from "lucide-react";
import { fetchMovieDetails } from "../api/movieApi";
import { useMovieContext } from "../context/MovieContext";

function postYtCommand(iframe, func, args = []) {
  if (!iframe?.contentWindow) return;
  iframe.contentWindow.postMessage(
    JSON.stringify({ event: "command", func, args }),
    "*",
  );
}

/* Visual-only styles (keyframes, slider look, glow). No logic. */
const THEATER_FX_CSS = `
@keyframes th-aura-drift {
  0%   { transform: translate(-50%, -50%) scale(1)    rotate(0deg); }
  50%  { transform: translate(-48%, -52%) scale(1.08) rotate(3deg); }
  100% { transform: translate(-50%, -50%) scale(1)    rotate(0deg); }
}
@keyframes th-border-spin { to { transform: rotate(360deg); } }
@keyframes th-bar-slide {
  0%   { transform: translateX(-100%); }
  100% { transform: translateX(260%); }
}
@keyframes th-rise {
  0%   { opacity: 0; transform: translateY(12px); }
  100% { opacity: 1; transform: translateY(0); }
}
@keyframes th-ring {
  0%   { transform: scale(.85); opacity: .7; }
  100% { transform: scale(1.7); opacity: 0; }
}
.th-aura { animation: th-aura-drift 18s ease-in-out infinite; }
.th-rise { animation: th-rise 600ms cubic-bezier(.2,.8,.2,1) both; }
.th-frame { position: relative; border-radius: 28px; padding: 1.5px; overflow: hidden; }
.th-frame-glow::before {
  content: ""; position: absolute; left: 50%; top: 50%;
  width: 220%; aspect-ratio: 1; translate: -50% -50%;
  background: conic-gradient(from 0deg, transparent 0 62%, rgba(56,189,248,.85) 74%, rgba(129,140,248,.85) 86%, transparent 100%);
  animation: th-border-spin 7s linear infinite;
}
.th-loader-bar { animation: th-bar-slide 1.3s cubic-bezier(.4,0,.2,1) infinite; }
.th-ring { animation: th-ring 2.2s ease-out infinite; }
.th-btn { transition: transform 250ms cubic-bezier(.2,.8,.2,1), background-color 250ms, border-color 250ms, box-shadow 250ms; }
.th-btn:hover { transform: translateY(-1px); }
.th-btn:active { transform: scale(.94); }
.th-range {
  -webkit-appearance: none; appearance: none; height: 6px; border-radius: 999px; outline: none;
  background: linear-gradient(90deg, #38bdf8 0%, #818cf8 var(--p, 0%), rgba(255,255,255,.18) var(--p, 0%));
}
.th-range::-webkit-slider-thumb {
  -webkit-appearance: none; appearance: none; width: 14px; height: 14px; border-radius: 999px;
  background: #fff; box-shadow: 0 0 0 4px rgba(56,189,248,.25), 0 2px 8px rgba(0,0,0,.6);
  transition: transform 150ms;
}
.th-range::-webkit-slider-thumb:hover { transform: scale(1.25); }
.th-range::-moz-range-thumb {
  width: 14px; height: 14px; border: 0; border-radius: 999px; background: #fff;
  box-shadow: 0 0 0 4px rgba(56,189,248,.25), 0 2px 8px rgba(0,0,0,.6);
}
.th-grain {
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='.55'/></svg>");
  mix-blend-mode: overlay; opacity: .08;
}
@media (prefers-reduced-motion: reduce) {
  .th-aura, .th-rise, .th-loader-bar, .th-ring, .th-frame-glow::before { animation: none !important; }
  .th-btn, .th-btn:hover, .th-btn:active { transition: none !important; transform: none !important; }
}
`;

function TrailerTheaterContent({ activeTrailer, closeTrailer }) {
  const navigate = useNavigate();
  const { pushToast } = useMovieContext();

  const hasInitialMedia =
    Boolean(activeTrailer.youtube_video_id) ||
    Boolean(activeTrailer.youtube_embed_url) ||
    Boolean(activeTrailer.trailer_url);

  const [details, setDetails] = useState(activeTrailer);
  const [loading, setLoading] = useState(!hasInitialMedia);
  const [playerReady, setPlayerReady] = useState(false);
  const [playerMode, setPlayerMode] = useState("auto");
  const [mp4Failed, setMp4Failed] = useState(false);
  const [lightsOut, setLightsOut] = useState(false);
  const [muted, setMuted] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [volume, setVolume] = useState(85);

  const stageRef = useRef(null);
  const iframeRef = useRef(null);
  const videoRef = useRef(null);

  useEffect(() => {
    if (hasInitialMedia || !activeTrailer?.title) return;
    let cancelled = false;
    fetchMovieDetails(activeTrailer.title)
      .then((res) => {
        if (!cancelled) setDetails({ ...activeTrailer, ...res });
      })
      .catch(() => {
        if (!cancelled) setDetails(activeTrailer);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeTrailer, hasInitialMedia]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        if (lightsOut) {
          setLightsOut(false);
        } else {
          closeTrailer();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightsOut, closeTrailer]);

  const movie = details || activeTrailer;

  const ytVideoId = movie.youtube_video_id;
  const ytEmbedUrl = ytVideoId
    ? `https://www.youtube-nocookie.com/embed/${ytVideoId}?autoplay=1&mute=0&enablejsapi=1&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&hd=1&quality=highres&vq=hd4320`
    : movie.youtube_embed_url
      ? `${movie.youtube_embed_url.replace(
          "www.youtube.com",
          "www.youtube-nocookie.com",
        )}${
          movie.youtube_embed_url.includes("?") ? "&" : "?"
        }autoplay=1&enablejsapi=1&hd=1&quality=highres&vq=hd4320`
      : null;

  const hasMp4 = Boolean(movie.trailer_url && !mp4Failed);
  const hasYt = Boolean(ytEmbedUrl);

  const activeSource =
    playerMode === "mp4" && hasMp4
      ? "mp4"
      : playerMode === "youtube" && hasYt
        ? "youtube"
        : hasYt
          ? "youtube"
          : hasMp4
            ? "mp4"
            : "none";

  const ytFallbackUrl =
    movie.youtube_trailer_search ||
    `https://www.youtube.com/results?search_query=${encodeURIComponent(
      `${movie.title} ${movie.release_year || ""} official trailer`,
    )}`;

  const togglePlay = () => {
    if (activeSource === "youtube") {
      postYtCommand(iframeRef.current, playing ? "pauseVideo" : "playVideo");
      setPlaying((p) => !p);
    } else if (activeSource === "mp4" && videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play().catch(() => {});
        setPlaying(true);
      } else {
        videoRef.current.pause();
        setPlaying(false);
      }
    }
  };

  const toggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (activeSource === "youtube") {
      postYtCommand(iframeRef.current, nextMuted ? "mute" : "unMute");
      if (!nextMuted) postYtCommand(iframeRef.current, "setVolume", [volume]);
    } else if (activeSource === "mp4" && videoRef.current) {
      videoRef.current.muted = nextMuted;
      if (!nextMuted) videoRef.current.volume = volume / 100;
    }
  };

  const handleVolumeChange = (nextVol) => {
    const clamped = Math.max(0, Math.min(100, Number(nextVol)));
    setVolume(clamped);
    const shouldMute = clamped === 0;
    setMuted(shouldMute);
    if (activeSource === "youtube") {
      postYtCommand(iframeRef.current, shouldMute ? "mute" : "unMute");
      postYtCommand(iframeRef.current, "setVolume", [clamped]);
    } else if (activeSource === "mp4" && videoRef.current) {
      videoRef.current.muted = shouldMute;
      videoRef.current.volume = clamped / 100;
    }
  };

  const handleFullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      el.requestFullscreen?.().catch(() => {});
    }
  };

  const handleCopyLink = () => {
    const shareUrl = `${window.location.origin}/movie/${encodeURIComponent(movie.title)}`;
    navigator.clipboard
      ?.writeText(shareUrl)
      .then(() => pushToast("Movie link copied"))
      .catch(() => pushToast("Could not copy link"));
  };

  const ratingValue = movie.imdb_rating || movie.vote_average;
  const volumePercent = muted ? 0 : volume;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${movie.title} Trailer Theater`}
      onClick={() => (lightsOut ? setLightsOut(false) : closeTrailer())}
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-3 transition-all duration-700 sm:p-6 ${
        lightsOut
          ? "bg-black/[0.99] backdrop-blur-3xl"
          : "bg-[#050608]/88 backdrop-blur-2xl"
      }`}
    >
      <style>{THEATER_FX_CSS}</style>

      {/* Ambient Poster Backlight Aura */}
      {movie.poster_url && !lightsOut && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden opacity-40"
        >
          <div
            className="th-aura absolute left-1/2 top-1/2 h-[80vh] w-[90vw] rounded-full bg-cover bg-center blur-[130px] saturate-[1.8]"
            style={{ backgroundImage: `url(${movie.poster_url})` }}
          />
        </div>
      )}

      {/* Vignette + grain over the whole theater */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(110% 85% at 50% 45%, transparent 50%, rgba(0,0,0,0.65) 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="th-grain pointer-events-none absolute inset-0"
      />

      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in relative w-full max-w-6xl space-y-4"
      >
        {/* Floating Glass Cinema Header */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.09] to-[#121318]/70 px-4 py-3 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.9)] backdrop-blur-2xl transition-opacity duration-500 sm:px-5 ${
            lightsOut ? "opacity-15 hover:opacity-100" : "opacity-100"
          }`}
        >
          <div className="flex min-w-0 items-center gap-3.5">
            {movie.poster_url && (
              <img
                src={movie.poster_url}
                alt=""
                className="hidden h-12 w-9 shrink-0 rounded-lg border border-white/20 object-cover shadow-[0_8px_20px_-4px_rgba(0,0,0,0.8)] sm:block"
              />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/40 bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-300 shadow-[0_0_18px_-4px_rgba(56,189,248,0.7)]">
                  <Sparkles className="h-2.5 w-2.5" />
                  Theater
                </span>
                <h2 className="truncate font-display text-lg font-extrabold tracking-tight text-white sm:text-2xl">
                  {movie.title}
                </h2>
                {movie.release_year && (
                  <span className="rounded-md border border-white/10 bg-white/10 px-2 py-0.5 text-xs font-medium text-white/80">
                    {movie.release_year}
                  </span>
                )}
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 truncate text-xs text-white/65">
                {ratingValue ? (
                  <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/35 bg-amber-400/15 px-1.5 py-0.5 text-[11px] font-bold text-amber-200">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    {ratingValue}
                  </span>
                ) : null}
                <span className="truncate">
                  {[movie.genres?.slice(0, 3).join(" · "), movie.runtime]
                    .filter(Boolean)
                    .join("  ·  ")}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLightsOut((v) => !v)}
              className={`th-btn inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold focus-visible:ring-2 focus-visible:ring-sky-300/70 ${
                lightsOut
                  ? "border-sky-400/50 bg-sky-500/25 text-sky-100 shadow-[0_0_24px_-4px_rgba(56,189,248,0.6)]"
                  : "border-white/15 bg-white/[0.07] text-white/85 hover:border-white/30 hover:bg-white/15"
              }`}
            >
              {lightsOut ? (
                <>
                  <Lightbulb className="h-3.5 w-3.5 text-amber-300" />
                  Restore Lights
                </>
              ) : (
                <>
                  <LightbulbOff className="h-3.5 w-3.5" />
                  Lights Out
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              aria-label="Copy movie link"
              className="th-btn hidden items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-3.5 py-1.5 text-xs font-semibold text-white/85 hover:border-white/30 hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-sky-300/70 sm:inline-flex"
            >
              <Link2 className="h-3.5 w-3.5" />
              Share
            </button>

            <button
              type="button"
              onClick={() => {
                closeTrailer();
                navigate(`/movie/${encodeURIComponent(movie.title)}`, {
                  state: { movie },
                });
              }}
              className="th-btn hidden items-center gap-1 rounded-full border border-white/15 bg-white/[0.07] px-3.5 py-1.5 text-xs font-semibold text-white/85 hover:border-white/30 hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-sky-300/70 sm:inline-flex"
            >
              Full Details
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={closeTrailer}
              aria-label="Close trailer"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/90 transition duration-300 hover:rotate-90 hover:border-rose-400/50 hover:bg-rose-500/25 hover:text-white focus-visible:ring-2 focus-visible:ring-rose-300/70"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 16:9 Cinema Screen Frame (animated light-edge border) */}
        <div
          className={`th-frame ${
            lightsOut ? "th-frame-glow" : ""
          } transition-all duration-700 ${
            lightsOut
              ? "bg-sky-400/20 shadow-[0_0_140px_rgba(56,189,248,0.22)]"
              : "bg-white/15 shadow-[0_40px_110px_-10px_rgba(0,0,0,0.98)]"
          }`}
        >
          <div
            ref={stageRef}
            className="relative overflow-hidden rounded-[26.5px] bg-black"
          >
            <div className="relative aspect-video w-full bg-[#06070a]">
              {/* Poster-backed cinematic loading overlay */}
              {(loading || (activeSource !== "none" && !playerReady)) && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-5 overflow-hidden bg-[#06070a] p-6 text-center">
                  {movie.poster_url && (
                    <div
                      className="pointer-events-none absolute inset-0 scale-110 bg-cover bg-center opacity-40 blur-2xl saturate-150"
                      style={{ backgroundImage: `url(${movie.poster_url})` }}
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/60"
                  />
                  <div className="relative flex h-16 w-16 items-center justify-center">
                    <span className="th-ring absolute inset-0 rounded-full border border-sky-400/60" />
                    <span
                      className="th-ring absolute inset-0 rounded-full border border-indigo-400/50"
                      style={{ animationDelay: "1.1s" }}
                    />
                    <span className="relative flex h-14 w-14 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-xl">
                      <Play className="ml-0.5 h-6 w-6 fill-current" />
                    </span>
                  </div>
                  <div className="relative h-1.5 w-56 overflow-hidden rounded-full bg-white/15">
                    <div className="th-loader-bar h-full w-2/5 rounded-full bg-gradient-to-r from-sky-400 via-indigo-400 to-fuchsia-400" />
                  </div>
                  <p className="relative text-xs font-semibold uppercase tracking-[0.22em] text-white/85">
                    Preparing Cinema Stream...
                  </p>
                </div>
              )}

              {!loading && activeSource === "youtube" ? (
                <iframe
                  ref={iframeRef}
                  key={ytEmbedUrl}
                  src={ytEmbedUrl}
                  title={`${movie.title} Official Trailer`}
                  onLoad={() => setPlayerReady(true)}
                  referrerPolicy="strict-origin-when-cross-origin"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              ) : !loading && activeSource === "mp4" ? (
                <video
                  ref={videoRef}
                  key={movie.trailer_url}
                  src={movie.trailer_url}
                  autoPlay
                  playsInline
                  onCanPlay={() => setPlayerReady(true)}
                  onPlay={() => setPlaying(true)}
                  onPause={() => setPlaying(false)}
                  onError={() => {
                    setMp4Failed(true);
                    setPlayerReady(true);
                  }}
                  className="h-full w-full object-contain"
                />
              ) : !loading ? (
                <div className="relative flex h-full w-full flex-col items-center justify-center gap-4 overflow-hidden bg-[#06070a] p-6 text-center">
                  {movie.poster_url && (
                    <div
                      className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-30 blur-2xl saturate-150"
                      style={{ backgroundImage: `url(${movie.poster_url})` }}
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/60"
                  />
                  <div className="relative flex h-[72px] w-[72px] items-center justify-center rounded-full border border-white/25 bg-white/10 text-white shadow-[0_0_50px_-5px_rgba(56,189,248,0.5)] backdrop-blur-xl">
                    <Play className="ml-0.5 h-8 w-8 fill-current" />
                  </div>
                  <div className="relative max-w-md space-y-1.5">
                    <h3 className="text-lg font-bold text-white">
                      Direct trailer playback unavailable
                    </h3>
                    <p className="text-xs leading-relaxed text-white/70 sm:text-sm">
                      Playback embedding is restricted for this film. Watch the
                      official trailer directly on YouTube.
                    </p>
                  </div>
                  <a
                    href={ytFallbackUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="th-btn relative inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-sky-400 to-blue-600 px-7 py-3 text-xs font-bold text-white shadow-[0_12px_36px_-6px_rgba(56,189,248,0.7)] ring-1 ring-white/30 hover:from-sky-300 hover:to-blue-500 focus-visible:ring-2 focus-visible:ring-white sm:text-sm"
                  >
                    Watch on YouTube
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* Synopsis strip under the screen (hidden in lights-out) */}
        {!lightsOut && (movie.overview || movie.genres?.length > 0) && (
          <div className="th-rise hidden items-start justify-between gap-6 px-2 sm:flex">
            {movie.overview && (
              <p className="line-clamp-2 max-w-3xl text-[13px] leading-relaxed text-white/70">
                {movie.overview}
              </p>
            )}
            {movie.genres?.length > 0 && (
              <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
                {movie.genres.slice(0, 3).map((g) => (
                  <span
                    key={g}
                    className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[11px] font-medium text-white/80 backdrop-blur-md"
                  >
                    {g}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function TrailerTheater() {
  const { activeTrailer, closeTrailer } = useMovieContext();
  if (!activeTrailer) return null;
  return (
    <TrailerTheaterContent
      key={activeTrailer.title}
      activeTrailer={activeTrailer}
      closeTrailer={closeTrailer}
    />
  );
}
