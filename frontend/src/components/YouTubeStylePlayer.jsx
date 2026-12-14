import { useCallback, useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  Volume1,
  Volume2,
  VolumeX,
  Settings,
  Maximize,
  Minimize,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Check,
  Gauge,
  SlidersHorizontal,
  Moon,
  Timer,
  Tv,
  Repeat,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/* YouTube IFrame API loader (loaded once, shared)                     */
/* ------------------------------------------------------------------ */

let ytApiPromise = null;
function loadYouTubeApi() {
  if (typeof window === "undefined") return Promise.reject();
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve(window.YT);
    };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.async = true;
    s.onerror = () => {
      ytApiPromise = null;
      reject(new Error("YouTube API failed to load"));
    };
    document.head.appendChild(s);
  });
  return ytApiPromise;
}

/* ------------------------------------------------------------------ */
/* Styles                                                              */
/* ------------------------------------------------------------------ */

const YTP_FX_ID = "yt-style-player-fx-v1";
const YTP_FX_CSS = `
/* The iframe is taller than the visible box (extra above and below). YouTube's own
   title bar, "More videos" strip and channel name sit in that extra area, which the
   player's overflow-hidden crops away, so only our controls show. */
.ytp-host iframe { position:absolute; left:0; top:-130px; width:100%; height:calc(100% + 260px); border:0; pointer-events:none; }
@keyframes ytp-spin { to { transform: rotate(360deg); } }
@keyframes ytp-menu-in { from { opacity:0; transform: translateY(8px) scale(.98); } to { opacity:1; transform:none; } }
@keyframes ytp-pop { 0% { transform: scale(.85); opacity:0; } 100% { transform: scale(1); opacity:1; } }
.ytp-menu { animation: ytp-menu-in 160ms cubic-bezier(.2,.8,.2,1); transform-origin: bottom right; }
.ytp-pop { animation: ytp-pop 220ms cubic-bezier(.2,.8,.2,1); }
.ytp-spinner { animation: ytp-spin .8s linear infinite; }

/* Red scrub bar, grows on hover exactly like YouTube */
.ytp-progress { touch-action: none; }
.ytp-track { height: 3px; transition: height 120ms; }
.ytp-progress:hover .ytp-track, .ytp-progress.ytp-active .ytp-track { height: 5px; }
.ytp-scrub { transform: translate(-50%, -50%) scale(0); transition: transform 120ms; }
.ytp-progress:hover .ytp-scrub, .ytp-progress.ytp-active .ytp-scrub { transform: translate(-50%, -50%) scale(1); }

/* Volume slider that slides out on hover */
.ytp-range { -webkit-appearance:none; appearance:none; height:3px; border-radius:2px; outline:none; cursor:pointer; }
.ytp-range::-webkit-slider-thumb { -webkit-appearance:none; width:12px; height:12px; border-radius:50%; background:#fff; }
.ytp-range::-moz-range-thumb { width:12px; height:12px; border:0; border-radius:50%; background:#fff; }
.ytp-vol { width:0; opacity:0; margin-right:0; visibility:hidden; transition: width 200ms ease, opacity 200ms ease, margin 200ms ease, visibility 0s linear 200ms; }
.ytp-volwrap:hover .ytp-vol, .ytp-volwrap:focus-within .ytp-vol { width:64px; opacity:1; margin-right:14px; visibility:visible; transition-delay: 0s; }

@media (prefers-reduced-motion: reduce) {
  .ytp-menu, .ytp-pop { animation: none; }
  .ytp-vol, .ytp-track, .ytp-scrub { transition: none; }
}
`;

function useYtpStyles() {
  useEffect(() => {
    if (document.getElementById(YTP_FX_ID)) return;
    const el = document.createElement("style");
    el.id = YTP_FX_ID;
    el.textContent = YTP_FX_CSS;
    document.head.appendChild(el);
  }, []);
}

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

