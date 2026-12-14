import { useState, useEffect, useRef, useMemo } from "react";
import {
  Layers,
  X,
  Sparkles,
  Plus,
  GripVertical,
  Search,
  Star,
  ArrowLeftRight,
  ArrowDown,
  Check,
} from "lucide-react";
import AutocompleteInput from "../components/AutocompleteInput";
import MovieCard from "../components/MovieCard";
import PosterArtwork from "../components/PosterArtwork";
import SkeletonGrid from "../components/SkeletonGrid";
import SelectDropdown from "../components/SelectDropdown";
import {
  getBlendRecommendations,
  fetchMovieDetails,
  fetchFeatured,
} from "../api/movieApi";
import { useMovieContext } from "../context/MovieContext";

const QUICK_BLENDS = [
  ["Inception", "Interstellar"],
  ["The Dark Knight", "Se7en"],
  ["Toy Story", "Finding Nemo"],
];

const RANKING_OPTIONS = [
  { value: "pure_similarity", label: "Closest match" },
  { value: "weighted_rating", label: "Rating boost" },
  { value: "popularity_boost", label: "Popularity boost" },
];

const RATING_OPTIONS = [
  { value: 0, label: "Any Rating" },
  { value: 5, label: "5.0+" },
  { value: 6, label: "6.0+" },
  { value: 7, label: "7.0+" },
  { value: 8, label: "8.0+" },
];

const TOP_N_OPTIONS = [
  { value: 8, label: "8 Movies" },
  { value: 12, label: "12 Movies" },
  { value: 16, label: "16 Movies" },
  { value: 20, label: "20 Movies" },
];

/* ================================================================== */
/* BLEND MACHINE: layout, geometry and styles                          */
/* ================================================================== */

/* How long the mixing sequence lasts at minimum (ms). The results only
   appear once BOTH this animation and the real API call have finished. */
const MIX_MS = 2700;
const T_TRAVEL = 400; // posters start flying in
const T_GRIND = 1450; // chamber starts grinding
const REVEAL_DELAY = 750; // pause on "Your blend is ready" before results

/* Spin speed of the machine rings (degrees per second) for each stage */
const SPIN = {
  ready: 5,
  activate: 70,
  travel: 130,
  grind: 240,
  wait: 170,
  done: 0,
};

const ACTIVE_STAGES = ["activate", "travel", "grind", "wait"];

/* Every composition is described in "units" of an SVG viewBox. The same
   numbers drive the CSS positions, the curved paths and the fly-in vectors,
   so posters, lines and chamber always line up on every screen size.
   c = chamber centre, R = chamber radius, w/h = poster size,
   pos = poster centres in slot order (A, B, C, D). */
const LAYOUTS = {
  mobile: {
    vb: [600, 800],
    2: {
      c: [300, 400],
      R: 112,
      w: 175,
      h: 262,
      pos: [
        [300, 152],
        [300, 648],
      ],
    },
    3: {
      c: [300, 410],
      R: 125,
      w: 165,
      h: 248,
      pos: [
        [100, 150],
        [500, 150],
        [300, 670],
      ],
    },
    4: {
      c: [300, 400],
      R: 150,
      w: 170,
      h: 255,
      pos: [
        [100, 150],
        [500, 150],
        [100, 650],
        [500, 650],
      ],
    },
  },
  desktop: {
    vb: [1000, 470],
    2: {
      c: [500, 235],
      R: 165,
      w: 140,
      h: 210,
      pos: [
        [170, 235],
        [830, 235],
      ],
    },
    3: {
      c: [500, 175],
      R: 138,
      w: 125,
      h: 188,
      pos: [
        [155, 118],
        [845, 118],
        [500, 372],
      ],
    },
    4: {
      c: [500, 235],
      R: 170,
      w: 125,
      h: 188,
      pos: [
        [145, 118],
        [855, 118],
        [145, 352],
        [855, 352],
      ],
    },
  },
};

const ROTS = [-16, 16, 14, -14];

function pct(v) {
  return `${v.toFixed(3)}%`;
}

function buildLayoutCss() {
  let mobile = "";
  let desktop = "";
  for (const [key, L] of [
    ["mobile", LAYOUTS.mobile],
    ["desktop", LAYOUTS.desktop],
  ]) {
    const [W, H] = L.vb;
    let css = "";
    for (const n of [2, 3, 4]) {
      const { c, R, w, h, pos } = L[n];
      css += `.bm-C${n}{left:${pct(((c[0] - R) / W) * 100)};top:${pct(((c[1] - R) / H) * 100)};width:${pct(((2 * R) / W) * 100)};height:${pct(((2 * R) / H) * 100)}}`;
      pos.forEach(([px, py], i) => {
        css += `.bm-L${n}-${i}{left:${pct(((px - w / 2) / W) * 100)};top:${pct(((py - h / 2) / H) * 100)};width:${pct((w / W) * 100)};height:${pct((h / H) * 100)};--tx:${pct(((c[0] - px) / w) * 100)};--ty:${pct(((c[1] - py) / h) * 100)};--rot:${ROTS[i]}deg;--d:${(i * 0.1).toFixed(2)}s}`;
      });
    }
    if (key === "mobile") mobile = css;
    else desktop = css;
  }
  return `${mobile}@media (min-width:640px){${desktop}}`;
}

/* Curved path from the inner edge of a poster to the rim of the chamber */
function buildPath(cfg, i) {
  const [cx, cy] = cfg.c;
  const [px, py] = cfg.pos[i];
  const { w, h, R } = cfg;
  const vertical = Math.abs(px - cx) < w;
  let sx;
  let sy;
  if (vertical) {
    sx = px;
    sy = py < cy ? py + h / 2 : py - h / 2;
  } else {
    sx = px < cx ? px + w / 2 : px - w / 2;
    sy = py;
  }
  const ang = Math.atan2(py - cy, px - cx);
  const ex = cx + R * Math.cos(ang) * 0.99;
  const ey = cy + R * Math.sin(ang) * 0.99;
  const dist = Math.hypot(ex - sx, ey - sy);
  const dx = (cx - ex) / R;
  const dy = (cy - ey) / R;
  const flat = Math.abs(sy - ey) < 8 && !vertical;
  const bow = flat ? (i % 2 ? -1 : 1) * 42 : 0;
  let c1x;
  let c1y;
  if (vertical) {
    c1x = sx + (Math.abs(sx - ex) < 8 ? (i % 2 ? -1 : 1) * 42 : 0);
    c1y = sy + (ey - sy) * 0.45;
  } else {
    c1x = sx + (ex - sx) * 0.45;
    c1y = sy + bow;
  }
  const c2x = ex - dx * dist * 0.35;
  const c2y = ey - dy * dist * 0.35 + bow * 0.8;
  const f = (v) => v.toFixed(1);
  return `M${f(sx)} ${f(sy)} C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(ex)} ${f(ey)}`;
}

