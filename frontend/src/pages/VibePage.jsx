import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Wand2,
  Check,
  X,
  Shuffle,
  SlidersHorizontal,
  RotateCcw,
  ArrowUpRight,
  Search,
  Clock,
  Sparkles,
} from "lucide-react";
import MovieCard from "../components/MovieCard";
import SkeletonGrid from "../components/SkeletonGrid";
import SelectDropdown from "../components/SelectDropdown";
import { getVibeRecommendations } from "../api/movieApi";

/* `colors` tints the vibe orb when a ready-made vibe is chosen */
const SAMPLE_VIBES = [
  {
    text: "mind-bending space exploration with time dilation and survival",
    tag: "Sci-Fi Odyssey",
    colors: ["#00A8E1", "#6366f1", "#38bdf8"],
    gradient: "from-[#00A8E1]/10 via-[#1e293b]/35 to-[#0d1117]",
    border: "hover:border-[#00A8E1]/40",
    badge: "text-[#38bdf8] bg-[#00A8E1]/10 border-[#00A8E1]/20",
  },
  {
    text: "undercover detective investigating a serial killer in a rainy city",
    tag: "Noir Thriller",
    colors: ["#E50914", "#7f1d1d", "#475569"],
    gradient: "from-[#E50914]/10 via-[#27272a]/35 to-[#0d1117]",
    border: "hover:border-[#E50914]/40",
    badge: "text-[#f87171] bg-[#E50914]/10 border-[#E50914]/20",
  },
  {
    text: "animated adventure about friendship, magic, and a lost kingdom",
    tag: "Disney Magic",
    colors: ["#8b5cf6", "#ec4899", "#38bdf8"],
    gradient: "from-[#8b5cf6]/10 via-[#1e1b4b]/35 to-[#0d1117]",
    border: "hover:border-[#8b5cf6]/40",
    badge: "text-[#c084fc] bg-[#8b5cf6]/10 border-[#8b5cf6]/20",
  },
  {
    text: "time travel paradox thriller with secret organization",
    tag: "Mind Twist",
    colors: ["#ec4899", "#7c3aed", "#0ea5e9"],
    gradient: "from-[#ec4899]/10 via-[#2e1065]/30 to-[#0d1117]",
    border: "hover:border-[#ec4899]/40",
    badge: "text-[#f472b6] bg-[#ec4899]/10 border-[#ec4899]/20",
  },
  {
    text: "high-stakes heist crew planning one last impossible job",
    tag: "Blockbuster Heist",
    colors: ["#f59e0b", "#ea580c", "#facc15"],
    gradient: "from-[#f59e0b]/10 via-[#292524]/35 to-[#0d1117]",
    border: "hover:border-[#f59e0b]/40",
    badge: "text-[#fbbf24] bg-[#f59e0b]/10 border-[#f59e0b]/20",
  },
  {
    text: "lonely astronaut drifting in deep space discovering a signal",
    tag: "Cosmic Mystery",
    colors: ["#14b8a6", "#0ea5e9", "#6366f1"],
    gradient: "from-[#14b8a6]/10 via-[#134e4a]/25 to-[#0d1117]",
    border: "hover:border-[#14b8a6]/40",
    badge: "text-[#2dd4bf] bg-[#14b8a6]/10 border-[#14b8a6]/20",
  },
];

/* `color` feeds the orb: pick tags and watch the orb change colour */
const MOOD_CHIPS = [
  {
    label: "heist",
    color: "#f59e0b",
    activeClass: "from-[#f59e0b] to-[#ea580c]",
  },
  {
    label: "dystopian future",
    color: "#00A8E1",
    activeClass: "from-[#00A8E1] to-[#2563eb]",
  },
  {
    label: "coming of age",
    color: "#ec4899",
    activeClass: "from-[#ec4899] to-[#f43f5e]",
  },
  {
    label: "revenge",
    color: "#E50914",
    activeClass: "from-[#E50914] to-[#b91c1c]",
  },
  {
    label: "haunted house",
    color: "#7c3aed",
    activeClass: "from-[#7c3aed] to-[#4f46e5]",
  },
  {
    label: "road trip",
    color: "#10b981",
    activeClass: "from-[#10b981] to-[#059669]",
  },
  {
    label: "space survival",
    color: "#06b6d4",
    activeClass: "from-[#06b6d4] to-[#0284c7]",
  },
  {
    label: "found family",
    color: "#f97316",
    activeClass: "from-[#f97316] to-[#ec4899]",
  },
  {
    label: "courtroom drama",
    color: "#eab308",
    activeClass: "from-[#eab308] to-[#d97706]",
  },
  {
    label: "post-apocalyptic",
    color: "#ef4444",
    activeClass: "from-[#ef4444] to-[#9333ea]",
  },
  {
    label: "love triangle",
    color: "#f43f5e",
    activeClass: "from-[#f43f5e] to-[#d946ef]",
  },
  {
    label: "underdog sports",
    color: "#3b82f6",
    activeClass: "from-[#3b82f6] to-[#14b8a6]",
  },
];

const DEFAULT_TINT = ["#38bdf8", "#6366f1", "#8b5cf6"];

const GENRE_OPTIONS = [
  { value: "", label: "All Genres" },
  { value: "Action", label: "Action" },
  { value: "Adventure", label: "Adventure" },
  { value: "Animation", label: "Animation" },
  { value: "Comedy", label: "Comedy" },
  { value: "Crime", label: "Crime" },
  { value: "Drama", label: "Drama" },
  { value: "Fantasy", label: "Fantasy" },
  { value: "Horror", label: "Horror" },
  { value: "Mystery", label: "Mystery" },
  { value: "Romance", label: "Romance" },
  { value: "Science", label: "Sci-Fi" },
  { value: "Thriller", label: "Thriller" },
];