function fmt(s) {
  s = Math.max(0, Math.floor(s || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h
    ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`
    : `${m}:${String(sec).padStart(2, "0")}`;
}

const Q_LABELS = {
  highres: "Highest",
  hd2880: "2880p",
  hd2160: "2160p",
  hd1440: "1440p",
  hd1080: "1080p",
  hd720: "720p",
  large: "480p",
  medium: "360p",
  small: "240p",
  tiny: "144p",
};
const qLabel = (q) => Q_LABELS[q] || q || "";

const DEFAULT_RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
const SLEEP_OPTIONS = [0, 5, 10, 15, 30, 45, 60];

function CcIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="M10.4 10.2a2.2 2.2 0 1 0 0 3.6" />
      <path d="M17 10.2a2.2 2.2 0 1 0 0 3.6" />
    </svg>
  );
}

function Switch({ on }) {
  return (
    <span
      className={`relative h-[14px] w-9 shrink-0 rounded-full transition-colors ${
        on ? "bg-white/55" : "bg-white/30"
      }`}
    >
      <span
        className={`absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full shadow transition-all duration-200 ${
          on ? "left-[18px] bg-white" : "left-0 bg-[#b8b8b8]"
        }`}
      />
    </span>
  );
}

function Row({ icon: Icon, label, value, onClick, toggle }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-12 w-full items-center gap-4 px-4 text-left text-[14px] text-white transition-colors hover:bg-white/10"
    >
      <span className="flex h-6 w-6 items-center justify-center">
        <Icon className="h-6 w-6" strokeWidth={1.6} />
      </span>
      <span className="flex-1">{label}</span>
      {toggle !== undefined ? (
        <Switch on={toggle} />
      ) : (
        <span className="flex items-center gap-1 text-white/90">
          <span className="text-[13px]">{value}</span>
          <ChevronRight className="h-4 w-4" />
        </span>
      )}
    </button>
  );
}

function Opt({ selected, label, onClick, hint }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-11 w-full items-center gap-3 px-4 text-left text-[14px] text-white transition-colors hover:bg-white/10"
    >
      <span className="flex h-6 w-6 items-center justify-center">
        {selected && <Check className="h-5 w-5" />}
      </span>
      <span className="flex-1">{label}</span>
      {hint && <span className="text-[12px] text-white/60">{hint}</span>}
    </button>
  );
}

/* ------------------------------------------------------------------ */

export default function YouTubeStylePlayer({
  videoId,
  title = "",
  poster = null,
  isFullscreen = false,
  onToggleFullscreen,
  lightsOut = false,
  onToggleLights,
  cinematicMode = true,
  onToggleCinematic,
  onToast,
  onFail,
}) {
  useYtpStyles();

  const rootRef = useRef(null);
  const mountRef = useRef(null);
  const playerRef = useRef(null);
  const progressRef = useRef(null);
  const hideTimer = useRef(null);
  const sleepTimer = useRef(null);
  const draggingRef = useRef(false);
  const loopRef = useRef(false);
  const onFailRef = useRef(onFail);
  const onToastRef = useRef(onToast);
  const qualityHintedRef = useRef(false);

  useEffect(() => {
    onFailRef.current = onFail;
    onToastRef.current = onToast;
  });

  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState(-1); // -1 unstarted, 0 ended, 1 playing, 2 paused, 3 buffering, 5 cued
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(100);
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(1);
  const [rates, setRates] = useState(DEFAULT_RATES);
  const [quality, setQuality] = useState("auto");
  const [liveQuality, setLiveQuality] = useState("");
  const [qualities, setQualities] = useState([]);
  const [menu, setMenu] = useState(null); // null | main | speed | quality | captions | sleep
  const [loop, setLoop] = useState(false);
  const [captionTracks, setCaptionTracks] = useState([]);
  const [captionLang, setCaptionLang] = useState(null);
  const [sleepMin, setSleepMin] = useState(0);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [hover, setHover] = useState(null);
  const [scrubTime, setScrubTime] = useState(null);

  /* ---------------- create the player ---------------- */
  useEffect(() => {
    let cancelled = false;
    let player = null;
    const host = mountRef.current;

    loadYouTubeApi()
      .then((YT) => {
        if (cancelled || !host) return;
        const el = document.createElement("div");
        host.appendChild(el);
        player = new YT.Player(el, {
          host: "https://www.youtube-nocookie.com",
          videoId,
          width: "100%",
          height: "100%",
          playerVars: {
            autoplay: 1,
            controls: 0,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            iv_load_policy: 3,
            fs: 0,
            disablekb: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (e) => {
              if (cancelled) return;
              playerRef.current = e.target;
              try {
                e.target.unMute();
                e.target.setVolume(100);
                e.target.playVideo();
                const r = e.target.getAvailablePlaybackRates?.();
                if (Array.isArray(r) && r.length) setRates(r);
              } catch {
                /* ignore */
              }
              setReady(true);
            },
            onStateChange: (e) => {
              if (cancelled) return;
              setStatus(e.data);
              if (e.data === 0 && loopRef.current) {
                e.target.seekTo(0, true);
                e.target.playVideo();
              }
              if (e.data === 1 && !qualityHintedRef.current) {
                qualityHintedRef.current = true;
                try {
                  e.target.setPlaybackQualityRange?.("highres", "highres");
                  e.target.setPlaybackQuality?.("highres");
                } catch {
                  /* ignore */
                }
              }
            },
            onAutoplayBlocked: () => setStatus(2),
            onError: () => onFailRef.current?.(),
          },
        });
      })
      .catch(() => onFailRef.current?.());

    return () => {
      cancelled = true;
      clearTimeout(hideTimer.current);
      clearTimeout(sleepTimer.current);
      try {
        player?.destroy();
      } catch {
        /* ignore */
      }
      playerRef.current = null;
      if (host) host.innerHTML = "";
    };
  }, [videoId]);

  /* ---------------- poll current time, buffer, volume ---------------- */
  useEffect(() => {
    if (!ready) return;
    const id = setInterval(() => {
      const p = playerRef.current;
      if (!p || draggingRef.current) return;
      try {
        setTime(p.getCurrentTime() || 0);
        setDuration(p.getDuration() || 0);
        setBuffered(p.getVideoLoadedFraction() || 0);
        setVolume(p.getVolume());
        setMuted(p.isMuted());
        setLiveQuality(p.getPlaybackQuality());
      } catch {
        /* ignore */
      }
    }, 250);
    return () => clearInterval(id);
  }, [ready]);

  useEffect(() => {
    loopRef.current = loop;
  }, [loop]);

  /* ---------------- sleep timer ---------------- */
  useEffect(() => {
    clearTimeout(sleepTimer.current);
    if (!sleepMin) return;
    sleepTimer.current = setTimeout(
      () => {
        try {
          playerRef.current?.pauseVideo();
        } catch {
          /* ignore */
        }
        setSleepMin(0);
        onToastRef.current?.("Sleep timer ended — trailer paused");
      },
      sleepMin * 60 * 1000,
    );
    return () => clearTimeout(sleepTimer.current);
  }, [sleepMin]);

  /* ---------------- controls auto-hide ---------------- */
  const wake = useCallback(() => {
    setControlsVisible(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setControlsVisible(false), 2800);
  }, []);

  const playing = status === 1 || status === 3;
  const showUi = controlsVisible || !playing || menu !== null;

  /* ---------------- actions ---------------- */
  const getP = () => playerRef.current;

  const togglePlay = () => {
    const p = getP();
    if (!p) return;
    try {
      if (status === 1 || status === 3) p.pauseVideo();
      else {
        if (status === 0) p.seekTo(0, true);
        p.playVideo();
      }
    } catch {
      /* ignore */
    }
  };

  const toggleMute = () => {
    const p = getP();
    if (!p) return;
    try {
      if (p.isMuted() || p.getVolume() === 0) {
        p.unMute();
        if (p.getVolume() === 0) p.setVolume(50);
      } else p.mute();
      setMuted(p.isMuted());
      setVolume(p.getVolume());
    } catch {
      /* ignore */
    }
  };

  const changeVolume = (v) => {
    const p = getP();
    if (!p) return;
    try {
      p.setVolume(v);
      if (v === 0) p.mute();
      else if (p.isMuted()) p.unMute();
    } catch {
      /* ignore */
    }
    setVolume(v);
    setMuted(v === 0);
  };

  const chooseRate = (r) => {
    try {
      getP()?.setPlaybackRate(r);
    } catch {
      /* ignore */
    }
    setRate(r);
    setMenu("main");
  };

  const openQuality = () => {
    try {
      const list = (getP()?.getAvailableQualityLevels() || []).filter(
        (q) => q !== "auto",
      );
      setQualities([...new Set(list)]);
    } catch {
      setQualities([]);
    }
    setMenu("quality");
  };

  const chooseQuality = (q) => {
    const p = getP();
    try {
      if (q === "auto") {
        p?.setPlaybackQuality("default");
      } else {
        p?.setPlaybackQualityRange?.(q, q);
        p?.setPlaybackQuality(q);
      }
    } catch {
      /* ignore */
    }
    setQuality(q);
    setMenu("main");
  };

  const readTracks = () => {
    try {
      const list = getP()?.getOption("captions", "tracklist") || [];
      setCaptionTracks(list);
      return list;
    } catch {
      return [];
    }
  };

  const openCaptions = () => {
    setMenu("captions");
    const p = getP();
    try {
      p?.loadModule("captions");
    } catch {
      /* ignore */
    }
    readTracks();
    setTimeout(() => {
      readTracks();
      if (!captionLang) {
        try {
          p?.unloadModule("captions");
        } catch {
          /* ignore */
        }
      }
    }, 450);
  };

  const chooseCaption = (t, closeMenu = true) => {
    const p = getP();
    try {
      if (!t) {
        p?.unloadModule("captions");
        setCaptionLang(null);
      } else {
        p?.loadModule("captions");
        p?.setOption("captions", "track", { languageCode: t.languageCode });
        setCaptionLang(t.languageCode);
      }
    } catch {
      /* ignore */
    }
    if (closeMenu) setMenu("main");
  };

  const toggleCaptions = () => {
    if (captionLang) {
      chooseCaption(null, false);
      return;
    }
    const p = getP();
    try {
      p?.loadModule("captions");
    } catch {
      /* ignore */
    }
    setTimeout(() => {
      const list = readTracks();
      const pick = list.find((t) => /^en/i.test(t.languageCode)) || list[0];
      if (pick) chooseCaption(pick, false);
      else {
        try {
          p?.unloadModule("captions");
        } catch {
          /* ignore */
        }
        onToast?.("Captions aren't available for this trailer");
      }
    }, 450);
  };

  /* ---------------- progress bar ---------------- */
  const fractionFrom = (e) => {
    const r = progressRef.current.getBoundingClientRect();
    return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  };

  const onProgressDown = (e) => {
    e.stopPropagation();
    if (!duration) return;
    draggingRef.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    progressRef.current.classList.add("ytp-active");
    setScrubTime(fractionFrom(e) * duration);
  };

  const onProgressMove = (e) => {
    const r = progressRef.current.getBoundingClientRect();
    const f = fractionFrom(e);
    setHover({ f, x: e.clientX - r.left, w: r.width });
    if (draggingRef.current) setScrubTime(f * duration);
  };

  const onProgressUp = (e) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    progressRef.current.classList.remove("ytp-active");
    const f = fractionFrom(e);
    try {
      getP()?.seekTo(f * duration, true);
    } catch {
      /* ignore */
    }
    setTime(f * duration);
    setScrubTime(null);
  };

  /* ---------------- keyboard (when the player has focus) ---------------- */
  const onKeyDown = (e) => {
    const p = getP();
    if (!p) return;
    wake();
    switch (e.key) {
      case " ":
      case "k":
      case "K":
        e.preventDefault();
        togglePlay();
        break;
      case "m":
      case "M":
        toggleMute();
        break;
      case "ArrowLeft":
        e.preventDefault();
        p.seekTo(Math.max(0, p.getCurrentTime() - 5), true);
        break;
      case "ArrowRight":
        e.preventDefault();
        p.seekTo(p.getCurrentTime() + 5, true);
        break;
      case "ArrowUp":
        e.preventDefault();
        changeVolume(Math.min(100, Math.round(p.getVolume()) + 5));
        break;
      case "ArrowDown":
        e.preventDefault();
        changeVolume(Math.max(0, Math.round(p.getVolume()) - 5));
        break;
      case "Escape":
        if (menu) setMenu(null);
        break;
      default:
    }
  };

  /* ---------------- derived values ---------------- */
  const shownTime = scrubTime ?? time;
  const playedPct = duration ? Math.min(100, (shownTime / duration) * 100) : 0;
  const bufferedPct = Math.min(100, buffered * 100);
  const VolIcon =
    muted || volume === 0 ? VolumeX : volume < 50 ? Volume1 : Volume2;
  const qualityValue =
    quality === "auto"
      ? `Auto${liveQuality ? ` (${qLabel(liveQuality)})` : ""}`
      : qLabel(quality);
  const captionName =
    captionTracks.find((t) => t.languageCode === captionLang)?.displayName ||
    captionLang;

  const stop = (e) => e.stopPropagation();

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onMouseMove={wake}
      onMouseLeave={() => playing && !menu && setControlsVisible(false)}
      className={`absolute inset-0 overflow-hidden bg-black text-white outline-none select-none ${
        showUi ? "" : "cursor-none"
      }`}
    >
      {/* The real YouTube player (its own controls are hidden) */}
      <div ref={mountRef} className="ytp-host absolute inset-0" />

      {/* Click surface: click = play/pause, double click = fullscreen */}
      <div
        className="absolute inset-0 z-10"
        onClick={() => (menu ? setMenu(null) : togglePlay())}
        onDoubleClick={() => onToggleFullscreen?.()}
      />

      {/* Paused tint */}
      {ready && !playing && status !== 0 && (
        <div className="pointer-events-none absolute inset-0 z-[11] bg-black/25" />
      )}

      {/* Loading spinner */}
      {(!ready || status === 3) && (
        <div className="pointer-events-none absolute inset-0 z-[12] flex items-center justify-center">
          <span className="ytp-spinner h-14 w-14 rounded-full border-[3px] border-white/25 border-t-white" />
        </div>
      )}

      {/* Big play button when paused */}
      {ready && !playing && status !== 0 && status !== 3 && (
        <div className="pointer-events-none absolute inset-0 z-[12] flex items-center justify-center">
          <span className="ytp-pop flex h-[76px] w-[76px] items-center justify-center rounded-full bg-black/60 ring-1 ring-white/20 backdrop-blur-md">
            <Play className="ml-1 h-9 w-9 fill-white text-white" />
          </span>
        </div>
      )}

      {/* Ended: replay panel */}
      {status === 0 && !loop && (
        <div className="absolute inset-0 z-[13] flex flex-col items-center justify-center gap-4 bg-black">
          {poster && (
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-30 blur-2xl"
              style={{ backgroundImage: `url(${poster})` }}
            />
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              togglePlay();
            }}
            className="ytp-pop relative flex h-[76px] w-[76px] items-center justify-center rounded-full bg-white/15 ring-1 ring-white/25 backdrop-blur-md transition hover:bg-white/25"
            aria-label="Replay"
          >
            <RotateCcw className="h-9 w-9" />
          </button>
          <p className="relative text-sm font-medium text-white/80">Replay</p>
        </div>
      )}

      {/* Title bar */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/75 to-transparent px-5 pt-4 pb-12 transition-opacity duration-300 ${
          showUi ? "opacity-100" : "opacity-0"
        }`}
      >
        <p className="truncate text-[15px] font-medium text-white drop-shadow">
          {title} — Official Trailer
        </p>
      </div>

      {/* Settings menu */}
      {menu && (
        <div
          onClick={stop}
          className="ytp-menu absolute right-3 bottom-[86px] z-30 w-[330px] max-w-[calc(100%-24px)] overflow-hidden rounded-xl bg-[#212121]/95 text-white shadow-[0_14px_44px_rgba(0,0,0,0.65)] backdrop-blur-md"
        >
          {menu === "main" ? (
            <div className="max-h-[min(58vh,420px)] overflow-y-auto py-2">
              <Row
                icon={Moon}
                label="Lights off"
                toggle={lightsOut}
                onClick={() => onToggleLights?.()}
              />
              <Row
                icon={Tv}
                label="Cinematic mode"
                toggle={cinematicMode}
                onClick={() => onToggleCinematic?.()}
              />
              <Row
                icon={Repeat}
                label="Loop"
                toggle={loop}
                onClick={() => setLoop((v) => !v)}
              />
              <Row
                icon={CcIcon}
                label="Subtitles/CC"
                value={captionLang ? captionName : "Off"}
                onClick={openCaptions}
              />
              <Row
                icon={Timer}
                label="Sleep timer"
                value={sleepMin ? `${sleepMin} min` : "Off"}
                onClick={() => setMenu("sleep")}
              />
              <Row
                icon={Gauge}
                label="Playback speed"
                value={rate === 1 ? "Normal" : rate}
                onClick={() => setMenu("speed")}
              />
              <Row
                icon={SlidersHorizontal}
                label="Quality"
                value={qualityValue}
                onClick={openQuality}
              />
            </div>
          ) : (
            <div>
              <button
                type="button"
                onClick={() => setMenu("main")}
                className="flex h-12 w-full items-center gap-2 border-b border-white/10 px-3 text-left text-[14px] font-medium text-white transition-colors hover:bg-white/10"
              >
                <ChevronLeft className="h-5 w-5" />
                {menu === "speed" && "Playback speed"}
                {menu === "quality" && "Quality"}
                {menu === "captions" && "Subtitles/CC"}
                {menu === "sleep" && "Sleep timer"}
              </button>
              <div className="max-h-[min(50vh,360px)] overflow-y-auto py-1.5">
                {menu === "speed" &&
                  rates.map((r) => (
                    <Opt
                      key={r}
                      selected={rate === r}
                      label={r === 1 ? "Normal" : r}
                      onClick={() => chooseRate(r)}
                    />
                  ))}

                {menu === "quality" && (
                  <>
                    {qualities.map((q) => (
                      <Opt
                        key={q}
                        selected={quality === q}
                        label={qLabel(q)}
                        hint={
                          q === "hd1080" || q === "hd1440" || q === "hd2160"
                            ? "HD"
                            : undefined
                        }
                        onClick={() => chooseQuality(q)}
                      />
                    ))}
                    <Opt
                      selected={quality === "auto"}
                      label={`Auto${
                        quality === "auto" && liveQuality
                          ? ` (${qLabel(liveQuality)})`
                          : ""
                      }`}
                      onClick={() => chooseQuality("auto")}
                    />
                  </>
                )}

                {menu === "captions" && (
                  <>
                    <Opt
                      selected={!captionLang}
                      label="Off"
                      onClick={() => chooseCaption(null)}
                    />
                    {captionTracks.map((t) => (
                      <Opt
                        key={`${t.languageCode}-${t.kind || ""}`}
                        selected={captionLang === t.languageCode}
                        label={
                          t.displayName || t.languageName || t.languageCode
                        }
                        onClick={() => chooseCaption(t)}
                      />
                    ))}
                    {captionTracks.length === 0 && (
                      <p className="px-4 py-3 text-[12px] leading-relaxed text-white/60">
                        No caption tracks were found for this trailer.
                      </p>
                    )}
                  </>
                )}

                {menu === "sleep" &&
                  SLEEP_OPTIONS.map((m) => (
                    <Opt
                      key={m}
                      selected={sleepMin === m}
                      label={m === 0 ? "Off" : `${m} minutes`}
                      onClick={() => {
                        setSleepMin(m);
                        setMenu("main");
                      }}
                    />
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bottom controls */}
      <div
        onClick={stop}
        onDoubleClick={stop}
        className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-3 pt-14 pb-3 transition-opacity duration-300 sm:px-4 ${
          showUi ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        {/* Red scrub bar */}
        <div
          ref={progressRef}
          role="slider"
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(shownTime)}
          onPointerDown={onProgressDown}
          onPointerMove={onProgressMove}
          onPointerUp={onProgressUp}
          onPointerCancel={onProgressUp}
          onPointerLeave={() => !draggingRef.current && setHover(null)}
          className="ytp-progress relative mb-2 h-4 w-full cursor-pointer"
        >
          <div className="ytp-track absolute inset-x-0 top-1/2 -translate-y-1/2 overflow-hidden rounded-full bg-white/25">
            <div
              className="absolute inset-y-0 left-0 bg-white/40"
              style={{ width: `${bufferedPct}%` }}
            />
            <div
              className="absolute inset-y-0 left-0 bg-[#ff0000]"
              style={{ width: `${playedPct}%` }}
            />
          </div>
          <span
            className="ytp-scrub pointer-events-none absolute top-1/2 h-[14px] w-[14px] rounded-full bg-[#ff0000] shadow"
            style={{ left: `${playedPct}%` }}
          />
          {hover && duration > 0 && (
            <span
              className="pointer-events-none absolute -top-9 rounded-md bg-black/80 px-2 py-1 text-[12px] font-medium text-white"
              style={{
                left: Math.min(Math.max(hover.x, 24), hover.w - 24),
                transform: "translateX(-50%)",
              }}
            >
              {fmt(hover.f * duration)}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          {/* Left: play, volume, time */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? "Pause" : "Play"}
              title={playing ? "Pause (k)" : "Play (k)"}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-black/55 backdrop-blur-md transition hover:bg-white/20"
            >
              {status === 0 ? (
                <RotateCcw className="h-6 w-6" />
              ) : playing ? (
                <Pause className="h-6 w-6 fill-white" />
              ) : (
                <Play className="ml-0.5 h-6 w-6 fill-white" />
              )}
            </button>

            <div className="ytp-volwrap flex h-12 items-center rounded-full bg-black/55 backdrop-blur-md">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? "Unmute" : "Mute"}
                title={muted ? "Unmute (m)" : "Mute (m)"}
                className="flex h-12 w-12 items-center justify-center rounded-full transition hover:bg-white/20"
              >
                <VolIcon className="h-6 w-6" />
              </button>
              <input
                type="range"
                min="0"
                max="100"
                value={muted ? 0 : volume}
                onChange={(e) => changeVolume(Number(e.target.value))}
                aria-label="Volume"
                className="ytp-range ytp-vol"
                style={{
                  background: `linear-gradient(to right, #fff ${
                    muted ? 0 : volume
                  }%, rgba(255,255,255,.3) ${muted ? 0 : volume}%)`,
                }}
              />
            </div>

            <span className="flex h-12 items-center rounded-full bg-black/55 px-4 text-[13px] font-medium tabular-nums backdrop-blur-md">
              {fmt(shownTime)} / {fmt(duration)}
            </span>
          </div>

          {/* Right: captions, settings, cinematic, fullscreen */}
          <div className="flex items-center rounded-full bg-black/55 px-1.5 backdrop-blur-md">
            <button
              type="button"
              onClick={toggleCaptions}
              aria-label="Subtitles"
              aria-pressed={Boolean(captionLang)}
              title="Subtitles/closed captions"
              className="relative flex h-12 w-11 items-center justify-center rounded-full transition hover:bg-white/20"
            >
              <CcIcon className="h-6 w-6" />
              {captionLang && (
                <span className="absolute bottom-2.5 h-[3px] w-5 rounded bg-[#ff0000]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setMenu((m) => (m ? null : "main"))}
              aria-label="Settings"
              aria-expanded={menu !== null}
              title="Settings"
              className="flex h-12 w-11 items-center justify-center rounded-full transition hover:bg-white/20"
            >
              <Settings
                className={`h-6 w-6 transition-transform duration-300 ${
                  menu ? "rotate-45" : ""
                }`}
              />
            </button>
            <button
              type="button"
              onClick={() => onToggleCinematic?.()}
              aria-label="Cinematic mode"
              aria-pressed={cinematicMode}
              title="Cinematic mode"
              className="flex h-12 w-11 items-center justify-center rounded-full transition hover:bg-white/20"
            >
              <Tv className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={() => onToggleFullscreen?.()}
              aria-label={isFullscreen ? "Exit full screen" : "Full screen"}
              title={isFullscreen ? "Exit full screen (f)" : "Full screen (f)"}
              className="flex h-12 w-11 items-center justify-center rounded-full transition hover:bg-white/20"
            >
              {isFullscreen ? (
                <Minimize className="h-6 w-6" />
              ) : (
                <Maximize className="h-6 w-6" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