const BLEND_FX_ID = "blend-page-fx-v3";
const BASE_CSS = `
@keyframes bl-slide { 0% { transform: translateX(-100%); } 100% { transform: translateX(260%); } }
@keyframes bl-rise { 0% { opacity: 0; transform: translateY(14px); } 100% { opacity: 1; transform: translateY(0); } }
@keyframes bl-pop { 0% { transform: scale(.85); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
.bl-loadbar { animation: bl-slide 1.2s cubic-bezier(.4,0,.2,1) infinite; }
.bl-rise { animation: bl-rise 520ms cubic-bezier(.22,1,.36,1) both; }
.bl-pop { animation: bl-pop 320ms cubic-bezier(.3,1.4,.5,1) both; }
.bl-ambient { transition: background-image 600ms, opacity 600ms; }

/* ---------- Blend machine ---------- */
@keyframes bm-fly {
  0%   { transform: translate(0,0) scale(1) rotate(0deg); opacity: 1; }
  14%  { transform: translate(calc(var(--tx) * .03), calc(var(--ty) * .03 - 3%)) scale(1.05) rotate(calc(var(--rot) * -.25)); opacity: 1; }
  68%  { transform: translate(calc(var(--tx) * .8), calc(var(--ty) * .8)) scale(.5) rotate(var(--rot)); opacity: 1; }
  100% { transform: translate(var(--tx), var(--ty)) scale(.16) rotate(calc(var(--rot) * 2)); opacity: 0; }
}
@keyframes bm-return {
  0%   { transform: translate(var(--tx), var(--ty)) scale(.16) rotate(calc(var(--rot) * 2)); opacity: 0; }
  100% { transform: translate(0,0) scale(1) rotate(0deg); opacity: 1; }
}
@keyframes bm-appear {
  0%   { transform: translateY(14px) scale(.94); opacity: 0; }
  100% { transform: translateY(0) scale(1); opacity: 1; }
}
@keyframes bm-dash { to { stroke-dashoffset: -64; } }
@keyframes bm-pulse {
  0%   { transform: scale(.6); opacity: .65; }
  100% { transform: scale(1.18); opacity: 0; }
}
@keyframes bm-core {
  0%,100% { transform: scale(.8); opacity: .6; }
  50%     { transform: scale(1.15); opacity: 1; }
}

.bm { position: relative; width: 100%; max-width: 980px; margin: 0 auto; --a: 0deg; }
.bm-stage { position: relative; width: 100%; aspect-ratio: 600 / 800; }
@media (min-width: 640px) { .bm-stage { aspect-ratio: 1000 / 470; } }

.bm-svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 5; overflow: visible; }
.bm-slot { position: absolute; z-index: 10; container-type: inline-size; }
.bm-poster { position: absolute; inset: 0; will-change: transform, opacity; }
.bm-chamber { position: absolute; z-index: 20; container-type: size; pointer-events: none; }
.bm-locked { pointer-events: none; }

/* Posters fly into the chamber, and glide back out when the blend is ready */
.bm[data-stage="ready"] .bm-poster { animation: bm-appear 520ms cubic-bezier(.22,1,.36,1) var(--d) both; }
.bm[data-stage="travel"] .bm-slot:not(.bm-empty) .bm-poster,
.bm[data-stage="grind"] .bm-slot:not(.bm-empty) .bm-poster,
.bm[data-stage="wait"] .bm-slot:not(.bm-empty) .bm-poster {
  animation: bm-fly 950ms cubic-bezier(.55,0,.25,1) var(--d) both;
}
.bm[data-stage="done"] .bm-slot:not(.bm-empty) .bm-poster {
  animation: bm-return 820ms cubic-bezier(.2,.8,.2,1) 900ms both;
}
.bm[data-stage="activate"] .bm-slot.bm-empty .bm-poster,
.bm[data-stage="travel"] .bm-slot.bm-empty .bm-poster,
.bm[data-stage="grind"] .bm-slot.bm-empty .bm-poster,
.bm[data-stage="wait"] .bm-slot.bm-empty .bm-poster { opacity: .3; transition: opacity .5s; }

/* Flow lines */
.bm-line-base { fill: none; stroke: rgba(255,255,255,.16); stroke-width: 1.5px; stroke-dasharray: 3 8; vector-effect: non-scaling-stroke; transition: stroke .8s; }
.bm-line-flow { fill: none; stroke: #bfdbfe; stroke-width: 2.2px; stroke-linecap: round; stroke-dasharray: 10 22; vector-effect: non-scaling-stroke; opacity: 0; transition: opacity .5s; }
.bm[data-stage="activate"] .bm-line-flow,
.bm[data-stage="travel"] .bm-line-flow,
.bm[data-stage="grind"] .bm-line-flow,
.bm[data-stage="wait"] .bm-line-flow { opacity: .85; animation: bm-dash .9s linear infinite; }
.bm[data-stage="done"] .bm-line-base { stroke: rgba(147,197,253,.4); stroke-dasharray: none; }

/* Chamber */
.bm-chamber::before {
  content: ""; position: absolute; inset: 0; border-radius: 50%;
  background: radial-gradient(circle at 50% 40%, #0e121c, #080a10 72%);
  box-shadow: 0 46px 90px -16px rgba(0,0,0,.9), 0 0 0 1px rgba(255,255,255,.05);
}
.bm-metal {
  position: absolute; inset: 0; border-radius: 50%;
  background: conic-gradient(from calc(var(--a) * .5), #1a1e28, #8a94aa, #2a303d, #d3dbea, #2a303d, #6b7590, #1a1e28);
  -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 4.5%), #000 calc(100% - 4.5%));
  mask: radial-gradient(farthest-side, transparent calc(100% - 4.5%), #000 calc(100% - 4.5%));
}
.bm-rings { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.bm-r1 { transform: rotate(calc(var(--a) * -.6)); }
.bm-r2 { transform: rotate(calc(var(--a) * 1.8)); }
.bm-r3 { transform: rotate(calc(var(--a) * -1.2)); }
.bm-trails { opacity: .28; transition: opacity .8s; }
.bm[data-stage="activate"] .bm-trails, .bm[data-stage="travel"] .bm-trails,
.bm[data-stage="grind"] .bm-trails, .bm[data-stage="wait"] .bm-trails { opacity: 1; }
.bm[data-stage="done"] .bm-trails { opacity: .5; }

.bm-pulse { position: absolute; inset: 4%; border-radius: 50%; border: 1px solid rgba(147,197,253,.6); opacity: 0; }
.bm[data-stage="activate"] .bm-pulse { animation: bm-pulse 900ms ease-out 2; }

.bm-glass {
  position: absolute; inset: 17%; border-radius: 50%; overflow: hidden;
  background: radial-gradient(circle at 35% 30%, #161c2d, #090c14 72%);
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.09), inset 0 12px 40px rgba(0,0,0,.65), inset 0 -10px 30px rgba(96,165,250,.09);
}
.bm-glare { position: absolute; inset: 0; border-radius: 50%; pointer-events: none; background: linear-gradient(135deg, rgba(255,255,255,.11), transparent 38%); z-index: 3; }

.bm-collage { position: absolute; inset: 0; opacity: 0; transform: rotate(calc(var(--a) * .9)); transition: opacity .7s ease; }
.bm[data-stage="grind"] .bm-collage, .bm[data-stage="wait"] .bm-collage { opacity: 1; }
.bm[data-stage="done"] .bm-collage { opacity: .95; }
.bm-mix {
  position: absolute; left: 50%; top: 50%; width: 64%; height: 64%; margin: -32% 0 0 -32%;
  mix-blend-mode: screen;
  transform: rotate(var(--ang)) translateY(-36%) scale(1.05);
  transition: transform 1.4s cubic-bezier(.45,0,.2,1), filter 1.2s ease;
}
.bm-mix img { width: 100%; height: 100%; object-fit: cover; border-radius: 12%; display: block; }
.bm[data-stage="grind"] .bm-mix, .bm[data-stage="wait"] .bm-mix { transform: rotate(var(--ang)) translateY(-14%) scale(.92); }
.bm[data-stage="done"] .bm-mix { transform: rotate(var(--ang)) translateY(-3%) scale(.95); filter: blur(11px) saturate(1.3); }

.bm-center { position: absolute; inset: 0; z-index: 4; }
.bm-c { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 2.4cqw; padding: 10%; transition: opacity .5s; }
.bm-c-ready { opacity: 1; }
.bm-c-busy, .bm-c-done { opacity: 0; }
.bm[data-stage]:not([data-stage="ready"]) .bm-c-ready { opacity: 0; }
.bm[data-stage="activate"] .bm-c-busy, .bm[data-stage="travel"] .bm-c-busy,
.bm[data-stage="grind"] .bm-c-busy, .bm[data-stage="wait"] .bm-c-busy { opacity: 1; }
.bm[data-stage="done"] .bm-c-done { opacity: 1; transition-delay: .35s; }
.bm-c-done::before { content: ""; position: absolute; inset: 0; background: radial-gradient(closest-side, rgba(5,7,12,.72), transparent); z-index: -1; }
.bm-core { width: 6cqw; height: 6cqw; border-radius: 50%; background: #dbeafe; box-shadow: 0 0 20px 4px rgba(147,197,253,.55); animation: bm-core 1.1s ease-in-out infinite; }
.bm-t1 { font-size: 11px; font-size: clamp(10px, 5cqw, 20px); font-weight: 700; color: #fff; line-height: 1.15; text-shadow: 0 2px 12px rgba(0,0,0,.8); }
.bm-t2 { font-size: 9px; font-size: clamp(8px, 3.4cqw, 13px); font-weight: 500; color: rgba(255,255,255,.65); text-shadow: 0 2px 10px rgba(0,0,0,.8); }
.bm-icon { display: flex; align-items: center; justify-content: center; width: 12cqw; height: 12cqw; border-radius: 50%; border: 1px solid rgba(255,255,255,.22); background: rgba(255,255,255,.06); color: #dbeafe; }
.bm-icon svg { width: 52%; height: 52%; }

@media (prefers-reduced-motion: reduce) {
  .bl-loadbar, .bl-rise, .bl-pop, .bm-poster, .bm-line-flow, .bm-pulse, .bm-core { animation: none !important; }
  .bm-mix, .bm-collage, .bm-c { transition: none !important; }
}
`;