const RATING_OPTIONS = [
  { value: 0, label: "Any Rating" },
  { value: 6, label: "6.0+" },
  { value: 7, label: "7.0+" },
  { value: 7.5, label: "7.5+" },
  { value: 8, label: "8.0+" },
];

const RECENT_KEY = "cinematch.vibe.recent.v1";

function loadRecents() {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.slice(0, 5) : [];
  } catch {
    return [];
  }
}

/* ------------------------------------------------------------------ */
/* Orb helpers                                                         */
/* ------------------------------------------------------------------ */

const STOP = new Set(
  "a an the and or but with for from into onto over under about that this these those who whom whose which what when where why how are was were been being have has had having his her its their our your you she him them they not very just some any can will would could should than then too also more most like want need feel feeling movie film movies films about".split(
    " ",
  ),
);

/* The words the orb "hears" while you type */
function liveWordsOf(text) {
  const words = String(text || "")
    .toLowerCase()
    .replace(/[^a-z\s-]/g, " ")
    .replace(/-/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
  return [...new Set(words)].slice(0, 8);
}

/* Mood-wheel position of chip i, as percentages of the compact desktop stage */
const STAGE_W = 1000;
const STAGE_H = 430;
function chipPos(i) {
  const deg = -90 + 15 + i * 30;
  const rad = (deg * Math.PI) / 180;
  const x = STAGE_W / 2 + 405 * Math.cos(rad);
  const y = STAGE_H / 2 + 178 * Math.sin(rad);
  return { x, y, px: (x / STAGE_W) * 100, py: (y / STAGE_H) * 100 };
}

/* Line from a chip to the rim of the orb (orb radius = 115 units) */
function chipLine(i) {
  const { x, y } = chipPos(i);
  const cx = STAGE_W / 2;
  const cy = STAGE_H / 2;
  const dx = cx - x;
  const dy = cy - y;
  const dist = Math.hypot(dx, dy);
  const ux = dx / dist;
  const uy = dy / dist;
  const sx = x + ux * 58;
  const sy = y + uy * 18;
  const ex = cx - ux * 126;
  const ey = cy - uy * 126;
  const mx = (sx + ex) / 2 - uy * 28;
  const my = (sy + ey) / 2 + ux * 28;
  return `M${sx.toFixed(1)} ${sy.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
}

const ORB_SPIN = { idle: 7, typing: 30, loading: 130, done: 10 };

/* Smoothly speeds the orb's inner motion up and down (no jumps) */
function useOrbSpin(ref, state, reduced) {
  const s = useRef({
    a: 0,
    v: ORB_SPIN.idle,
    target: ORB_SPIN.idle,
    raf: 0,
    last: 0,
  });

  useEffect(() => {
    const st = s.current;
    st.target = ORB_SPIN[state] ?? ORB_SPIN.idle;
    if (reduced || st.raf) return;
    st.last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - st.last) / 1000);
      st.last = now;
      const rate = st.target > st.v ? 3.5 : 2;
      st.v += (st.target - st.v) * (1 - Math.exp(-dt * rate));
      st.a = (st.a + st.v * dt) % 3600;
      ref.current?.style.setProperty("--a", `${st.a.toFixed(2)}deg`);
      st.raf = requestAnimationFrame(tick);
    };
    st.raf = requestAnimationFrame(tick);
  }, [state, reduced, ref]);

  useEffect(
    () => () => {
      cancelAnimationFrame(s.current.raf);
      s.current.raf = 0;
    },
    [],
  );
}

const VIBE_FX_ID = "vibe-page-fx-orb-v5";
const VIBE_FX_CSS = `
@property --c1 { syntax: '<color>'; inherits: true; initial-value: #38bdf8; }
@property --c2 { syntax: '<color>'; inherits: true; initial-value: #6366f1; }
@property --c3 { syntax: '<color>'; inherits: true; initial-value: #8b5cf6; }

@keyframes vibe-ph {
  0%   { opacity: 0; transform: translateY(8px); }
  12%  { opacity: 1; transform: none; }
  88%  { opacity: 1; transform: none; }
  100% { opacity: 0; transform: translateY(-8px); }
}
@keyframes vibe-dice {
  0%   { transform: rotate(0deg) scale(1); }
  50%  { transform: rotate(200deg) scale(1.25); }
  100% { transform: rotate(360deg) scale(1); }
}
@keyframes vibe-dot {
  0%, 80%, 100% { opacity: .25; transform: translateY(0); }
  40%           { opacity: 1; transform: translateY(-3px); }
}
@keyframes vibe-sweep {
  0%   { transform: translateX(-100%); }
  100% { transform: translateX(300%); }
}
@keyframes vb-breathe {
  0%, 100% { transform: scale(1); }
  50%      { transform: scale(1.025); }
}
@keyframes vb-drift-a { 0%,100% { transform: translate(-12%, -8%); } 50% { transform: translate(14%, 10%); } }
@keyframes vb-drift-b { 0%,100% { transform: translate(14%, -10%); } 50% { transform: translate(-12%, 12%); } }
@keyframes vb-drift-c { 0%,100% { transform: translate(0%, 14%); } 50% { transform: translate(6%, -14%); } }
@keyframes vb-ripple {
  0%   { transform: scale(.9); opacity: .65; }
  100% { transform: scale(1.55); opacity: 0; }
}
@keyframes vb-ping {
  0%   { transform: scale(.96); opacity: .7; }
  100% { transform: scale(1.18); opacity: 0; }
}
@keyframes vb-dash { to { stroke-dashoffset: -40; } }
@keyframes vb-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes vb-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }

.vibe-ph { animation: vibe-ph 3.8s ease both; }
.vibe-dice { animation: vibe-dice 650ms cubic-bezier(.22,1,.36,1); }
.vibe-sweep { animation: vibe-sweep 1.2s ease-in-out infinite; }
.vibe-dot { animation: vibe-dot 1.2s ease-in-out infinite; }
.vb-rise { animation: vb-rise 560ms cubic-bezier(.22,1,.36,1) both; }

/* colours that glide when you pick tags */
.vb-hero { transition: --c1 900ms ease, --c2 900ms ease, --c3 900ms ease; }

.vibe-field { transition: border-color 300ms ease, background 300ms ease; }
.vibe-field:focus-within { border-color: rgba(147,197,253,.7); background: rgba(10,14,26,.95); }

/* ---------------- Compact single-screen vibe orb ---------------- */
.vb-stage { position: relative; width: 100%; max-width: 1040px; margin: 0 auto; }
.vb-orbarea { position: relative; z-index: 5; display: flex; justify-content: center; padding: 24px 0 22px; }
.vb-orbwrap { position: relative; width: min(56vw, 224px); aspect-ratio: 1; cursor: pointer; --a: 0deg; container-type: inline-size; }
.vb-orb {
  position: absolute; inset: 0; border-radius: 50%; overflow: hidden;
  background: radial-gradient(circle at 35% 28%, #181e33, #080b14 72%);
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.11), 0 36px 70px -24px rgba(0,0,0,.95), 0 0 80px -28px var(--c1);
  animation: vb-breathe 6s ease-in-out infinite;
}
.vb-blob { position: absolute; width: 74%; height: 74%; border-radius: 50%; filter: blur(14px); mix-blend-mode: screen; opacity: .9; }
.vb-blob-1 { left: -4%; top: -2%; background: radial-gradient(circle, var(--c1), transparent 66%); animation: vb-drift-a 9s ease-in-out infinite; }
.vb-blob-2 { right: -6%; top: 6%; background: radial-gradient(circle, var(--c2), transparent 66%); animation: vb-drift-b 11s ease-in-out infinite; }
.vb-blob-3 { left: 14%; bottom: -10%; background: radial-gradient(circle, var(--c3), transparent 66%); animation: vb-drift-c 13s ease-in-out infinite; }
.vb-swirl {
  position: absolute; inset: -20%; border-radius: 50%; opacity: .5; filter: blur(22px);
  background: conic-gradient(from 0deg, transparent 0 10%, var(--c1) 22%, transparent 38%, var(--c2) 58%, transparent 74%, var(--c3) 88%, transparent);
  transform: rotate(calc(var(--a) * 1.4));
}
.vb-glass { position: absolute; inset: 0; border-radius: 50%; pointer-events: none; background: linear-gradient(140deg, rgba(255,255,255,.16), transparent 34%), radial-gradient(circle at 50% 120%, rgba(255,255,255,.07), transparent 55%); }
.vb-ring { position: absolute; border-radius: 50%; pointer-events: none; }
.vb-ring-1 { inset: -3.5%; border: 1px solid rgba(255,255,255,.16); }
.vb-ring-2 { inset: -8%; border: 1px dashed rgba(255,255,255,.2); transform: rotate(calc(var(--a) * -.35)); }
.vb-ripple { position: absolute; inset: 0; border-radius: 50%; border: 1px solid var(--c1); animation: vb-ripple 2.2s ease-out infinite; pointer-events: none; }
.vb-ping { position: absolute; inset: 0; border-radius: 50%; border: 1.5px solid var(--c2); animation: vb-ping 700ms ease-out both; pointer-events: none; }

.vb-center { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 3%; z-index: 3; }
.vb-center::before { content: ""; position: absolute; inset: 22%; border-radius: 50%; background: radial-gradient(closest-side, rgba(4,6,12,.55), transparent); z-index: -1; }
.vb-count { font-weight: 800; color: #fff; line-height: 1; font-size: 38px; font-size: clamp(26px, 16cqw, 52px); text-shadow: 0 2px 16px rgba(0,0,0,.8); }
.vb-cap { font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: rgba(255,255,255,.78); font-size: 9px; font-size: clamp(8px, 3.6cqw, 12px); text-shadow: 0 2px 10px rgba(0,0,0,.9); }

/* words orbiting the orb */
.vb-orbit { position: absolute; inset: -16%; container-type: size; pointer-events: none; z-index: 4; transform: rotate(calc(var(--a) * .5)); }
.vb-tok { position: absolute; left: 50%; top: 50%; transform: rotate(var(--ang)) translateY(calc(var(--rad) * -1)); animation: vb-fade 500ms ease both; }
.vb-tok > span {
  display: block; white-space: nowrap; padding: 3px 9px; border-radius: 999px; font-size: 10px; font-weight: 600; color: #fff;
  border: 1px solid rgba(255,255,255,.22); background: rgba(8,11,20,.65); backdrop-filter: blur(8px);
  transform: translate(-50%, -50%) rotate(calc(var(--a) * -.5 - var(--ang)));
}

/* mood wheel (desktop) and mood list (everything else) */
.vb-chips { position: relative; z-index: 10; display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; padding: 0 4px; }
.vb-lines { display: none; }
@media (min-width: 1024px) {
  .vb-stage { aspect-ratio: 1000 / 430; }
  .vb-orbarea { position: absolute; inset: 0; align-items: center; padding: 0; }
  .vb-orbwrap { width: 23%; }
  .vb-chips { position: absolute; inset: 0; display: block; padding: 0; }
  .vb-chip { position: absolute; left: var(--x); top: var(--y); transform: translate(-50%, -50%); }
  .vb-chip:hover { transform: translate(-50%, calc(-50% - 2px)); }
  .vb-lines { display: block; position: absolute; inset: 0; width: 100%; height: 100%; z-index: 2; pointer-events: none; overflow: visible; }
}
.vb-line-base { fill: none; stroke-width: 1.2px; opacity: .35; vector-effect: non-scaling-stroke; }
.vb-line-flow { fill: none; stroke-width: 2px; stroke-linecap: round; stroke-dasharray: 5 15; vector-effect: non-scaling-stroke; animation: vb-dash 1s linear infinite; }

.vb-orbwrap[data-state="loading"] .vb-orb { animation-duration: 1.6s; }

.vibe-ott-btn {
  background: linear-gradient(135deg, #E50914 0%, #ec4899 52%, #00A8E1 100%);
  background-size: 180% 180%;
  transition: all 300ms ease;
}
.vibe-ott-btn:hover:not(:disabled) { background-position: 100% 50%; transform: translateY(-1px); }

@media (prefers-reduced-motion: reduce) {
  .vibe-ph, .vibe-dice, .vibe-sweep, .vibe-dot, .vb-orb, .vb-blob, .vb-ripple, .vb-ping, .vb-line-flow, .vb-rise, .vb-tok { animation: none !important; }
  .vb-hero { transition: none; }
}
`;

function useVibeStyles() {
  useEffect(() => {
    if (document.getElementById(VIBE_FX_ID)) return;
    const el = document.createElement("style");
    el.id = VIBE_FX_ID;
    el.textContent = VIBE_FX_CSS;
    document.head.appendChild(el);
  }, []);
}

/* ------------------------------------------------------------------ */
/* The orb                                                             */
/* ------------------------------------------------------------------ */

function VibeOrb({ orbRef, state, words, count, pulseKey, hasError, onClick }) {
  return (
    <div className="vb-orbarea">
      <div
        ref={orbRef}
        className="vb-orbwrap"
        data-state={state}
        onClick={onClick}
        role="button"
        tabIndex={-1}
        aria-label="Vibe orb. Click to type your mood."
      >
        <span className="vb-ring vb-ring-1" />
        <span className="vb-ring vb-ring-2" />

        {state === "loading" &&
          [0, 1, 2].map((i) => (
            <span
              key={i}
              className="vb-ripple"
              style={{ animationDelay: `${i * 0.7}s` }}
            />
          ))}
        {state === "typing" && pulseKey > 0 && (
          <span key={pulseKey} className="vb-ping" />
        )}

        <div className="vb-orb">
          <span className="vb-blob vb-blob-1" />
          <span className="vb-blob vb-blob-2" />
          <span className="vb-blob vb-blob-3" />
          <span className="vb-swirl" />
          <span className="vb-glass" />

          <div className="vb-center">
            {state === "loading" ? (
              <>
                <span className="vb-cap">Tuning in</span>
                <span className="flex items-end gap-1" aria-hidden="true">
                  {[0, 1, 2].map((d) => (
                    <span
                      key={d}
                      className="vibe-dot h-1.5 w-1.5 rounded-full bg-white"
                      style={{ animationDelay: `${d * 160}ms` }}
                    />
                  ))}
                </span>
              </>
            ) : state === "typing" ? (
              <span className="vb-cap">Listening</span>
            ) : state === "done" ? (
              <>
                <span className="vb-count">{count}</span>
                <span className="vb-cap">matches</span>
              </>
            ) : hasError ? (
              <>
                <X className="h-6 w-6 text-white/80" />
                <span className="vb-cap">No match</span>
              </>
            ) : (
              <>
                <Wand2 className="h-6 w-6 text-white/90" />
                <span className="vb-cap">Your vibe</span>
              </>
            )}
          </div>
        </div>

        {/* Words the orb is picking up */}
        <div className="vb-orbit" aria-hidden="true">
          {words.map((w, i) => (
            <span
              key={w}
              className="vb-tok"
              style={{
                "--ang": `${(i * 360) / words.length}deg`,
                "--rad": i % 2 ? "41cqw" : "49cqw",
                animationDelay: `${i * 60}ms`,
              }}
            >
              <span>{w}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */

export default function VibePage() {
  const [searchParams] = useSearchParams();
  const urlQuery = searchParams.get("q");

  const [prompt, setPrompt] = useState("");
  const [tokens, setTokens] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const [minRating, setMinRating] = useState(0);
  const [genreFilter, setGenreFilter] = useState("");
  const [sampleIdx, setSampleIdx] = useState(0);

  const [phIdx, setPhIdx] = useState(0);
  const [diceKey, setDiceKey] = useState(0);
  const [recents, setRecents] = useState(loadRecents);
  const [compact, setCompact] = useState(false);

  /* orb state (visual only) */
  const [tint, setTint] = useState(null);
  const [typing, setTyping] = useState(false);
  const [pulseKey, setPulseKey] = useState(0);
  const [searchedPrompt, setSearchedPrompt] = useState("");

  const resultsSectionRef = useRef(null);
  const shouldScrollToResultsRef = useRef(false);
  const inputRef = useRef(null);
  const orbRef = useRef(null);
  const typingTimerRef = useRef(null);

  const reduced = useMemo(
    () =>
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches),
    [],
  );

  useVibeStyles();

  const scrollToResults = useCallback(() => {
    requestAnimationFrame(() => {
      resultsSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }, []);

  const rememberSearch = useCallback((text) => {
    setRecents((prev) => {
      const next = [
        text,
        ...prev.filter((x) => x.toLowerCase() !== text.toLowerCase()),
      ].slice(0, 5);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        /* storage unavailable */
      }
      return next;
    });
  }, []);

  const handleSearch = useCallback(
    async (textToRun, rating = minRating, genre = genreFilter) => {
      const clean = String(textToRun || "").trim();
      if (clean.length < 3) return;
      setPrompt(clean);
      setSearchedPrompt(clean);
      setTyping(false);
      setLoading(true);
      setError("");
      setHasSearched(true);
      shouldScrollToResultsRef.current = true;

      try {
        const res = await getVibeRecommendations({
          prompt: clean,
          top_n: 15,
          min_rating: Number(rating),
          genre_filter: genre || null,
        });
        setTokens(res.processed_tokens || []);
        setRecommendations(res.recommendations || []);
        if ((res.recommendations || []).length > 0) rememberSearch(clean);
      } catch (err) {
        setRecommendations([]);
        setError(err.response?.data?.detail || "No matching movies found.");
      } finally {
        setLoading(false);
      }
    },
    [minRating, genreFilter, rememberSearch],
  );

  useEffect(() => {
    if (!loading && shouldScrollToResultsRef.current) {
      shouldScrollToResultsRef.current = false;
      const timer = setTimeout(() => {
        scrollToResults();
      }, 90);
      return () => clearTimeout(timer);
    }
  }, [loading, recommendations, error, scrollToResults]);

  useEffect(() => {
    if (urlQuery && urlQuery.trim().length >= 3) {
      let cancelled = false;
      Promise.resolve().then(() => {
        if (!cancelled) handleSearch(urlQuery);
      });
      return () => {
        cancelled = true;
      };
    }
  }, [urlQuery, handleSearch]);

  useEffect(() => {
    const id = setInterval(
      () => setPhIdx((i) => (i + 1) % SAMPLE_VIBES.length),
      3800,
    );
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || e.target?.isContentEditable)
        return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => () => clearTimeout(typingTimerRef.current), []);

  const isChipSelected = (chipLabel) =>
    prompt.toLowerCase().includes(chipLabel.toLowerCase());

  const selectedChips = MOOD_CHIPS.filter((c) => isChipSelected(c.label));
  const selectedChipsCount = selectedChips.length;

  const toggleChip = (chipLabel) => {
    setPrompt((prev) => {
      const lower = prev.toLowerCase();
      const target = chipLabel.toLowerCase();
      if (lower.includes(target)) {
        const parts = prev
          .split(",")
          .map((s) => s.trim())
          .filter((s) => s && s.toLowerCase() !== target);
        return parts.join(", ");
      }
      return prev.trim() ? `${prev.trim()}, ${chipLabel}` : chipLabel;
    });
    setTint(null);
    setPulseKey((k) => k + 1);
  };

  const handlePromptChange = (value) => {
    setPrompt(value);
    setTyping(true);
    setPulseKey((k) => k + 1);
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => setTyping(false), 800);
  };

  const runSample = (sample) => {
    setTint(sample.colors);
    handleSearch(sample.text);
  };

  const handleSurpriseMe = () => {
    const nextIdx = (sampleIdx + 1) % SAMPLE_VIBES.length;
    setSampleIdx(nextIdx);
    setDiceKey((k) => k + 1);
    const chosen = SAMPLE_VIBES[nextIdx];
    setPrompt(chosen.text);
    setTint(chosen.colors);
    handleSearch(chosen.text);
  };

  const hasActiveFilters = Boolean(genreFilter) || Number(minRating) > 0;

  const handleResetFilters = () => {
    setGenreFilter("");
    setMinRating(0);
    if (prompt.trim().length >= 3 && hasSearched) {
      handleSearch(prompt, 0, "");
    }
  };

  const onGenreChange = (g) => {
    setGenreFilter(g);
    if (prompt.trim().length >= 3 && hasSearched) {
      handleSearch(prompt, minRating, g);
    }
  };

  const onRatingChange = (r) => {
    const nextRating = Number(r) || 0;
    setMinRating(nextRating);
    if (prompt.trim().length >= 3 && hasSearched) {
      handleSearch(prompt, nextRating, genreFilter);
    }
  };

  const editVibe = () => {
    inputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    inputRef.current?.focus({ preventScroll: true });
  };

  /* ------------------------- orb colours & state ------------------------- */
  const base = tint || DEFAULT_TINT;
  const chipColors = selectedChips.map((c) => c.color);
  const orbColors = chipColors.length
    ? [chipColors[0], chipColors[1] || chipColors[0], chipColors[2] || base[1]]
    : [base[0], base[1], base[2] || base[1]];

  const promptDirty = prompt.trim() !== searchedPrompt;
  const orbState = loading
    ? "loading"
    : typing
      ? "typing"
      : hasSearched && recommendations.length > 0 && !promptDirty
        ? "done"
        : "idle";

  const liveWords = useMemo(() => liveWordsOf(prompt), [prompt]);
  const orbitWords = (
    !loading && tokens.length > 0 && !promptDirty && hasSearched
      ? tokens.map(String).slice(0, 8)
      : liveWords
  ).filter(Boolean);

  useOrbSpin(orbRef, orbState, reduced);

  const gridClass = compact
    ? "grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-5 lg:grid-cols-5 xl:grid-cols-6"
    : "grid grid-cols-2 gap-5 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4 xl:grid-cols-5";

  return (
    <div className="relative min-h-screen overflow-x-clip bg-black/30">
      <div className="mx-auto max-w-7xl space-y-12 px-5 pt-16 pb-28 sm:px-8 md:pt-10 lg:px-10">
        {/* ============================================================ */}
        {/* 1. COMPACT VIBE ORB + MOOD WHEEL (SINGLE SCREEN ALIGNMENT)   */}
        {/* ============================================================ */}
        <header
          className="vb-hero relative space-y-4"
          style={{
            "--c1": orbColors[0],
            "--c2": orbColors[1],
            "--c3": orbColors[2],
          }}
        >
          {/* soft colour wash that follows the orb */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-16 -z-10 mx-auto h-[340px] max-w-3xl rounded-full opacity-[0.16] blur-[90px]"
            style={{
              background:
                "radial-gradient(closest-side, var(--c1), var(--c2) 55%, transparent)",
            }}
          />

          <div className="vb-rise mx-auto max-w-8xl space-y-2 text-center">
            <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-slate-300 uppercase">
              <Wand2 className="h-3.5 w-3.5 text-[#38bdf8]" />
              Vibe search
              <span className="h-1 w-1 rounded-full bg-slate-500" />
              <span className="font-medium tracking-normal normal-case text-slate-400">
                45,000+ titles
              </span>
            </div>

            <h1 className="font-display text-3xl leading-[1.06] font-extrabold tracking-tight text-white sm:text-5xl lg:text-[52px]">
              Describe the mood.{" "}
              <span className="text-slate-400">We&apos;ll find the film.</span>
            </h1>

            <p className="mx-auto max-w-xl text-xs leading-relaxed text-slate-300/85 sm:text-sm">
              Type a feeling or a half-remembered plot and watch the orb pick up
              your words. Tap mood tags to mix its colour.
            </p>
          </div>

          <div className="vb-stage">
            {/* Lines from every chosen mood into the orb (desktop wheel) */}
            <svg
              className="vb-lines"
              viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
              aria-hidden="true"
            >
              {MOOD_CHIPS.map((chip, i) =>
                isChipSelected(chip.label) ? (
                  <g key={chip.label}>
                    <path
                      d={chipLine(i)}
                      className="vb-line-base"
                      stroke={chip.color}
                    />
                    <path
                      d={chipLine(i)}
                      className="vb-line-flow"
                      stroke={chip.color}
                    />
                  </g>
                ) : null,
              )}
            </svg>

            <VibeOrb
              orbRef={orbRef}
              state={orbState}
              words={orbitWords}
              count={recommendations.length}
              pulseKey={pulseKey}
              hasError={Boolean(error) && hasSearched}
              onClick={() => inputRef.current?.focus()}
            />

            {/* Mood wheel: round the orb on desktop, a tidy list elsewhere */}
            <div className="vb-chips" role="group" aria-label="Vibe tags">
              {MOOD_CHIPS.map((chip, i) => {
                const active = isChipSelected(chip.label);
                const pos = chipPos(i);
                return (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => toggleChip(chip.label)}
                    aria-pressed={active}
                    style={{ "--x": `${pos.px}%`, "--y": `${pos.py}%` }}
                    className={`vb-chip inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                      active
                        ? `border-transparent bg-gradient-to-r ${chip.activeClass} text-white shadow-[0_8px_22px_-8px_rgba(0,0,0,0.8)]`
                        : "border-white/14 bg-[#0c1020]/80 text-slate-200 backdrop-blur-md hover:border-white/40 hover:bg-white/[0.1] hover:text-white"
                    }`}
                  >
                    {active ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: chip.color }}
                      />
                    )}
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-center text-xs font-medium text-slate-400">
            {selectedChipsCount > 0
              ? `${selectedChipsCount} vibe${selectedChipsCount > 1 ? "s" : ""} mixed into the orb`
              : "Tap tags to mix & match moods"}
          </p>

          {/* Search console */}
          <div className="vb-rise relative mx-auto max-w-3xl rounded-3xl border border-white/12 bg-[#0b0f1d]/85 p-4 backdrop-blur-2xl sm:p-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSearch(prompt);
              }}
              className="vibe-field flex flex-col gap-2.5 rounded-2xl border border-white/15 bg-[#070a14]/90 p-2 sm:flex-row sm:items-center"
            >
              <div className="relative flex flex-1 items-center">
                <Search className="pointer-events-none absolute left-4 h-5 w-5 text-[#38bdf8]" />
                <input
                  ref={inputRef}
                  type="text"
                  value={prompt}
                  onChange={(e) => handlePromptChange(e.target.value)}
                  aria-label="Describe a mood, setting, or plot idea"
                  className="relative z-[1] w-full rounded-xl bg-transparent py-3 pr-12 pl-12 text-base text-white outline-none sm:text-[17px]"
                />

                {!prompt && (
                  <span
                    key={phIdx}
                    aria-hidden="true"
                    className="vibe-ph pointer-events-none absolute right-12 left-12 truncate text-sm text-slate-400 sm:text-base"
                  >
                    Try: &ldquo;{SAMPLE_VIBES[phIdx].text}&rdquo;
                  </span>
                )}

                {prompt ? (
                  <button
                    type="button"
                    onClick={() => {
                      setPrompt("");
                      setError("");
                      inputRef.current?.focus();
                    }}
                    aria-label="Clear prompt"
                    className="absolute right-2.5 z-[2] flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-rose-500/20 hover:text-rose-300"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : (
                  <kbd className="absolute right-3 z-[2] hidden h-6 min-w-6 items-center justify-center rounded-md border border-white/20 bg-white/[0.06] px-1.5 text-[11px] font-bold text-slate-300 sm:inline-flex">
                    /
                  </kbd>
                )}
              </div>

              <button
                type="submit"
                disabled={loading || prompt.trim().length < 3}
                className="vibe-ott-btn inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl px-7 text-sm font-bold text-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {loading ? (
                  <>
                    Matching
                    <span className="flex items-end gap-0.5" aria-hidden="true">
                      {[0, 1, 2].map((d) => (
                        <span
                          key={d}
                          className="vibe-dot h-1.5 w-1.5 rounded-full bg-white"
                          style={{ animationDelay: `${d * 160}ms` }}
                        />
                      ))}
                    </span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Find Matches
                  </>
                )}
              </button>
            </form>

            <div
              aria-hidden="true"
              className={`mt-3 h-[2px] w-full overflow-hidden rounded-full bg-white/10 transition-opacity ${
                loading ? "opacity-100" : "opacity-0"
              }`}
            >
              <span className="vibe-sweep block h-full w-1/3 bg-gradient-to-r from-[#E50914] via-[#ec4899] to-[#00A8E1]" />
            </div>

            <span className="sr-only" role="status" aria-live="polite">
              {loading
                ? "Finding matches"
                : hasSearched && recommendations.length > 0
                  ? `${recommendations.length} matches ready`
                  : ""}
            </span>

            {/* Filters & Surprise */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 pr-1 text-xs font-semibold text-slate-300">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#38bdf8]" />
                  Refine
                </span>

                <SelectDropdown
                  label="Genre"
                  value={genreFilter}
                  options={GENRE_OPTIONS}
                  onChange={onGenreChange}
                />

                <SelectDropdown
                  label="Min Rating"
                  value={Number(minRating)}
                  options={RATING_OPTIONS}
                  onChange={onRatingChange}
                />

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/35 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25 hover:text-white"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleSurpriseMe}
                disabled={loading}
                className="group inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.06] px-4 py-2 text-xs font-bold text-white transition hover:border-white/50 hover:bg-white/[0.14] disabled:opacity-50"
              >
                <Shuffle
                  key={diceKey}
                  className={`h-3.5 w-3.5 text-[#38bdf8] ${diceKey > 0 ? "vibe-dice" : ""}`}
                />
                Surprise me
              </button>
            </div>

            {recents.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
                <span className="inline-flex items-center gap-1.5 pr-1 text-[11px] font-bold tracking-[0.2em] text-slate-400 uppercase">
                  <Clock className="h-3.5 w-3.5 text-[#c084fc]" />
                  Recent
                </span>
                {recents.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleSearch(r)}
                    title={r}
                    className="max-w-[240px] truncate rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 text-xs font-medium text-slate-200 transition hover:border-white/40 hover:bg-white/[0.12] hover:text-white"
                  >
                    {r}
                  </button>
                ))}
              </div>
            )}
          </div>
        </header>

        {/* ============================================================ */}
        {/* 2. READY-MADE VIBES                                           */}
        {/* ============================================================ */}
        <section className="mx-auto max-w-7xl space-y-5">
          <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
                Ready-made vibes
              </h2>
              <p className="mt-1 text-xs text-slate-400 sm:text-sm">
                Tap one and the orb tunes itself to the mood.
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-400">
              {SAMPLE_VIBES.length} vibes
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {SAMPLE_VIBES.map((sample, i) => (
              <button
                key={sample.text}
                type="button"
                onClick={() => runSample(sample)}
                style={{ animationDelay: `${i * 45}ms` }}
                className={`group animate-fade-up flex min-h-[176px] flex-col justify-between rounded-2xl border border-white/10 bg-gradient-to-br ${sample.gradient} p-6 text-left backdrop-blur-md transition duration-300 hover:-translate-y-1.5 ${sample.border}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full shadow-[inset_0_0_0_1px_rgba(255,255,255,0.18)] transition duration-500 group-hover:scale-110 group-hover:rotate-[24deg]"
                      style={{
                        background: `radial-gradient(circle at 30% 28%, ${sample.colors[0]}, transparent 62%), radial-gradient(circle at 72% 70%, ${sample.colors[1]}, transparent 64%), #0a0d16`,
                      }}
                    >
                      <span className="absolute inset-0 rounded-full bg-gradient-to-br from-white/25 to-transparent" />
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wider uppercase ${sample.badge}`}
                    >
                      {sample.tag}
                    </span>
                  </div>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition group-hover:scale-110 group-hover:bg-white group-hover:text-black">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>

                <p className="my-3 line-clamp-2 text-[15px] leading-snug font-semibold text-slate-100 group-hover:text-white">
                  &ldquo;{sample.text}&rdquo;
                </p>

                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold tracking-wider text-slate-300/80 uppercase transition group-hover:text-white">
                    Stream this vibe
                  </span>
                  <span className="text-xs font-bold text-white/30 group-hover:text-white/70">
                    #{String(i + 1).padStart(2, "0")}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* ============================================================ */}
        {/* 3. RESULTS STAGE (SCROLLABLE MATCHES + STICKY FILTER/SEARCH)  */}
        {/* ============================================================ */}
        <div ref={resultsSectionRef} className="scroll-mt-4 space-y-6">
          {error && (
            <div
              role="alert"
              className="animate-fade-up flex flex-col justify-between gap-4 rounded-2xl border border-[#E50914]/40 bg-gradient-to-r from-[#E50914]/15 to-[#0d1222] p-5 sm:flex-row sm:items-center"
            >
              <div>
                <p className="font-bold text-white">
                  Nothing matched that exact vibe
                </p>
                <p className="mt-1 text-sm text-rose-200/85">{error}</p>
              </div>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-[#E50914] px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-600 sm:self-auto"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Clear filters
                </button>
              )}
            </div>
          )}

          {/* Words the matcher actually used */}
          {tokens.length > 0 && !loading && (
            <div className="animate-fade-up flex flex-wrap items-center gap-2 rounded-2xl border border-white/12 bg-white/[0.03] px-4 py-3">
              <span className="pr-1 text-[11px] font-bold tracking-[0.2em] text-slate-300 uppercase">
                Vibe signals
              </span>
              {tokens.map((t, i) => (
                <span
                  key={`${t}-${i}`}
                  className="rounded-full border border-white/20 bg-white/[0.07] px-3 py-1 text-xs font-semibold text-white"
                >
                  {t}
                </span>
              ))}
            </div>
          )}

          {loading ? (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="h-7 w-48 animate-pulse rounded-lg bg-white/10" />
                  <div className="h-3.5 w-64 animate-pulse rounded bg-white/10" />
                </div>
                <div className="h-8 w-28 animate-pulse rounded-full bg-white/10" />
              </div>
              <SkeletonGrid count={10} />
            </div>
          ) : recommendations.length > 0 ? (
            <section className="space-y-5">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                <div>
                  <h2 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                    Matched films
                  </h2>
                  {prompt && (
                    <p className="mt-1 line-clamp-1 text-sm text-slate-300">
                      Curated for &ldquo;{prompt}&rdquo;
                    </p>
                  )}
                </div>
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-bold tracking-wider text-emerald-300 uppercase">
                  {recommendations.length} matches ready
                </span>
              </div>

              {/* Sticky filter & vibe-edit toolbar while scrolling matches */}
              <div className="sticky top-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#0b1021]/92 px-4 py-3 backdrop-blur-xl">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={editVibe}
                    title="Edit your vibe"
                    className="inline-flex max-w-[240px] items-center gap-2 rounded-full border border-white/20 bg-white/[0.07] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:border-white/45 hover:bg-white/[0.14]"
                  >
                    <Search className="h-3.5 w-3.5 shrink-0 text-[#38bdf8]" />
                    <span className="truncate">{prompt || "Edit vibe"}</span>
                  </button>

                  <SelectDropdown
                    label="Genre"
                    value={genreFilter}
                    options={GENRE_OPTIONS}
                    onChange={onGenreChange}
                  />
                  <SelectDropdown
                    label="Min Rating"
                    value={Number(minRating)}
                    options={RATING_OPTIONS}
                    onChange={onRatingChange}
                  />
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="inline-flex items-center gap-1 rounded-full border border-rose-400/35 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25 hover:text-white"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reset
                    </button>
                  )}
                </div>

                <div
                  role="group"
                  aria-label="Card density"
                  className="ml-auto flex items-center rounded-full border border-white/15 bg-white/[0.05] p-0.5 text-[11px] font-bold"
                >
                  {[
                    { v: false, l: "Roomy" },
                    { v: true, l: "Compact" },
                  ].map((o) => (
                    <button
                      key={o.l}
                      type="button"
                      onClick={() => setCompact(o.v)}
                      aria-pressed={compact === o.v}
                      className={`rounded-full px-3.5 py-1 transition ${
                        compact === o.v
                          ? "bg-white text-black"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {o.l}
                    </button>
                  ))}
                </div>
              </div>

              <div className={gridClass}>
                {recommendations.map((movie, idx) => (
                  <MovieCard
                    key={`${movie.index}-${movie.title}`}
                    movie={movie}
                    index={idx}
                    showTrailerAction
                  />
                ))}
              </div>

              <details className="group rounded-2xl border border-white/12 bg-gradient-to-r from-[#11172a] to-[#0b1021] px-5 py-4 text-xs text-slate-300">
                <summary className="flex cursor-pointer list-none items-center justify-between font-bold text-white marker:hidden">
                  <span>How are these films matched?</span>
                  <span className="text-[#38bdf8] transition group-open:rotate-180">
                    ▼
                  </span>
                </summary>
                <p className="mt-3 max-w-3xl leading-relaxed text-slate-400">
                  Your prompt is normalized into root keywords, vectorized
                  against our trained TF-IDF vocabulary, and ranked via cosine
                  similarity across plot synopses, genres, and thematic tags.
                </p>
              </details>
            </section>
          ) : (
            !hasSearched && (
              <div className="rounded-3xl border border-dashed border-white/15 px-6 py-14 text-center">
                <h3 className="font-display text-xl font-bold text-white">
                  Your matches will appear here
                </h3>
                <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-300/80 sm:text-sm">
                  Describe a mood above, mix a few tags into the orb, or tap any
                  ready-made vibe to start.
                </p>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