const BLEND_FX_CSS = BASE_CSS + buildLayoutCss();

function useBlendStyles() {
  useEffect(() => {
    if (document.getElementById(BLEND_FX_ID)) return;
    const el = document.createElement("style");
    el.id = BLEND_FX_ID;
    el.textContent = BLEND_FX_CSS;
    document.head.appendChild(el);
  }, []);
}

/* Smoothly speeds the rings up and winds them down (no abrupt stops) */
function useMixerSpin(ref, stage, reduced) {
  const s = useRef({
    a: 0,
    v: SPIN.ready,
    target: SPIN.ready,
    raf: 0,
    last: 0,
  });

  useEffect(() => {
    const st = s.current;
    st.target = SPIN[stage] ?? 0;
    if (reduced) return;
    if (st.raf) return;
    st.last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - st.last) / 1000);
      st.last = now;
      const rate = st.target > st.v ? 4 : 2.2;
      st.v += (st.target - st.v) * (1 - Math.exp(-dt * rate));
      st.a = (st.a + st.v * dt) % 3600;
      ref.current?.style.setProperty("--a", `${st.a.toFixed(2)}deg`);
      if (st.target === 0 && st.v < 0.05) {
        st.raf = 0;
        return;
      }
      st.raf = requestAnimationFrame(tick);
    };
    st.raf = requestAnimationFrame(tick);
  }, [stage, reduced, ref]);

  useEffect(
    () => () => {
      cancelAnimationFrame(s.current.raf);
      s.current.raf = 0;
    },
    [],
  );
}

function initials(name) {
  return String(name || "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

/* ------------------------------------------------------------------ */
/* Small shared pieces                                                 */
/* ------------------------------------------------------------------ */

/* Overlapping round posters, like a shared playlist */
function Avatars({ titles, details, size = 40 }) {
  return (
    <div className="flex items-center">
      {titles.map((t, i) => {
        const src = details[t]?.poster_url;
        return (
          <span
            key={`${t}-${i}`}
            title={t}
            className="bl-pop relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#1b1e27] text-[11px] font-bold text-white/70 ring-2 ring-[#12141a]"
            style={{
              width: size,
              height: size,
              marginLeft: i === 0 ? 0 : -size * 0.28,
              zIndex: titles.length - i,
              animationDelay: `${i * 70}ms`,
            }}
          >
            {src ? (
              <img src={src} alt="" className="h-full w-full object-cover" />
            ) : (
              initials(t)
            )}
          </span>
        );
      })}
    </div>
  );
}

function BlendSummary({ blendList, isMixing, details, done }) {
  const count = blendList.length;
  const each = count >= 2 ? Math.round(100 / count) : 0;
  const names = {
    2: "Two-film blend",
    3: "Three-film blend",
    4: "Four-film blend",
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-black/30 px-4 py-3.5 backdrop-blur-md">
      <div className="flex flex-wrap items-center gap-4">
        {count > 0 && <Avatars titles={blendList} details={details} />}

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-white">
            {count >= 2 ? names[count] : "Pick at least two films"}
            {count >= 2 && (
              <span className="ml-2 text-xs font-medium text-[#8e94a4]">
                {each}% each
              </span>
            )}
          </p>
          <p className="mt-0.5 truncate text-xs text-[#b4b9c4]">
            {count >= 2
              ? blendList.join("  +  ")
              : "Add films below to start blending"}
          </p>
        </div>

        {isMixing && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-white">
            <Sparkles className="h-3 w-3 animate-pulse" />
            Mixing...
          </span>
        )}
        {done && !isMixing && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold text-emerald-300">
            <Check className="h-3 w-3" />
            Blend ready
          </span>
        )}
      </div>

      {isMixing && (
        <div className="absolute inset-x-0 bottom-0 h-[2px] overflow-hidden bg-white/10">
          <div className="bl-loadbar h-full w-2/5 bg-[#60a5fa]" />
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The blend machine                                                   */
/* ------------------------------------------------------------------ */

/* Curved flow lines (one SVG per layout; CSS shows the right one) */
function MixerLines({ layoutKey, n, filled, active, className }) {
  const L = LAYOUTS[layoutKey];
  const cfg = L[n];
  const [W, H] = L.vb;
  return (
    <svg
      className={`bm-svg ${className}`}
      viewBox={`0 0 ${W} ${H}`}
      aria-hidden="true"
    >
      {cfg.pos.map((_, i) => {
        if (!filled[i]) return null;
        const id = `bm-${layoutKey}-${n}-${i}`;
        const d = buildPath(cfg, i);
        return (
          <g key={id}>
            <path id={id} d={d} className="bm-line-base" />
            <path d={d} className="bm-line-flow" />
            {active &&
              [0, 1, 2].map((k) => (
                <circle key={k} r="3.4" fill="#dbeafe">
                  <animateMotion
                    dur="1.5s"
                    begin={`${-k * 0.5}s`}
                    repeatCount="indefinite"
                  >
                    <mpath href={`#${id}`} />
                  </animateMotion>
                </circle>
              ))}
          </g>
        );
      })}
    </svg>
  );
}

function MixerPoster({
  slotKey,
  index,
  n,
  title,
  details,
  weight,
  locked,
  isDropTarget,
  isActiveTarget,
  onDragOver,
  onDragLeave,
  onDrop,
  onClear,
  onSetActiveTarget,
  onAssignViaSearch,
}) {
  const filled = Boolean(title);
  const ring = isDropTarget
    ? "ring-2 ring-[#60a5fa] scale-[1.04]"
    : isActiveTarget
      ? "ring-2 ring-white/70"
      : "";

  return (
    <div
      className={`bm-slot bm-L${n}-${index} ${filled ? "" : "bm-empty"} ${locked ? "bm-locked" : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        onDragOver(slotKey);
      }}
      onDragLeave={() => onDragLeave(slotKey)}
      onDrop={(e) => {
        e.preventDefault();
        onDrop(slotKey, e);
      }}
      onClick={() => onSetActiveTarget(slotKey)}
    >
      <div className="bm-poster">
        {filled ? (
          <div
            className={`group relative h-full w-full cursor-pointer overflow-hidden rounded-xl border border-white/15 bg-black shadow-[0_18px_40px_-12px_rgba(0,0,0,0.9)] transition duration-300 ${ring}`}
          >
            {details ? (
              <PosterArtwork
                movie={{ title, ...details }}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="skeleton h-full w-full" />
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-black/35" />

            <span
              className={`absolute left-[6cqw] top-[6cqw] flex h-[14cqw] w-[14cqw] min-h-[18px] min-w-[18px] items-center justify-center rounded-full text-[10px] font-extrabold ${
                isActiveTarget
                  ? "bg-white text-black"
                  : "bg-black/70 text-white"
              }`}
            >
              {slotKey}
            </span>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClear(slotKey);
              }}
              aria-label={`Clear Movie ${slotKey}`}
              className="absolute right-[6cqw] top-[6cqw] flex h-[14cqw] w-[14cqw] min-h-[20px] min-w-[20px] items-center justify-center rounded-full bg-black/70 text-white transition hover:rotate-90 hover:bg-rose-600"
            >
              <X className="h-3 w-3" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAssignViaSearch(slotKey);
              }}
              aria-label={`Change Movie ${slotKey}`}
              className="absolute right-[6cqw] top-[24cqw] hidden h-[14cqw] w-[14cqw] min-h-[20px] min-w-[20px] items-center justify-center rounded-full bg-black/70 text-white opacity-0 transition hover:bg-white hover:text-black group-hover:opacity-100 sm:flex"
            >
              <Search className="h-3 w-3" />
            </button>

            <div className="absolute inset-x-[7cqw] bottom-[6cqw]">
              <p
                className="line-clamp-2 text-[10px] font-bold leading-tight text-white drop-shadow"
                style={{ fontSize: "clamp(9px, 8.5cqw, 15px)" }}
              >
                {title}
              </p>
              <p
                className="mt-0.5 text-[9px] font-medium text-white/65"
                style={{ fontSize: "clamp(8px, 6.5cqw, 12px)" }}
              >
                {weight}% influence
              </p>
            </div>
          </div>
        ) : (
          <div
            className={`relative flex h-full w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/25 bg-white/[0.03] text-center transition hover:border-white/50 hover:bg-white/[0.06] ${ring}`}
          >
            <span className="font-display text-3xl font-extrabold leading-none text-white/10">
              {slotKey}
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white">
              <Plus className="h-4 w-4" />
            </span>
            <span
              className="px-2 text-[10px] font-semibold text-[#e4e6eb]"
              style={{ fontSize: "clamp(9px, 8cqw, 13px)" }}
            >
              {isDropTarget ? `Drop to set ${slotKey}` : "Add a film"}
            </span>
            {(slotKey === "C" || slotKey === "D") && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClear(slotKey);
                }}
                aria-label={`Remove slot ${slotKey}`}
                className="absolute right-[6cqw] top-[6cqw] flex h-[14cqw] w-[14cqw] min-h-[20px] min-w-[20px] items-center justify-center rounded-full bg-white/10 text-white/80 transition hover:bg-rose-600 hover:text-white"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Chamber({ n, filledTitles, details, stage }) {
  const trailArc = (len, off) => (
    <circle
      r="87"
      fill="none"
      stroke="#bfdbfe"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeDasharray={`${len} ${547 - len}`}
      strokeDashoffset={off}
    />
  );

  return (
    <div className={`bm-chamber bm-C${n}`} aria-hidden="true">
      <div className="bm-metal" />
      <span className="bm-pulse" />

      <svg className="bm-rings" viewBox="-100 -100 200 200">
        <circle
          r="95.4"
          fill="none"
          stroke="rgba(255,255,255,.16)"
          strokeWidth=".6"
        />
        <g className="bm-r1">
          <circle
            r="91.4"
            fill="none"
            stroke="rgba(191,219,254,.55)"
            strokeWidth="2.6"
            strokeDasharray=".7 3.1"
          />
        </g>
        <g className="bm-r2 bm-trails">
          {trailArc(120, 0)}
          {trailArc(48, -290)}
        </g>
        <g className="bm-r3 bm-trails">
          {[0, 60, 120, 180, 240, 300].map((deg, k) => (
            <circle
              key={deg}
              cx={85 * Math.cos((deg * Math.PI) / 180)}
              cy={85 * Math.sin((deg * Math.PI) / 180)}
              r={k % 2 ? 1.1 : 1.7}
              fill="#dbeafe"
            />
          ))}
        </g>
      </svg>

      <div className="bm-glass">
        {/* The films, orbiting and merging inside the chamber */}
        <div className="bm-collage">
          {filledTitles.map((t, i) => {
            const src = details[t]?.poster_url;
            if (!src) return null;
            return (
              <div
                key={`${t}-${i}`}
                className="bm-mix"
                style={{ "--ang": `${(i * 360) / filledTitles.length}deg` }}
              >
                <img src={src} alt="" />
              </div>
            );
          })}
        </div>

        <div className="bm-glare" />

        <div className="bm-center">
          <div className="bm-c bm-c-ready">
            <span className="bm-icon">
              <Layers />
            </span>
            <span className="bm-t1">Ready to blend</span>
            <span className="bm-t2">
              {filledTitles.length}{" "}
              {filledTitles.length === 1 ? "film" : "films"}
            </span>
          </div>

          <div className="bm-c bm-c-busy">
            <span className="bm-core" />
          </div>

          <div className="bm-c bm-c-done">
            <span
              className="bm-icon"
              style={{ color: "#6ee7b7", borderColor: "rgba(110,231,183,.5)" }}
            >
              <Check />
            </span>
            <span className="bm-t1">Your blend is ready</span>
            <span className="bm-t2">Scroll for your matches</span>
          </div>
        </div>
      </div>
    </div>
  );
}

const STAGE_TEXT = {
  ready: "Ready to blend",
  activate: "Starting the mixer…",
  travel: "Pulling your films in…",
  grind: "Blending your films…",
  wait: "Finishing your blend…",
  done: "Your blend is ready",
};

function BlendMixer({
  slotKeys,
  getSlotTitle,
  details,
  weight,
  stage,
  locked,
  reduced,
  dragOverSlot,
  activeSlot,
  setDragOverSlot,
  setActiveSlot,
  onDrop,
  onClear,
  onAssignViaSearch,
}) {
  const rootRef = useRef(null);
  useMixerSpin(rootRef, stage, reduced);

  const n = slotKeys.length;
  const filled = slotKeys.map((k) => Boolean(getSlotTitle(k)));
  const filledTitles = slotKeys.map(getSlotTitle).filter(Boolean);
  const active = ACTIVE_STAGES.includes(stage) && !reduced;

  return (
    <div className="bm" data-stage={stage} ref={rootRef}>
      <div className="bm-stage">
        <MixerLines
          layoutKey="mobile"
          n={n}
          filled={filled}
          active={active}
          className="sm:hidden"
        />
        <MixerLines
          layoutKey="desktop"
          n={n}
          filled={filled}
          active={active}
          className="hidden sm:block"
        />

        {slotKeys.map((key, i) => (
          <MixerPoster
            key={key}
            slotKey={key}
            index={i}
            n={n}
            title={getSlotTitle(key)}
            details={details[getSlotTitle(key)]}
            weight={weight}
            locked={locked}
            isDropTarget={dragOverSlot === key}
            isActiveTarget={activeSlot === key}
            onDragOver={setDragOverSlot}
            onDragLeave={() => setDragOverSlot(null)}
            onDrop={onDrop}
            onClear={onClear}
            onSetActiveTarget={setActiveSlot}
            onAssignViaSearch={onAssignViaSearch}
          />
        ))}

        <Chamber
          n={n}
          filledTitles={filledTitles}
          details={details}
          stage={stage}
        />
      </div>
    </div>
  );
}

/* ================================================================== */

export default function BlendPage() {
  const { watchlist, recentlyViewed, pushToast } = useMovieContext();

  const [movieA, setMovieA] = useState("Inception");
  const [movieB, setMovieB] = useState("Interstellar");
  // Up to 2 extra slots: index 0 -> "C", index 1 -> "D"
  const [extraMovies, setExtraMovies] = useState([]);
  const [activeSlot, setActiveSlot] = useState("A");
  const [dragOverSlot, setDragOverSlot] = useState(null);

  const [rankingMode, setRankingMode] = useState("pure_similarity");
  const [minRating, setMinRating] = useState(0);
  const [topN, setTopN] = useState(12);
  const [recommendations, setRecommendations] = useState([]);
  const [featuredPool, setFeaturedPool] = useState([]);
  const [error, setError] = useState("");
  const [details, setDetails] = useState({});
  const [resultsVisible, setResultsVisible] = useState(false);

  /* Blend lifecycle:  idle -> mixing -> done   (stage drives the visuals) */
  const [phase, setPhase] = useState("idle");
  const [stage, setStage] = useState("ready");
  const [revealed, setRevealed] = useState(false);
  const [refetching, setRefetching] = useState(false);

  const requested = useRef(new Set());
  const searchInputRef = useRef(null);
  const resultsRef = useRef(null);
  const lastToastRef = useRef({ msg: "", t: 0 });
  const runIdRef = useRef(0);
  const phaseRef = useRef("idle");
  const timersRef = useRef([]);
  const pendingAutoRunRef = useRef(false);
  const filtersDirtyRef = useRef(false);
  const filtersMountedRef = useRef(false);

  const reduced = useMemo(
    () =>
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches),
    [],
  );

  useBlendStyles();

  /* One toast at a time: an identical message within 1.5s is ignored */
  const notify = (msg) => {
    const now = Date.now();
    const last = lastToastRef.current;
    if (last.msg === msg && now - last.t < 1500) return;
    lastToastRef.current = { msg, t: now };
    pushToast(msg);
  };

  const setPhaseBoth = (p) => {
    phaseRef.current = p;
    setPhase(p);
  };

  const later = (fn, ms) => {
    const t = setTimeout(fn, ms);
    timersRef.current.push(t);
    return t;
  };
  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  const blendList = useMemo(
    () => [movieA, movieB, ...extraMovies].filter(Boolean),
    [movieA, movieB, extraMovies],
  );
  const blendKey = blendList.join("|");

  const slotKeys = useMemo(() => {
    const keys = ["A", "B"];
    if (extraMovies.length >= 1) keys.push("C");
    if (extraMovies.length >= 2) keys.push("D");
    return keys;
  }, [extraMovies.length]);

  const isMixing = phase === "mixing";

  useEffect(() => {
    let cancelled = false;
    fetchFeatured(12)
      .then((movies) => {
        if (!cancelled) setFeaturedPool(movies || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  /* Track whether the results are on screen (for the floating "see results" pill) */
  useEffect(() => {
    const el = resultsRef.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      ([entry]) => setResultsVisible(entry.isIntersecting),
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  /* Never leave timers or in-flight results behind */
  useEffect(
    () => () => {
      clearTimers();
      runIdRef.current += 1;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const scrollToResults = () => {
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 80);
  };

  const apiParams = () => ({
    titles: [...blendList],
    top_n: topN,
    ranking_mode: rankingMode,
    min_rating: minRating,
  });

  /* Re-rank the SAME mix after a filter change (no animation replay) */
  const refetchSilently = () => {
    const id = ++runIdRef.current;
    setRefetching(true);
    setError("");
    getBlendRecommendations(apiParams())
      .then((res) => {
        if (runIdRef.current !== id) return;
        setRecommendations(res.recommendations || []);
        setRevealed(true);
        setRefetching(false);
      })
      .catch((err) => {
        if (runIdRef.current !== id) return;
        setError(err.response?.data?.detail || "Blend failed.");
        setRefetching(false);
      });
  };

  /* Click "Blend movies": run the animation AND the real API call together.
     Results are revealed only when both have finished. */
  const startBlend = () => {
    if (blendList.length < 2) return;
    if (phaseRef.current === "mixing") return; // ignore rapid repeat clicks

    const id = ++runIdRef.current;
    clearTimers();
    filtersDirtyRef.current = false;

    setPhaseBoth("mixing");
    setStage("activate");
    setError("");
    setRevealed(false);
    setRefetching(false);
    setRecommendations([]);

    const animMs = reduced ? 450 : MIX_MS;
    if (!reduced) {
      later(() => setStage("travel"), T_TRAVEL);
      later(() => setStage("grind"), T_GRIND);
    }
    const animDone = new Promise((resolve) => later(resolve, animMs));

    const api = getBlendRecommendations(apiParams())
      .then((res) => ({ ok: true, res }))
      .catch((err) => ({ ok: false, err }));

    // If the server fails, stop the show right away instead of making the user wait
    api.then((r) => {
      if (r.ok || runIdRef.current !== id) return;
      runIdRef.current += 1;
      clearTimers();
      setError(r.err?.response?.data?.detail || "Blend failed.");
      setPhaseBoth("idle");
      setStage("ready");
    });

    // Animation finished first? Keep a calm "finishing" state until the API answers
    animDone.then(() => {
      if (runIdRef.current === id && phaseRef.current === "mixing") {
        setStage("wait");
      }
    });

    Promise.all([api, animDone]).then(([r]) => {
      if (runIdRef.current !== id || !r.ok) return;
      setRecommendations(r.res.recommendations || []);
      setPhaseBoth("done");
      setStage("done");
      later(
        () => {
          if (runIdRef.current !== id) return;
          setRevealed(true);
          scrollToResults();
          if (filtersDirtyRef.current) {
            filtersDirtyRef.current = false;
            refetchSilently();
          }
        },
        reduced ? 0 : REVEAL_DELAY,
      );
    });
  };

  /* Any change to the selected films cancels the run and resets the machine */
  useEffect(() => {
    runIdRef.current += 1;
    clearTimers();
    filtersDirtyRef.current = false;
    setPhaseBoth("idle");
    setStage("ready");
    setRevealed(false);
    setRefetching(false);
    setRecommendations([]);
    setError("");

    if (pendingAutoRunRef.current && blendList.length >= 2) {
      pendingAutoRunRef.current = false;
      startBlend();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blendKey]);

  /* Changing ranking / rating / count after a blend re-ranks the same mix */
  useEffect(() => {
    if (!filtersMountedRef.current) {
      filtersMountedRef.current = true;
      return;
    }
    if (phaseRef.current === "done") refetchSilently();
    else if (phaseRef.current === "mixing") filtersDirtyRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rankingMode, minRating, topN]);

  useEffect(() => {
    blendList.forEach((t) => {
      if (requested.current.has(t)) return;
      requested.current.add(t);
      fetchMovieDetails(t)
        .then((d) => setDetails((prev) => ({ ...prev, [t]: d })))
        .catch(() => {});
    });
  }, [blendList]);

  /* The slot visibly changes on screen, so only real problems get a toast */
  const handleAddExtraSlot = () => {
    if (isMixing) return;
    if (extraMovies.length >= 2) {
      notify("Maximum 4 movies (A, B, C, D) in a blend");
      return;
    }
    const nextSlotKey = extraMovies.length === 0 ? "C" : "D";
    setExtraMovies((prev) => [...prev, ""]);
    setActiveSlot(nextSlotKey);
    setTimeout(() => searchInputRef.current?.focus(), 0);
  };

  const assignMovieToSlot = (slotKey, title) => {
    if (!title) return;
    const clean = (
      typeof title === "string" ? title : title?.title || ""
    ).trim();
    if (!clean) return;

    const alreadyExists = blendList.some(
      (item) => item.toLowerCase() === clean.toLowerCase(),
    );
    if (alreadyExists) {
      const currentTitleForSlot =
        slotKey === "A"
          ? movieA
          : slotKey === "B"
            ? movieB
            : slotKey === "C"
              ? extraMovies[0]
              : extraMovies[1];
      if (currentTitleForSlot?.toLowerCase() !== clean.toLowerCase()) {
        notify(`"${clean}" is already in the blend`);
        return;
      }
    }

    if (slotKey === "A") {
      if (clean.toLowerCase() === movieB.toLowerCase()) {
        setMovieB(movieA);
      }
      setMovieA(clean);
      setActiveSlot("B");
    } else if (slotKey === "B") {
      if (clean.toLowerCase() === movieA.toLowerCase()) {
        setMovieA(movieB);
      }
      setMovieB(clean);
      setActiveSlot(extraMovies.length > 0 ? "C" : "A");
    } else if (slotKey === "C") {
      setExtraMovies((prev) => {
        const next = [...prev];
        next[0] = clean;
        return next;
      });
      setActiveSlot(extraMovies.length >= 2 ? "D" : "A");
    } else if (slotKey === "D") {
      setExtraMovies((prev) => {
        const next = [...prev];
        next[1] = clean;
        return next;
      });
      setActiveSlot("A");
    }
  };

  const handleClearSlot = (slotKey) => {
    if (slotKey === "A") {
      setMovieA("");
      setActiveSlot("A");
      setRecommendations([]);
    } else if (slotKey === "B") {
      setMovieB("");
      setActiveSlot("B");
      setRecommendations([]);
    } else if (slotKey === "C") {
      setExtraMovies((prev) => prev.slice(1));
      if (activeSlot === "C" || activeSlot === "D") setActiveSlot("A");
    } else if (slotKey === "D") {
      setExtraMovies((prev) => prev.slice(0, 1));
      if (activeSlot === "D") setActiveSlot("A");
    }
  };

  const handleDropOnSlot = (slotKey, e) => {
    setDragOverSlot(null);
    const title = e.dataTransfer?.getData("text/plain");
    if (title) assignMovieToSlot(slotKey, title);
  };

  const swapAB = () => {
    setMovieA(movieB);
    setMovieB(movieA);
  };

  const applyPreset = (pair) => {
    const sameAsNow =
      extraMovies.length === 0 && movieA === pair[0] && movieB === pair[1];
    setActiveSlot("A");
    if (sameAsNow) {
      startBlend();
      return;
    }
    pendingAutoRunRef.current = true;
    setMovieA(pair[0]);
    setMovieB(pair[1]);
    setExtraMovies([]);
  };

  const weight = blendList.length ? Math.round(100 / blendList.length) : 0;

  const combinedGenres = useMemo(() => {
    const map = new Map();
    blendList.forEach((t) => {
      (details[t]?.genres || []).forEach((g) => {
        map.set(g, (map.get(g) || 0) + 1);
      });
    });
    return [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([g]) => g)
      .slice(0, 6);
  }, [blendList, details]);

  const topBlendKeywords = useMemo(() => {
    const counts = new Map();
    recommendations.slice(0, 6).forEach((m) => {
      (m.matched_keywords || []).forEach((kw) => {
        counts.set(kw, (counts.get(kw) || 0) + 1);
      });
    });
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([kw]) => kw)
      .slice(0, 8);
  }, [recommendations]);

  const selectableCards = useMemo(() => {
    const seen = new Set();
    const list = [];
    for (const m of [...watchlist, ...recentlyViewed, ...featuredPool]) {
      if (!m?.title) continue;
      const key = m.title.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        list.push(m);
      }
      if (list.length >= 12) break;
    }
    return list;
  }, [watchlist, recentlyViewed, featuredPool]);

  const getSlotTitle = (key) => {
    if (key === "A") return movieA;
    if (key === "B") return movieB;
    if (key === "C") return extraMovies[0] || "";
    return extraMovies[1] || "";
  };

  /* Soft colour wash behind the machine, taken from the chosen posters */
  const ambientPosters = blendList
    .map((t) => details[t]?.poster_url)
    .filter(Boolean);

  const isDone = phase === "done";
  const showResults = isDone && revealed;

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 px-5 pt-20 pb-28 sm:px-10 md:pt-8 lg:px-12">
      {/* Header */}
      <div className="bl-rise flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-sm font-medium text-[#93c5fd]">
            <Layers className="h-4 w-4" />
            <span>Mix 2 to 4 films</span>
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
            Blend
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-[#b4b9c4]">
            Drop up to four films into the machine and CineMatch finds the ones
            that sit right in the middle of them. Search, or drag posters into
            the slots.
          </p>
        </div>

        {/* Starter presets */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#8e94a4]">Try one:</span>
          {QUICK_BLENDS.map((pair) => (
            <button
              key={pair.join("+")}
              type="button"
              disabled={isMixing}
              onClick={() => applyPreset(pair)}
              className="rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-[#e4e6eb] transition hover:-translate-y-0.5 hover:border-white/35 hover:bg-white/10 disabled:opacity-50"
            >
              {pair[0]} <span className="mx-0.5 text-[#8e94a4]">+</span>{" "}
              {pair[1]}
            </button>
          ))}
        </div>
      </div>

      {/* Search bar with slot picker */}
      <div className="bl-rise relative z-30 flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-[#14151a] p-3.5 sm:flex-row sm:items-center">
        <div className="flex shrink-0 flex-wrap items-center gap-1 rounded-full border border-white/10 bg-[#0d0e12] p-1 text-xs">
          {slotKeys.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveSlot(key)}
              className={`rounded-full px-3.5 py-1.5 font-semibold transition ${
                activeSlot === key
                  ? "bg-white text-black"
                  : "text-[#8e94a4] hover:text-white"
              }`}
            >
              {key}
            </button>
          ))}

          {extraMovies.length < 2 && (
            <button
              type="button"
              onClick={handleAddExtraSlot}
              disabled={isMixing}
              aria-label="Add another movie slot"
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 font-semibold text-[#93c5fd] transition hover:bg-white/10 hover:text-white disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <AutocompleteInput
            inputRef={searchInputRef}
            onSelect={(title) => assignMovieToSlot(activeSlot, title)}
            placeholder={`Search a film for Movie ${activeSlot}...`}
          />
        </div>
      </div>

      {/* The blend machine */}
      <section className="bl-rise relative overflow-hidden rounded-3xl border border-white/[0.09] bg-[#0b0d13] p-4 sm:p-5">
        {/* Poster colour wash */}
        {ambientPosters.length > 0 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex opacity-[0.22]"
          >
            {ambientPosters.map((src, i) => (
              <div
                key={`${src}-${i}`}
                className="bl-ambient h-full flex-1 scale-125 bg-cover bg-center blur-[80px] saturate-150"
                style={{ backgroundImage: `url(${src})` }}
              />
            ))}
          </div>
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0b0d13]/40 via-[#0b0d13]/75 to-[#0b0d13]"
        />

        <div className="relative space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-lg font-bold text-white">
                Your mix
              </h2>
              <span className="rounded-full border border-white/12 bg-black/30 px-2.5 py-0.5 text-xs font-medium text-[#b4b9c4]">
                {blendList.length} of 4 films
              </span>
              {extraMovies.length < 2 && (
                <button
                  type="button"
                  onClick={handleAddExtraSlot}
                  disabled={isMixing}
                  className="inline-flex items-center gap-1 rounded-full border border-dashed border-white/25 px-3 py-1 text-xs font-medium text-[#93c5fd] transition hover:border-white/50 hover:bg-white/10 hover:text-white disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Movie {extraMovies.length === 0 ? "C" : "D"}
                </button>
              )}
              {movieA && movieB && (
                <button
                  type="button"
                  onClick={swapAB}
                  disabled={isMixing}
                  title="Swap Movie A and Movie B"
                  aria-label="Swap Movie A and Movie B"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1 text-xs font-medium text-[#e4e6eb] transition hover:border-white/40 hover:bg-white/10 disabled:opacity-40"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  Swap A / B
                </button>
              )}
            </div>
          </div>

          <BlendMixer
            slotKeys={slotKeys}
            getSlotTitle={getSlotTitle}
            details={details}
            weight={weight}
            stage={stage}
            locked={isMixing}
            reduced={reduced}
            dragOverSlot={dragOverSlot}
            activeSlot={activeSlot}
            setDragOverSlot={setDragOverSlot}
            setActiveSlot={setActiveSlot}
            onDrop={handleDropOnSlot}
            onClear={handleClearSlot}
            onAssignViaSearch={(k) => {
              setActiveSlot(k);
              searchInputRef.current?.focus();
            }}
          />

          {/* Status + the main action, always right under the machine */}
          <div className="flex flex-col items-center gap-2.5">
            <p
              role="status"
              aria-live="polite"
              className="text-xs font-medium text-[#b4b9c4]"
            >
              {blendList.length < 2
                ? "Add at least two films to start"
                : STAGE_TEXT[stage]}
            </p>
            <button
              type="button"
              disabled={blendList.length < 2 || isMixing}
              onClick={startBlend}
              className="btn-cinema-primary inline-flex items-center gap-2 rounded-full px-8 py-2.5 text-sm font-semibold disabled:opacity-50"
            >
              <Sparkles
                className={`h-4 w-4 ${isMixing ? "animate-spin" : ""}`}
              />
              {isMixing
                ? "Blending..."
                : isDone
                  ? "Blend again"
                  : "Blend movies"}
            </button>
          </div>

          <BlendSummary
            blendList={blendList}
            isMixing={isMixing}
            done={isDone}
            details={details}
          />

          {/* What the mix is made of */}
          {(combinedGenres.length > 0 || topBlendKeywords.length > 0) && (
            <div className="grid gap-4 border-t border-white/[0.07] pt-4 md:grid-cols-2">
              {combinedGenres.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#8e94a4]">
                    Genres in this mix
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {combinedGenres.map((g) => (
                      <span
                        key={g}
                        className="rounded-full border border-white/12 bg-black/30 px-3 py-1 text-xs text-[#e4e6eb]"
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {topBlendKeywords.length > 0 && showResults && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#8e94a4]">
                    Themes they share
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {topBlendKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="rounded-full border border-[#3b82f6]/25 bg-[#2563eb]/10 px-2.5 py-1 text-xs text-[#93c5fd]"
                      >
                        #{kw}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Quick-pick library */}
      {selectableCards.length > 0 && (
        <section className="space-y-3">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Quick picks
            </h2>
            <p className="text-xs text-[#8e94a4]">
              Drag a poster onto the machine, or hover it and tap a letter.
            </p>
          </div>

          <div className="no-scrollbar -mx-1 flex gap-4 overflow-x-auto px-1 pb-3 pt-1">
            {selectableCards.map((m) => {
              const inBlend = blendList.some(
                (t) => t.toLowerCase() === m.title.toLowerCase(),
              );
              return (
                <div
                  key={`drag-${m.title}`}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", m.title);
                    e.dataTransfer.effectAllowed = "copy";
                  }}
                  className="group w-[140px] shrink-0 cursor-grab active:cursor-grabbing sm:w-[156px]"
                >
                  <div
                    className={`relative aspect-[2/3] overflow-hidden rounded-xl border bg-black transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_18px_36px_-12px_rgba(0,0,0,0.9)] ${
                      inBlend
                        ? "border-[#60a5fa]"
                        : "border-white/10 group-hover:border-white/35"
                    }`}
                  >
                    <PosterArtwork
                      movie={m}
                      className="h-full w-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />

                    <span className="absolute left-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-md bg-black/70 text-white/80 opacity-0 transition group-hover:opacity-100">
                      <GripVertical className="h-3.5 w-3.5" />
                    </span>

                    {inBlend ? (
                      <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#2563eb] text-white shadow">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    ) : (
                      (m.imdb_rating || m.vote_average) && (
                        <span className="absolute right-1.5 top-1.5 inline-flex items-center gap-0.5 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                          <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                          {m.imdb_rating || m.vote_average}
                        </span>
                      )
                    )}

                    {/* Slot buttons slide up on hover (always visible on touch) */}
                    <div className="absolute inset-x-0 bottom-0 flex translate-y-0 gap-1 p-1.5 transition duration-300 md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100">
                      {slotKeys.map((key) => {
                        const isAssigned =
                          getSlotTitle(key).toLowerCase() ===
                          m.title.toLowerCase();
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => assignMovieToSlot(key, m.title)}
                            className={`flex-1 rounded-md py-1.5 text-[11px] font-bold transition ${
                              isAssigned
                                ? "bg-[#2563eb] text-white"
                                : "bg-white/90 text-black hover:bg-white"
                            }`}
                          >
                            {key}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <p className="mt-2 truncate text-xs font-semibold text-[#f4f5f7]">
                    {m.title}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Blend controls */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#14151a] p-3.5">
        <div className="flex flex-wrap items-center gap-1 rounded-full border border-white/10 bg-[#0d0e12] p-1 text-xs">
          {RANKING_OPTIONS.map((o) => (
            <button
              key={o.value}
              type="button"
              onClick={() => setRankingMode(o.value)}
              className={`rounded-full px-4 py-1.5 font-semibold transition ${
                rankingMode === o.value
                  ? "bg-white text-black"
                  : "text-[#8e94a4] hover:text-white"
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <SelectDropdown
            label="Min Rating"
            value={Number(minRating)}
            options={RATING_OPTIONS}
            onChange={(v) => setMinRating(Number(v) || 0)}
            align="right"
          />
          <SelectDropdown
            label="Show"
            value={Number(topN)}
            options={TOP_N_OPTIONS}
            onChange={(v) => setTopN(Number(v))}
            align="right"
          />
        </div>
      </div>

      {error && (
        <div className="animate-fade-up rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {/* Results (revealed only after the machine finishes AND the API answers) */}
      <div ref={resultsRef} className="scroll-mt-20">
        {blendList.length < 2 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-white/15 py-16 text-center">
            <p className="text-base font-semibold text-[#f4f5f7]">
              Pick at least 2 films to blend
            </p>
            <p className="text-xs text-[#8e94a4]">
              Drag posters onto the machine or use the search bar above.
            </p>
          </div>
        ) : refetching ? (
          <SkeletonGrid count={topN} />
        ) : showResults ? (
          <section className="bl-rise space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex items-center gap-4">
                <Avatars titles={blendList} details={details} size={52} />
                <div>
                  <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                    Your blend is ready
                  </h2>
                  <p className="mt-0.5 text-xs text-[#8e94a4]">
                    Films right in the middle of {blendList.join(" + ")}
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 text-xs font-medium text-[#b4b9c4]">
                {recommendations.length} films matched
              </span>
            </div>

            {recommendations.length > 0 ? (
              <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 sm:gap-6">
                {recommendations.map((movie, idx) => (
                  <MovieCard
                    key={`${movie.index}-${movie.title}`}
                    movie={movie}
                    index={idx}
                    showTrailerAction
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-white/15 py-12 text-center text-sm text-[#8e94a4]">
                No films matched. Try a lower minimum rating.
              </div>
            )}
          </section>
        ) : phase === "idle" && !error ? (
          <p className="py-6 text-center text-xs text-[#8e94a4]">
            Press{" "}
            <span className="font-semibold text-[#e4e6eb]">Blend movies</span>{" "}
            to run your films through the machine.
          </p>
        ) : null}
      </div>

      {/* Floating pill: jump down to the results when they are off screen */}
      {showResults &&
        recommendations.length > 0 &&
        !refetching &&
        !resultsVisible && (
          <div className="bl-pop fixed bottom-5 left-1/2 z-40 -translate-x-1/2">
            <button
              type="button"
              onClick={scrollToResults}
              className="flex items-center gap-3 rounded-full border border-white/20 bg-[#0e1118]/90 py-1.5 pl-2 pr-4 shadow-[0_18px_50px_rgba(0,0,0,0.7)] backdrop-blur-2xl transition hover:scale-[1.03] hover:border-white/40"
            >
              <Avatars titles={blendList} details={details} size={30} />
              <span className="text-xs font-semibold text-white">
                {recommendations.length} results ready
              </span>
              <ArrowDown className="h-3.5 w-3.5 text-[#93c5fd]" />
            </button>
          </div>
        )}
    </div>
  );
}
