import { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Play, Layers, Wand2, Cpu, ArrowRight, Volume2 } from "lucide-react";
import { fetchMovieDetails } from "../api/movieApi";
import PosterArtwork from "../components/PosterArtwork";

/* ================================================================== */
/* HOW THIS PAGE FITS EVERY SCREEN                                     */
/*                                                                     */
/*  - Header and footer are real full-width bars. The header is always */
/*    glued to the top of the screen, the footer to the bottom.        */
/*  - Everything is sized with one unit  --u  (pixels per design unit), */
/*    so text, buttons and cards grow and shrink together.             */
/*  - LANDSCAPE screens (laptops, monitors, tablets held sideways):    */
/*    the original 1024 x 576 picture is scaled to the screen HEIGHT   */
/*    and its width stretches to fill the screen, so the circle of     */
/*    movies always reaches both sides.                                */
/*  - PORTRAIT screens (phones, tablets held upright): the portrait    */
/*    and the circle of cards sit between the header and the footer,   */
/*    exactly like the mobile picture, and widen on bigger screens.    */
/* ================================================================== */

const DESIGN_H = 576;
const WIDE_ASPECT = 1.25; // width / height at or above this = landscape layout

/* Portrait on the landscape stage (stage units). */
const PORTRAIT = { top: 48, w: 421, h: 515 };

/* Where the raised fingertip sits inside the portrait box. */
const FINGER_IN_PORTRAIT = { x: 90, y: 176 };

const SPOT = { w: 135, h: 181 };

/* 20 movies around the portrait ring. Order = slot order. */
const RING_MOVIES = [
  { title: "Interstellar", tag: "SCI-FI EPIC", accent: "#38bdf8" },
  { title: "Avatar", tag: "FANTASY WORLD", accent: "#22d3ee" },
  { title: "Mad Max: Fury Road", tag: "HIGH OCTANE", accent: "#facc15" },
  { title: "John Wick", tag: "ACTION NOIR", accent: "#f43f5e" },
  { title: "Gladiator", tag: "HISTORIC DRAMA", accent: "#f59e0b" },
  { title: "The Avengers", tag: "HERO SAGA", accent: "#60a5fa" },
  { title: "The Matrix", tag: "CYBER MYSTERY", accent: "#10b981" },
  { title: "Guardians of the Galaxy", tag: "COSMIC ACTION", accent: "#ec4899" },
  { title: "The Dark Knight", tag: "DARK THRILLER", accent: "#ef4444" },
  { title: "Dune", tag: "DESERT SAGA", accent: "#fb923c" },
  { title: "Inception", tag: "MIND-BENDER", accent: "#818cf8" },
  {
    title: "Wonder Woman",
    tag: "ACTION",
    accent: "#38bdf8",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BMjEzYmZkNjktODBmYi00NzNkLWIzMjItMjhkMWZiZTZlN2MwXkEyXkFqcGc@._V1_QL75_UX380_CR0,0,380,562_.jpg",
  },
  {
    title: "Naked Fear",
    tag: "HORROR, THRILLER",
    accent: "#f43f5e",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BMTM2MzYzMjk4Nl5BMl5BanBnXkFtZTcwMTA4MjE5Mw@@._V1_SX300.jpg",
  },
  {
    title: "Swingers",
    tag: "COMEDY, ROMANCE",
    accent: "#facc15",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BMWMyNzc3NGEtMzdlMy00OGFjLWIwN2ItYmUxNmVhN2Y0ODYyXkEyXkFqcGc@._V1_QL75_UY562_CR0,0,380,562_.jpg",
  },
  {
    title: "Coconut Hero",
    tag: "COMEDY DRAMA",
    accent: "#a855f7",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BZjAzOGVjMmYtZTRmYy00Y2NjLTg4NTEtOTVhNmFjNGFlZThiXkEyXkFqcGc@._V1_SX300.jpg",
  },
  {
    title: "Champs",
    tag: "DOCUMENTARY",
    accent: "#38bdf8",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BMjQ3NDA1ODg3OV5BMl5BanBnXkFtZTgwODczMjk0NDE@._V1_SX300.jpg",
  },
  {
    title: "Mike Tyson: Undisputed Truth",
    tag: "COMEDY",
    accent: "#facc15",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BNjg2MmQzOWItZWE2ZS00ZmExLWEzOGUtMmFiMzMwYWRiOWUxXkEyXkFqcGc@._V1_QL75_UY562_CR3,0,380,562_.jpg",
  },
  {
    title: "Word of Honor",
    tag: "DRAMA, THRILLER",
    accent: "#f43f5e",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BOTYyMzQ5NDItOThmMS00MWJmLWFlNWYtNTQwYmQwN2E4YzA2XkEyXkFqcGc@._V1_QL75_UY562_CR308,0,380,562_.jpg",
  },
  {
    title: "The Road Home",
    tag: "DRAMA, ROMANCE",
    accent: "#ec4899",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BMDMxYjNkM2QtYjhiNi00Zjk1LTlkYzQtMTY0MTFmMWE5ZGEyXkEyXkFqcGc@._V1_QL75_UX380_CR0,0,380,562_.jpg",
  },
];

const ORBIT_COUNT = RING_MOVIES.length - 1;

/* ---------- Landscape: slots in stage units (stage width = DW) ---------- */
function buildWideSlots(DW) {
  const cxs = DW / 2;
  const finger = {
    x: cxs - PORTRAIT.w / 2 + FINGER_IN_PORTRAIT.x,
    y: PORTRAIT.top + FINGER_IN_PORTRAIT.y,
  };
  const orbit = { x: cxs, y: 292 };
  const rx = Math.max(DW * 0.4316, 290);
  const ry = 104;
  const body = { minX: cxs - 99, maxX: cxs + 105, minY: 45, maxY: 560 };
  const face = { minX: cxs - 89, maxX: cxs + 93, maxY: 295 };

  const slots = [
    {
      cx: finger.x - 27,
      cy: finger.y + 28 - SPOT.h / 2,
      w: SPOT.w,
      h: SPOT.h,
      rotY: 4,
      op: 1,
      z: 35,
      spot: true,
    },
    ...Array.from({ length: ORBIT_COUNT }, (_, i) => {
      const angle = (i / ORBIT_COUNT) * Math.PI * 2;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      let cx = Math.round(orbit.x + cosA * rx);
      let cy = Math.round(orbit.y + sinA * ry - 12);

      if (
        cx > body.minX &&
        cx < body.maxX &&
        cy > body.minY &&
        cy < body.maxY
      ) {
        cx = cosA >= 0 ? body.maxX + 44 : body.minX - 44;
      }
      if (cx > face.minX && cx < face.maxX && cy < face.maxY) {
        cy = face.maxY + 20;
      }

      const z =
        sinA > 0 ? 26 + Math.round(sinA * 6) : 11 + Math.round((sinA + 1) * 4);
      if (z > 20) cy += 18;

      return {
        cx,
        cy,
        w: 88,
        h: 112,
        rotY: Math.round(-cosA * 38),
        op: Number((0.68 + ((sinA + 1) / 2) * 0.24).toFixed(2)),
        z,
      };
    }),
  ];
  return { slots, finger };
}

/* ---------- Portrait screens: slots in real pixels ---------- */
function buildTallSlots(cx, cy, uc, rxFactor) {
  /* A little wider and taller than before: more space around the person
     and more gap between neighbouring cards (portrait screens only). */
  const rx = 146 * rxFactor;
  const ry = 170;
  const slots = [
    {
      cx: cx - 77 * uc,
      cy: cy - 99 * uc,
      w: 88 * uc,
      h: 118 * uc,
      rotY: 6,
      op: 1,
      z: 35,
      spot: true,
    },
    ...Array.from({ length: ORBIT_COUNT }, (_, i) => {
      const angle = (i / ORBIT_COUNT) * Math.PI * 2;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      let dx = cosA * rx;
      const dy = sinA * ry;

      if (Math.abs(dx) < 50 && Math.abs(dy) < 86) {
        dx += cosA >= 0 ? 52 : -52;
      }

      const z =
        sinA > 0 ? 26 + Math.round(sinA * 5) : 10 + Math.round((sinA + 1) * 4);

      return {
        cx: cx + dx * uc,
        cy: cy + dy * uc,
        w: 52 * uc,
        h: 74 * uc,
        rotY: Math.round(-cosA * 26),
        op: Number((0.62 + ((sinA + 1) / 2) * 0.28).toFixed(2)),
        z,
      };
    }),
  ];
  return slots;
}

const C_CUT_SLICES = [
  {
    id: "top",
    d: "M126 40 C98 22, 42 30, 42 74",
    color: "#ff3341",
    dx: -22,
    dy: -32,
    rot: -14,
    delay: 0.12,
  },
  {
    id: "mid",
    d: "M42 74 C42 84, 42 96, 42 106",
    color: "#e50914",
    dx: -32,
    dy: 0,
    rot: -5,
    delay: 0.42,
  },
  {
    id: "bot",
    d: "M42 106 C42 150, 98 158, 126 140",
    color: "#b80610",
    dx: 22,
    dy: 32,
    rot: 14,
    delay: 0.72,
  },
];

/* ---------- One timeline for BOTH the picture and the sound ----------
   Everything below is DERIVED from the C animation itself, so the picture
   and the sound can never drift apart:

   each slice of the C goes through three moments
     1. BREAK   - the slice snaps away from the C   (a razor cut + a crack)
     2. REJOIN  - the slice flies back, glowing      (a bright snap)
     3. SURGE   - the slice rushes at the screen     (a whoosh)

   The three surges then trigger the title:
     surge 1 -> flash + shake + first drum hit
     surge 2 -> "Cine" appears   + second drum hit
     surge 3 -> "DNA" joins      + third hit and the chord
*/
const C_DUR = 2.55; // seconds, same value the C slices animate with
const T_BREAK = C_CUT_SLICES.map((sl) => sl.delay);
const T_REJOIN = T_BREAK.map((d) => d + C_DUR * 0.52);
const T_SURGE = T_BREAK.map((d) => d + C_DUR * 0.78);
/* A razor line crosses the middle 13% into its swipe (its easing curve) */
const SLASH_DUR = 0.9;
const SLASH_LEAD = SLASH_DUR * 0.131;

const TL = {
  cut1: T_BREAK[0],
  cut2: T_BREAK[1],
  cut3: T_BREAK[2],
  impact: T_SURGE[0], // surge 1: flash, shake, first drum hit
  reveal: T_SURGE[1], // surge 2: "Cine" appears
  dna: T_SURGE[2], // surge 3: "DNA" joins
  ai: T_SURGE[2] + 0.75, // "AI" lands
  sub: T_SURGE[2] + 1.15, // subtitle
  fadeOut: 6.0, // content fades to black
  navigate: 6.6,
};

/* Razor lines: one for each break, crossing the C exactly as it breaks */
const SLASHES = [
  {
    top: null,
    rz: "-24deg",
    h: 3,
    via: "via-rose-200",
    glow: "0 0 24px rgba(255,65,80,0.95)",
  },
  {
    top: "54%",
    rz: "-24deg",
    h: 2,
    via: "via-sky-200/80",
    glow: "0 0 18px rgba(125,211,252,0.85)",
  },
  {
    top: "46%",
    rz: "21deg",
    h: 2.5,
    via: "via-rose-100",
    glow: "0 0 22px rgba(255,140,150,0.9)",
  },
];
const BREAK_RING_COLORS = [
  "rgba(255,90,100,0.9)",
  "rgba(255,255,255,0.75)",
  "rgba(125,211,252,0.85)",
];
const SURGE_RING_COLORS = [
  "rgba(255,70,85,0.8)",
  "rgba(255,150,160,0.7)",
  "rgba(125,211,252,0.8)",
];

function upgradeHD(url) {
  if (!url) return url;
  return url
    .replace(/_V1_SX\d+\.jpg/i, "_V1_SX1200.jpg")
    .replace("600x600bb", "1200x1200bb");
}

function playCineDnaSound() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      ctx.resume();
    }

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-9, ctx.currentTime);
    compressor.knee.setValueAtTime(12, ctx.currentTime);
    compressor.ratio.setValueAtTime(8, ctx.currentTime);
    compressor.attack.setValueAtTime(0.002, ctx.currentTime);
    compressor.release.setValueAtTime(0.42, ctx.currentTime);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(1.9, ctx.currentTime);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    const now = ctx.currentTime;
    const at = (x) => now + x;

    /* one shared noise buffer for every whoosh, crack and swell */
    const noiseBuf = ctx.createBuffer(
      1,
      Math.floor(ctx.sampleRate * 2),
      ctx.sampleRate,
    );
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

    /* filtered noise: swishes, cracks, whooshes */
    const noiseHit = (
      t,
      dur,
      { type = "bandpass", f0, f1, q = 1, peak = 0.2, attack = 0.01 },
    ) => {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const flt = ctx.createBiquadFilter();
      flt.type = type;
      flt.Q.setValueAtTime(q, t);
      flt.frequency.setValueAtTime(f0, t);
      flt.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(compressor);
      src.start(t, Math.random() * Math.max(0, 1.9 - dur));
      src.stop(t + dur + 0.03);
    };

    /* a single pitched note: pings, thumps, bells */
    const tone = (
      t,
      freq,
      dur,
      peak,
      { type = "sine", f1 = null, attack = 0.006 } = {},
    ) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (f1) osc.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.7);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(compressor);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    };

    const tudumHit = (startTime, startFreq, endFreq, duration, peakGain) => {
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const bodyFilter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = "triangle";
      sub.type = "sine";

      osc.frequency.setValueAtTime(startFreq, startTime);
      osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + 0.15);

      sub.frequency.setValueAtTime(startFreq * 0.5, startTime);
      sub.frequency.exponentialRampToValueAtTime(
        endFreq * 0.5,
        startTime + 0.24,
      );

      bodyFilter.type = "lowpass";
      bodyFilter.frequency.setValueAtTime(500, startTime);
      bodyFilter.frequency.exponentialRampToValueAtTime(
        130,
        startTime + duration,
      );

      gain.gain.setValueAtTime(0.0005, startTime);
      gain.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(bodyFilter);
      sub.connect(bodyFilter);
      bodyFilter.connect(gain);
      gain.connect(compressor);

      osc.start(startTime);
      sub.start(startTime);
      osc.stop(startTime + duration + 0.03);
      sub.stop(startTime + duration + 0.03);
    };

    /* ---- 1. EACH BREAK: a razor swish into a crack, a thump and glass ---- */
    T_BREAK.forEach((b, i) => {
      const k = 1 + i * 0.22; // every cut is a little higher than the last
      const sStart = Math.max(0.01, b - 0.16);
      // swish that arrives exactly as the razor line crosses the C
      noiseHit(at(sStart), b + 0.06 - sStart, {
        f0: 700 * k,
        f1: 6400 * k,
        q: 5.5,
        peak: 0.2,
        attack: Math.max(0.03, b - 0.012 - sStart),
      });
      // the crack at the instant the slice snaps away
      noiseHit(at(b), 0.3, {
        f0: 3400 * k,
        f1: 1300 * k,
        q: 2.4,
        peak: 0.46,
        attack: 0.004,
      });
      noiseHit(at(b), 0.16, {
        type: "lowpass",
        f0: 1100,
        f1: 180,
        q: 0.8,
        peak: 0.5,
        attack: 0.003,
      });
      tone(at(b), 175, 0.18, 0.55, { f1: 48, attack: 0.003 });
      // little shards of glass
      [3150, 4200, 5350].forEach((f, j) =>
        tone(
          at(b + 0.004 + j * 0.011),
          f * k * (1 + j * 0.012),
          0.34 + j * 0.07,
          0.065,
          { attack: 0.002 },
        ),
      );
      // the blade ringing
      tone(at(b + 0.01), 1980 * k, 0.26, 0.12, {
        type: i % 2 ? "triangle" : "sine",
        f1: 1214 * k,
        attack: 0.012,
      });
    });

    /* ---- 2. SLICES DRIFT APART: rising tension, peaking as the C surges ---- */
    const tensionOsc = ctx.createOscillator();
    const tensionFilter = ctx.createBiquadFilter();
    const tensionGain = ctx.createGain();

    tensionOsc.type = "sawtooth";
    tensionOsc.frequency.setValueAtTime(55, at(T_BREAK[0]));
    tensionOsc.frequency.exponentialRampToValueAtTime(
      196,
      at(TL.impact - 0.02),
    );

    tensionFilter.type = "bandpass";
    tensionFilter.Q.setValueAtTime(4.8, at(T_BREAK[0]));
    tensionFilter.frequency.setValueAtTime(180, at(T_BREAK[0]));
    tensionFilter.frequency.exponentialRampToValueAtTime(
      1520,
      at(TL.impact - 0.02),
    );

    tensionGain.gain.setValueAtTime(0.0005, at(T_BREAK[0]));
    tensionGain.gain.linearRampToValueAtTime(0.16, at(TL.impact - 0.55));
    tensionGain.gain.exponentialRampToValueAtTime(0.0001, at(TL.impact + 0.04));

    tensionOsc.connect(tensionFilter);
    tensionFilter.connect(tensionGain);
    tensionGain.connect(compressor);
    tensionOsc.start(at(T_BREAK[0]));
    tensionOsc.stop(at(TL.impact + 0.07));

    /* ---- 3. EACH REJOIN: a bright magnetic snap (A - D - G, rising) ---- */
    T_REJOIN.forEach((r, i) => {
      const f = [880, 1174.66, 1567.98][i];
      noiseHit(at(r - 0.12), 0.16, {
        f0: 500,
        f1: 3600,
        q: 3.6,
        peak: 0.15,
        attack: 0.1,
      });
      tone(at(r), f, 0.55, 0.12);
      tone(at(r), f * 2, 0.38, 0.045, { type: "triangle" });
      tone(at(r), 110 * (1 + i * 0.12), 0.2, 0.3, { f1: 70, attack: 0.004 });
    });

    /* ---- 4. EACH SURGE: the C rushes at you (whoosh + sub boom) ---- */
    T_SURGE.forEach((sg, i) => {
      const k = 1 + i * 0.17;
      noiseHit(at(sg - 0.07), 0.7, {
        f0: 240 * k,
        f1: 4200 * k,
        q: 2.6,
        peak: 0.38,
        attack: 0.17,
      });
      tone(at(sg), 92, 0.55, 0.42, { f1: 38, attack: 0.01 });
    });

    /* ---- 5. THE THREE HITS that open the title ---- */
    tudumHit(at(TL.impact), 152, 52, 0.45, 0.96);
    tudumHit(at(TL.reveal), 110, 29, 2.05, 1.0);
    tudumHit(at(TL.dna), 128, 40, 0.9, 0.8);

    /* ---- 6. "CINE" appears: a long air swell opens with it ---- */
    const swell = ctx.createBufferSource();
    swell.buffer = noiseBuf;
    const swellFilter = ctx.createBiquadFilter();
    swellFilter.type = "bandpass";
    swellFilter.Q.setValueAtTime(3.6, at(TL.reveal));
    swellFilter.frequency.setValueAtTime(200, at(TL.reveal));
    swellFilter.frequency.exponentialRampToValueAtTime(
      2850,
      at(TL.reveal + 0.7),
    );
    swellFilter.frequency.exponentialRampToValueAtTime(
      330,
      at(TL.reveal + 1.37),
    );
    const swellGain = ctx.createGain();
    swellGain.gain.setValueAtTime(0.0001, at(TL.reveal));
    swellGain.gain.linearRampToValueAtTime(0.3, at(TL.reveal + 0.65));
    swellGain.gain.exponentialRampToValueAtTime(0.0001, at(TL.reveal + 1.4));
    swell.connect(swellFilter);
    swellFilter.connect(swellGain);
    swellGain.connect(compressor);
    swell.start(at(TL.reveal), 0.3);
    swell.stop(at(TL.reveal + 1.43));

    /* ---- 7. CHORD: lands note by note with "Cine" and "DNA" ---- */
    const chordNotes = [
      { freq: 65.41, type: "sine", peak: 0.135, delay: TL.reveal + 0.1 },
      { freq: 130.81, type: "sawtooth", peak: 0.078, delay: TL.reveal + 0.2 },
      { freq: 196.0, type: "triangle", peak: 0.072, delay: TL.dna + 0.02 },
      { freq: 246.94, type: "sawtooth", peak: 0.054, delay: TL.dna + 0.11 },
      { freq: 293.66, type: "triangle", peak: 0.054, delay: TL.dna + 0.2 },
      { freq: 392.0, type: "sine", peak: 0.06, delay: TL.ai },
    ];

    chordNotes.forEach(({ freq, type, peak, delay }) => {
      const osc = ctx.createOscillator();
      const lpf = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, at(delay));

      lpf.type = "lowpass";
      lpf.frequency.setValueAtTime(220, at(delay));
      lpf.frequency.exponentialRampToValueAtTime(3100, at(delay + 1.65));
      lpf.frequency.exponentialRampToValueAtTime(880, at(TL.fadeOut + 0.45));

      gain.gain.setValueAtTime(0.0001, at(delay));
      gain.gain.linearRampToValueAtTime(peak, at(delay + 1.1));
      gain.gain.exponentialRampToValueAtTime(0.0001, at(TL.fadeOut + 0.5));

      osc.connect(lpf);
      lpf.connect(gain);
      gain.connect(compressor);

      osc.start(at(delay));
      osc.stop(at(TL.fadeOut + 0.55));
    });

    /* ---- 8. "AI" lands: a small bell sparkle on the same beat ---- */
    tone(at(TL.ai), 784, 1.2, 0.08, { attack: 0.004 });
    [1568, 2093, 2637].forEach((f, j) =>
      tone(at(TL.ai + j * 0.09), f, 0.9, 0.06, { attack: 0.004 }),
    );

    /* ---- 9. Subtitle: a soft breath of air under the letters ---- */
    noiseHit(at(TL.sub), 1.6, {
      f0: 5200,
      f1: 7800,
      q: 1.2,
      peak: 0.025,
      attack: 0.9,
    });

    /* Free the audio engine once the sound is over */
    setTimeout(
      () => {
        ctx.close?.().catch(() => {});
      },
      (TL.navigate + 1) * 1000,
    );
  } catch {
    // Ignore audio errors
  }
}

/* ------------------------------------------------------------------ */
/* One movie card on the orbit (used by both layouts)                  */
/* ------------------------------------------------------------------ */

const CARD_STYLE = {
  wide: {
    persp: 900,
    padSpot: 4,
    pad: 2.5,
    rSpot: 15,
    r: 11,
    rInSpot: 11,
    rIn: 8,
    tag: 8.5,
    title: 12,
    glowSpot: "0 0 44px rgba(125,211,252,0.78), 0 22px 50px rgba(0,0,0,0.75)",
    glow: "0 10px 24px rgba(0,0,0,0.72)",
    ms: 650,
  },
  tall: {
    persp: 800,
    padSpot: 3,
    pad: 2,
    rSpot: 13,
    r: 9,
    rInSpot: 10,
    rIn: 7,
    tag: 7.5,
    title: 10,
    glowSpot: "0 0 32px rgba(125,211,252,0.8), 0 16px 34px rgba(0,0,0,0.8)",
    glow: "0 8px 18px rgba(0,0,0,0.75)",
    ms: 620,
  },
};

function OrbitCard({ movie, poster, slot, variant, k, onSelect }) {
  const c = CARD_STYLE[variant];
  const spot = Boolean(slot.spot);
  const cardMovie = {
    ...movie,
    poster_url: poster || movie.poster_url || null,
  };

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`Show ${movie.title}`}
      title={movie.title}
      style={{
        position: "absolute",
        left: slot.cx - slot.w / 2,
        top: slot.cy - slot.h / 2,
        width: slot.w,
        height: slot.h,
        transform: `perspective(${c.persp}px) rotateY(${slot.rotY}deg)`,
        opacity: slot.op,
        zIndex: slot.z,
        padding: (spot ? c.padSpot : c.pad) * k,
        borderRadius: (spot ? c.rSpot : c.r) * k,
        border: spot ? "2px solid #e0f2fe" : "1px solid rgba(180,210,245,0.34)",
        background: spot ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.06)",
        backdropFilter: spot ? "blur(8px)" : "blur(4px)",
        boxShadow: spot ? c.glowSpot : c.glow,
        transition: `all ${c.ms}ms cubic-bezier(0.22,1,0.36,1)`,
      }}
      className={
        spot
          ? "overflow-hidden brightness-105 hover:brightness-110"
          : "overflow-hidden hover:!opacity-100"
      }
    >
      <div
        className="relative h-full w-full overflow-hidden bg-black/45"
        style={{ borderRadius: (spot ? c.rInSpot : c.rIn) * k }}
      >
        <PosterArtwork
          movie={cardMovie}
          className="relative h-full w-full object-cover"
        />
        {spot && (
          <div
            className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent text-left"
            style={{ padding: 10 * k }}
          >
            <span
              className="inline-block rounded font-extrabold tracking-wider text-black uppercase"
              style={{
                backgroundColor: movie.accent,
                fontSize: c.tag * k,
                padding: `${2 * k}px ${5 * k}px`,
              }}
            >
              {movie.tag}
            </span>
            <p
              className="truncate font-extrabold text-white"
              style={{ fontSize: c.title * k, marginTop: 3 * k }}
            >
              {movie.title}
            </p>
          </div>
        )}
      </div>
    </button>
  );
}

/* Rings that pulse out of the fingertip */
function Ripples({ x, y, k }) {
  const base = { width: 78 * k, height: 20 * k };
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute z-[18]"
      style={{ left: x, top: y, width: 0, height: 0 }}
    >
      <span
        style={{ animation: "rippleWave 2s ease-out infinite", ...base }}
        className="absolute top-0 left-0 rounded-full border-2 border-white/95 shadow-[0_0_16px_rgba(186,230,253,1)]"
      />
      <span
        style={{ animation: "rippleWave 2s ease-out 0.65s infinite", ...base }}
        className="absolute top-0 left-0 rounded-full border border-sky-200/85"
      />
      <span
        style={{ animation: "rippleWave 2s ease-out 1.3s infinite", ...base }}
        className="absolute top-0 left-0 rounded-full border border-sky-100/60"
      />
    </div>
  );
}

function Portrait({ photoError, onError, style, wide }) {
  return (
    <div className="pointer-events-none absolute z-20" style={style}>
      <div
        aria-hidden="true"
        className="absolute rounded-full bg-gradient-to-tr from-sky-500/20 via-indigo-400/12 to-red-500/15 blur-3xl"
        style={{ inset: wide ? 32 : 18 }}
      />
      {!photoError ? (
        <img
          src="/creator.jpg"
          alt="CineDNA Creator"
          onError={onError}
          className="relative h-full w-full object-cover object-top brightness-105 contrast-105 drop-shadow-[0_18px_42px_rgba(0,0,0,0.9)]"
          style={{
            WebkitMaskImage:
              "radial-gradient(ellipse 75% 84% at 50% 42%, black 60%, transparent 95%)",
            maskImage:
              "radial-gradient(ellipse 75% 84% at 50% 42%, black 60%, transparent 95%)",
          }}
        />
      ) : (
        <div className="relative mx-auto mt-[18%] flex h-[52%] w-[62%] flex-col items-center justify-center rounded-3xl border border-white/15 bg-white/[0.05] p-4 text-center backdrop-blur-xl">
          <span className="font-display text-2xl font-black text-white">
            CINE<span className="text-sky-400">DNA</span>
          </span>
          <span className="mt-1 text-xs text-white/60">
            Save portrait as public/creator.jpg
          </span>
        </div>
      )}
    </div>
  );
}

/* ================================================================== */

const PAGE_CSS = `
@keyframes rippleWave {
  0% { transform: translate(-50%, -50%) scale(0.5); opacity: 0.95; }
  100% { transform: translate(-50%, -50%) scale(2.1); opacity: 0; }
}
@keyframes cSlowBreakCut {
  0% { transform: translate(0,0) rotate(0deg) scale(1); opacity: 1; }
  52% {
    transform: translate(var(--slice-dx, -22px), var(--slice-dy, -32px)) rotate(var(--slice-rot, -14deg)) scale(1.09);
    opacity: 1;
    filter: brightness(1.42) drop-shadow(0 0 34px rgba(255, 51, 65, 0.95));
  }
  78% {
    transform: translate(0,0) rotate(0deg) scale(1.22);
    opacity: 1;
    filter: brightness(1.58) drop-shadow(0 0 58px rgba(255, 51, 65, 0.98));
  }
  100% { transform: translate(0,0) rotate(0deg) scale(6.8); opacity: 0; filter: blur(12px); }
}
@keyframes slowRazorSlash {
  0% { transform: translateX(-140%) rotate(var(--rz, -24deg)); opacity: 0; }
  13% { opacity: 1; }
  100% { transform: translateX(140%) rotate(var(--rz, -24deg)); opacity: 0; }
}
@keyframes breakRing {
  0% { transform: scale(.3); opacity: .95; }
  100% { transform: scale(2.7); opacity: 0; }
}
@keyframes rejoinPulse {
  0% { transform: scale(.35); opacity: 0; }
  35% { opacity: .9; }
  100% { transform: scale(1.5); opacity: 0; }
}
@keyframes surgeRing {
  0% { transform: scale(.4); opacity: .8; }
  100% { transform: scale(5.2); opacity: 0; }
}
@keyframes cinemaGraceAura {
  0% { opacity: 0; transform: scale(0.55); }
  45% { opacity: 0.85; transform: scale(1.16); }
  100% { opacity: 0; transform: scale(1.85); }
}
@keyframes dnaBackdropShine {
  0% { opacity: 0; transform: scale(0.84) rotate(0deg); }
  45% { opacity: 0.95; transform: scale(1.04) rotate(8deg); }
  100% { opacity: 0.72; transform: scale(1.14) rotate(16deg); }
}
@keyframes cineSlowJoin {
  0% { opacity: 0; transform: translateX(-40px) scale(0.92); filter: blur(12px); }
  55% { opacity: 0.82; transform: translateX(-11px) scale(0.98); filter: blur(3px); }
  100% { opacity: 1; transform: translateX(0) scale(1); filter: blur(0); }
}
@keyframes dnaSlowJoin {
  0% { opacity: 0; transform: translateX(50px) scale(0.9); filter: blur(14px); }
  50% { opacity: 0.74; transform: translateX(15px) scale(0.97); filter: blur(4px); }
  100% { opacity: 1; transform: translateX(0) scale(1); filter: blur(0); }
}
@keyframes cineDnaAiReveal {
  0% { opacity: 0; transform: translateY(14px) scale(0.82); filter: blur(10px); }
  65% { opacity: 0.9; transform: translateY(3px) scale(1.03); filter: blur(1px); }
  100% { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
}
@keyframes subFade {
  0% { opacity: 0; letter-spacing: 0.48em; }
  100% { opacity: 1; letter-spacing: 0.28em; }
}
@keyframes spotGlow { 0%, 100% { opacity: .82; } 50% { opacity: 1; } }
@keyframes ambientDrift {
  0%, 100% { transform: scale(1) translate3d(0, 0, 0); }
  50% { transform: scale(1.05) translate3d(1%, -1%, 0); }
}
@keyframes launchIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes launchOut { from { opacity: 1; } to { opacity: 0; } }
@keyframes impactFlash {
  0% { opacity: 0; transform: scale(.4); }
  12% { opacity: .95; }
  100% { opacity: 0; transform: scale(2.4); }
}
@keyframes impactShake {
  0%, 100% { transform: translate(0,0) scale(1); }
  18% { transform: translate(-5px, 3px) scale(1.012); }
  36% { transform: translate(4px, -3px) scale(1.016); }
  54% { transform: translate(-3px, 2px) scale(1.008); }
  74% { transform: translate(2px, -1px) scale(1.004); }
}
@keyframes aiPulse {
  0%, 100% { box-shadow: 0 0 36px rgba(56,189,248,.55), inset 0 1px 0 rgba(255,255,255,.35); }
  50% { box-shadow: 0 0 60px rgba(56,189,248,.85), inset 0 1px 0 rgba(255,255,255,.5); }
}

/* ---------- Header and footer: always glued to the screen edges ---------- */
.gs-header, .gs-footer { position: absolute; left: 0; right: 0; z-index: 40; }
.gs-header { top: 0; display: flex; align-items: center; justify-content: space-between; }
.gs-footer { bottom: 0; display: flex; }

.gs-logo { display: flex; align-items: center; gap: calc(8 * var(--u)); }
.gs-dot { width: max(8px, calc(10 * var(--u))); height: max(8px, calc(10 * var(--u))); border-radius: 999px; background: #ef4444; box-shadow: 0 0 14px rgba(239,68,68,1); }
.gs-logo-text { font-size: max(16px, calc(20 * var(--u))); font-weight: 900; letter-spacing: .02em; color: #fff; text-shadow: 0 0 14px rgba(255,255,255,.45); }
.gs-logo-text span { color: #ef4444; text-shadow: 0 0 14px rgba(239,68,68,.95); }

.gs-pill { border: 1px solid rgba(255,255,255,.2); background: rgba(255,255,255,.07); color: rgba(255,255,255,.88); font-weight: 600; backdrop-filter: blur(16px); border-radius: 999px; white-space: nowrap; display: flex; align-items: center; }
.gs-pill-tall { display: none; }

.gs-bar { flex: none; border-radius: 999px; background: #dc2626; box-shadow: 0 0 18px rgba(220,38,38,1); align-self: stretch; }
.gs-copy { display: flex; align-items: stretch; min-width: 0; }
.gs-h1 { font-weight: 900; text-transform: uppercase; color: #fff; text-shadow: 0 2px 14px rgba(0,0,0,1), 0 0 18px rgba(255,255,255,.22); }
.gs-tag { font-weight: 800; text-transform: uppercase; color: #fff; text-shadow: 0 2px 10px rgba(0,0,0,.95); }
.gs-desc { color: rgba(255,255,255,.95); text-shadow: 0 2px 10px rgba(0,0,0,.95); }
.gs-desc strong { color: #fff; }
.gs-desc .blend { color: #7dd3fc; }
.gs-cta { display: flex; flex-direction: column; }
.gs-btn {
  display: inline-flex; align-items: center; justify-content: center; border-radius: 999px; color: #fff;
  font-weight: 900; text-transform: uppercase; letter-spacing: .07em; cursor: pointer; border: 0;
  background: linear-gradient(90deg, #e0434e 0%, #c43c62 38%, #6850d6 72%, #326fd6 100%);
  box-shadow: 0 6px 18px rgba(0,0,0,.65), inset 0 1px 0 rgba(255,255,255,.2);
  transition: transform .3s ease, filter .3s ease;
}
.gs-btn:hover { transform: scale(1.05); filter: brightness(1.08); }
.gs-btn:active { transform: scale(.96); }
.gs-btn:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
.gs-btn svg.arrow { transition: transform .3s ease; }
.gs-btn:hover svg.arrow { transform: translateX(4px); }
.gs-strip { display: flex; align-items: center; color: rgba(255,255,255,.78); font-weight: 500; white-space: nowrap; }
.gs-strip span { display: inline-flex; align-items: center; gap: .3em; }

/* LANDSCAPE */
.gs[data-mode="wide"] .gs-header { padding: calc(27 * var(--u)) calc(27 * var(--u)) 0 calc(26 * var(--u)); }
.gs[data-mode="wide"] .gs-pill { height: max(24px, calc(26 * var(--u))); padding: 0 calc(16 * var(--u)); font-size: max(9px, calc(10.5 * var(--u))); letter-spacing: .04em; }
.gs[data-mode="wide"] .gs-footer { align-items: flex-end; justify-content: space-between; gap: calc(24 * var(--u)); padding: 0 calc(27 * var(--u)) calc(14 * var(--u)) calc(26 * var(--u)); }
.gs[data-mode="wide"] .gs-copy { gap: calc(18 * var(--u)); }
.gs[data-mode="wide"] .gs-bar { width: max(4px, calc(6 * var(--u))); }
.gs[data-mode="wide"] .gs-h1 { font-size: max(15px, calc(25 * var(--u))); line-height: .95; letter-spacing: -.02em; }
.gs[data-mode="wide"] .gs-tag { margin-top: calc(6 * var(--u)); font-size: max(10px, calc(13.5 * var(--u))); letter-spacing: .08em; }
.gs[data-mode="wide"] .gs-desc { margin-top: calc(3 * var(--u)); font-size: max(10px, calc(12.5 * var(--u))); }
.gs[data-mode="wide"] .gs-cta { align-items: flex-end; gap: calc(12 * var(--u)); }
.gs[data-mode="wide"] .gs-btn { width: max(170px, calc(202 * var(--u))); height: max(38px, calc(40 * var(--u))); gap: calc(10 * var(--u)); font-size: max(11px, calc(12.5 * var(--u))); }
.gs[data-mode="wide"] .gs-strip { gap: calc(12 * var(--u)); font-size: max(9px, calc(10 * var(--u))); }

/* PORTRAIT */
.gs[data-mode="tall"] .gs-header { padding: calc(12 * var(--u)) calc(16 * var(--u)) 0; }
.gs[data-mode="tall"] .gs-pill { padding: calc(4 * var(--u)) calc(10 * var(--u)); font-size: max(8px, calc(8.5 * var(--u))); letter-spacing: .05em; }
.gs[data-mode="tall"] .gs-pill-wide { display: none; }
.gs[data-mode="tall"] .gs-pill-tall { display: inline; }
.gs[data-mode="tall"] .gs-footer { flex-direction: column; gap: calc(10 * var(--u)); padding: 0 calc(16 * var(--u)) calc(14 * var(--u)); }
.gs[data-mode="tall"] .gs-copy { gap: calc(12 * var(--u)); }
.gs[data-mode="tall"] .gs-bar { width: max(3px, calc(4 * var(--u))); }
.gs[data-mode="tall"] .gs-h1 { font-size: max(14px, calc(16 * var(--u))); line-height: 1.15; }
.gs[data-mode="tall"] .gs-tag { margin-top: calc(2 * var(--u)); font-size: max(10px, calc(11 * var(--u))); letter-spacing: .12em; }
.gs[data-mode="tall"] .gs-desc { margin-top: calc(2 * var(--u)); font-size: max(10px, calc(10.5 * var(--u))); line-height: 1.35; }
.gs[data-mode="tall"] .gs-cta { gap: calc(10 * var(--u)); flex-direction: column-reverse; }
.gs[data-mode="tall"] .gs-btn { width: 100%; max-width: calc(440 * var(--u)); align-self: center; min-height: 44px; height: calc(46 * var(--u)); gap: calc(12 * var(--u)); font-size: max(13px, calc(14 * var(--u))); }
.gs[data-mode="tall"] .gs-strip { justify-content: space-between; font-size: max(9px, calc(9.5 * var(--u))); }

@media (prefers-reduced-motion: reduce) {
  .gs-launch *, .gs-launch { animation: none !important; }
}
`;

export default function GetStartedPage({ targetPath = "/discover" }) {
  const navigate = useNavigate();
  const [posters, setPosters] = useState({});
  const [activeIdx, setActiveIdx] = useState(0);
  const [launching, setLaunching] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const [view, setView] = useState(() => ({
    w: typeof window !== "undefined" ? window.innerWidth : 1024,
    h: typeof window !== "undefined" ? window.innerHeight : 576,
  }));
  const [chrome, setChrome] = useState(null);

  const fetchedRef = useRef(false);
  const navTimerRef = useRef(null);
  const headerRef = useRef(null);
  const footerRef = useRef(null);

  const reduced = useMemo(
    () =>
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches),
    [],
  );

  /* Follow the real screen size (including phone address-bar changes) */
  useEffect(() => {
    const update = () =>
      setView((p) =>
        p.w === window.innerWidth && p.h === window.innerHeight
          ? p
          : { w: window.innerWidth, h: window.innerHeight },
      );
    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    window.visualViewport?.addEventListener("resize", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
      window.visualViewport?.removeEventListener("resize", update);
    };
  }, []);

  /* Measure the real header / footer so the middle fills exactly the gap */
  useEffect(() => {
    const h = headerRef.current;
    const f = footerRef.current;
    if (!h || !f || typeof ResizeObserver === "undefined") return;
    const read = () =>
      setChrome((p) =>
        p && p.hT === h.offsetHeight && p.fH === f.offsetHeight
          ? p
          : { hT: h.offsetHeight, fH: f.offsetHeight },
      );
    read();
    const ro = new ResizeObserver(read);
    ro.observe(h);
    ro.observe(f);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;

    RING_MOVIES.forEach((m) => {
      if (m.poster_url) return;
      fetchMovieDetails(m.title)
        .then((data) => {
          if (data?.poster_url) {
            setPosters((prev) => ({
              ...prev,
              [m.title]: upgradeHD(data.poster_url),
            }));
          }
        })
        .catch(() => {});
    });
  }, []);

  // Carousel rotation
  useEffect(() => {
    if (launching) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % RING_MOVIES.length);
    }, 2550);
    return () => clearInterval(timer);
  }, [launching]);

  useEffect(() => () => clearTimeout(navTimerRef.current), []);

  const handleGetStarted = () => {
    if (launching) return;
    setLaunching(true);
    if (!reduced) playCineDnaSound();

    try {
      sessionStorage.setItem("cinedna_entered", "true");
    } catch {
      // Ignore storage error
    }

    navTimerRef.current = setTimeout(
      () => navigate(targetPath || "/discover", { replace: true }),
      reduced ? 1100 : TL.navigate * 1000,
    );
  };

  /* ------------------------------ geometry ------------------------------ */
  const aspect = view.w / Math.max(1, view.h);
  const wide = aspect >= WIDE_ASPECT;
  const u = wide ? view.h / DESIGN_H : Math.min(view.w / 390, view.h / 780);

  /* Landscape: stage is DESIGN_H tall and stretches to the screen width */
  const DW = view.w / u;
  const wideGeo = useMemo(() => (wide ? buildWideSlots(DW) : null), [wide, DW]);

  /* Portrait: fill the gap between the real header and footer */
  const hT = chrome?.hT ?? 46 * u;
  const fH = chrome?.fH ?? 190 * u;
  const regionH = Math.max(200, view.h - hT - fH);
  const uc = Math.max(0.45, Math.min(view.w / 390, regionH / 544));
  const rxFactor = Math.min(2.2, Math.max(1, view.w / (390 * uc)));
  const tallCx = view.w / 2;
  const tallCy = hT + 0.586 * regionH;
  const tallSlots = useMemo(
    () => (wide ? null : buildTallSlots(tallCx, tallCy, uc, rxFactor)),
    [wide, tallCx, tallCy, uc, rxFactor],
  );

  const showDecor = wide && DW >= 900;

  const cards = (slots, variant, k) =>
    RING_MOVIES.map((movie, idx) => {
      const slotIndex =
        (idx - activeIdx + RING_MOVIES.length) % RING_MOVIES.length;
      const slot = slots[slotIndex];
      if (!slot) return null;
      return (
        <OrbitCard
          key={movie.title}
          movie={movie}
          poster={posters[movie.title]}
          slot={slot}
          variant={variant}
          k={k}
          onSelect={() => setActiveIdx(idx)}
        />
      );
    });

  return (
    <div
      className="gs relative h-[100dvh] w-screen max-w-full select-none overflow-hidden bg-[#04060c] text-white"
      data-mode={wide ? "wide" : "tall"}
      style={{ "--u": `${u}px` }}
    >
      <style>{PAGE_CSS}</style>

      {/* Full-bleed background: crimson left spotlight, sapphire right glow, grid & vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-screen w-screen"
        style={{
          animation: "ambientDrift 11s ease-in-out infinite",
          background: `
            radial-gradient(ellipse 55% 75% at 6% 45%, rgba(220, 38, 38, 0.52), rgba(153, 27, 27, 0.18) 45%, transparent 76%),
            radial-gradient(ellipse 55% 72% at 94% 38%, rgba(37, 99, 235, 0.5), rgba(56, 189, 248, 0.16) 45%, transparent 76%),
            radial-gradient(ellipse 48% 64% at 50% 45%, rgba(99, 102, 241, 0.16), rgba(14, 165, 233, 0.07) 54%, transparent 80%),
            linear-gradient(180deg, #050811 0%, #070b16 55%, #04060c 100%)
          `,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-screen w-screen opacity-[0.14]"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(148, 163, 184, 0.22) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(148, 163, 184, 0.22) 1px, transparent 1px)
          `,
          backgroundSize: "48px 48px",
          WebkitMaskImage:
            "radial-gradient(ellipse 86% 80% at 50% 50%, black 25%, transparent 92%)",
          maskImage:
            "radial-gradient(ellipse 86% 80% at 50% 50%, black 25%, transparent 92%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-screen w-screen"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, transparent 58%, rgba(2, 4, 9, 0.78) 100%)",
        }}
      />

      {/* ================= HEADER: always at the very top ================= */}
      <header ref={headerRef} className="gs-header">
        <div className="gs-logo">
          <span className="gs-dot" />
          <span className="gs-logo-text font-display">
            CINE<span>DNA</span>
          </span>
        </div>
        <div className="gs-pill">
          <span className="gs-pill-wide">
            45,000+ FILMS · TF-IDF &amp; SVD · REAL-TIME AI
          </span>
          <span className="gs-pill-tall">
            45,000+ FILMS · TF-IDF &amp; SVD · AI
          </span>
        </div>
      </header>

      {/* ============ MIDDLE: portrait + circle of movie cards ============ */}
      {wide && wideGeo ? (
        <div
          className="absolute top-0 left-0 z-10"
          style={{
            width: DW,
            height: DESIGN_H,
            transform: `scale(${u})`,
            transformOrigin: "0 0",
          }}
        >
          {showDecor && (
            <>
              {/* Left: DNA double helix + big CINED watermark */}
              <svg
                aria-hidden="true"
                viewBox="0 0 140 220"
                fill="none"
                className="pointer-events-none absolute opacity-55"
                style={{
                  left: 62,
                  top: -34,
                  width: 300,
                  height: 400,
                  transform: "rotate(-16deg)",
                }}
              >
                <path
                  d="M30 10C30 65 110 65 110 110C110 155 30 155 30 210"
                  stroke="#ef4444"
                  strokeWidth="9"
                  strokeLinecap="round"
                />
                <path
                  d="M110 10C110 65 30 65 30 110C30 155 110 155 110 210"
                  stroke="#dc2626"
                  strokeWidth="9"
                  strokeLinecap="round"
                />
                <line
                  x1="42"
                  y1="36"
                  x2="98"
                  y2="36"
                  stroke="#fca5a5"
                  strokeWidth="4.5"
                />
                <line
                  x1="38"
                  y1="110"
                  x2="102"
                  y2="110"
                  stroke="#fca5a5"
                  strokeWidth="4.5"
                />
                <line
                  x1="42"
                  y1="184"
                  x2="98"
                  y2="184"
                  stroke="#fca5a5"
                  strokeWidth="4.5"
                />
              </svg>

              <span
                aria-hidden="true"
                className="pointer-events-none absolute font-display font-black"
                style={{
                  left: 28,
                  top: 104,
                  fontSize: 92,
                  lineHeight: 1,
                  letterSpacing: "-0.02em",
                  color: "#ff3b42",
                  textShadow:
                    "0 0 20px rgba(255,59,66,0.48), 0 0 8px rgba(255,110,110,0.32)",
                }}
              >
                CINED
              </span>

              {/* Right: glowing blue swoop + bold red C (pinned to the right edge) */}
              <svg
                aria-hidden="true"
                viewBox="0 0 1024 576"
                fill="none"
                className="pointer-events-none absolute"
                style={{
                  left: DW - 1024,
                  top: 0,
                  width: 1024,
                  height: DESIGN_H,
                }}
              >
                <defs>
                  <linearGradient
                    id="swoopGrad"
                    x1="645"
                    y1="120"
                    x2="945"
                    y2="118"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.05" />
                    <stop offset="45%" stopColor="#38bdf8" stopOpacity="0.82" />
                    <stop
                      offset="100%"
                      stopColor="#2563eb"
                      stopOpacity="0.85"
                    />
                  </linearGradient>
                </defs>
                <path
                  d="M645 122 Q795 216 945 118"
                  stroke="url(#swoopGrad)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  style={{
                    filter: "drop-shadow(0 0 6px rgba(56,189,248,0.5))",
                  }}
                />
              </svg>

              <span
                aria-hidden="true"
                className="pointer-events-none absolute font-display font-black opacity-45"
                style={{
                  right: 48,
                  top: 122,
                  fontSize: 108,
                  lineHeight: 0.9,
                  letterSpacing: "-0.04em",
                  color: "#e50914",
                  transform: "rotate(12deg)",
                  textShadow:
                    "0 0 24px rgba(229,9,20,0.55), 0 10px 26px rgba(0,0,0,0.65)",
                }}
              >
                C
              </span>

              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="pointer-events-none absolute opacity-30"
                style={{ left: DW - 104, top: 468, width: 26, height: 26 }}
              >
                <path
                  d="M12 1 14.2 9.8 23 12 14.2 14.2 12 23 9.8 14.2 1 12 9.8 9.8Z"
                  fill="#a5b4fc"
                />
              </svg>
            </>
          )}

          {/* Portrait: always centred */}
          <Portrait
            wide
            photoError={photoError}
            onError={() => setPhotoError(true)}
            style={{
              left: DW / 2 - PORTRAIT.w / 2,
              top: PORTRAIT.top,
              width: PORTRAIT.w,
              height: PORTRAIT.h,
            }}
          />

          {/* Circle of movies around the person */}
          {cards(wideGeo.slots, "wide", 1)}

          {/* Glow behind the raised finger */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute z-[18] rounded-full blur-md"
            style={{
              left: wideGeo.finger.x - 86,
              top: wideGeo.finger.y,
              width: 150,
              height: 18,
              background:
                "radial-gradient(closest-side, rgba(150,215,255,0.85), transparent)",
              animation: "spotGlow 2.4s ease-in-out infinite",
            }}
          />
          <Ripples x={wideGeo.finger.x} y={wideGeo.finger.y + 12} k={1} />

          {/* Bottom fade so the footer reads cleanly */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[28]"
            style={{
              height: 200,
              background:
                "linear-gradient(to top, #04060c 4%, rgba(4,6,12,0.88) 40%, transparent)",
            }}
          />
        </div>
      ) : (
        <div className="absolute inset-0 z-10 overflow-hidden">
          <Portrait
            wide={false}
            photoError={photoError}
            onError={() => setPhotoError(true)}
            style={{
              left: tallCx - 112 * uc,
              top: tallCy - 15.5 * uc - 147.5 * uc,
              width: 224 * uc,
              height: 295 * uc,
            }}
          />

          {tallSlots && cards(tallSlots, "tall", uc)}

          <Ripples x={tallCx - 77 * uc} y={tallCy - 40 * uc} k={uc * 0.77} />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[28]"
            style={{
              height: fH + 90 * u,
              background:
                "linear-gradient(to top, #04060c 26%, rgba(4,6,12,0.92) 64%, transparent)",
            }}
          />
        </div>
      )}

      {/* ================= FOOTER: always at the very bottom ================= */}
      <footer ref={footerRef} className="gs-footer">
        <div className="gs-copy">
          <span aria-hidden="true" className="gs-bar" />
          <div className="min-w-0">
            <h1 className="gs-h1 font-display">
              MOVE &nbsp;&nbsp;RECOMMENDATION&nbsp;&nbsp; SYSTEM
            </h1>
            <p className="gs-tag">DECODE YOUR CINEMA UNIVERSE</p>
            <p className="gs-desc">
              Neural story-vector matching across <strong>45,000+ films</strong>
              . Fuse up to 4 favorites in{" "}
              <strong className="blend">DNA Blend</strong>.
            </p>
          </div>
        </div>

        <div className="gs-cta">
          <button type="button" onClick={handleGetStarted} className="gs-btn">
            <Play className="h-[1.1em] w-[1.1em] fill-white text-white" />
            <span>GET STARTED</span>
            <ArrowRight className="arrow h-[1.1em] w-[1.1em]" />
          </button>
          <div className="gs-strip">
            <span>
              <Cpu className="h-[1.2em] w-[1.2em] text-sky-400" /> Cosine ML
            </span>
            <span>
              <Layers className="h-[1.2em] w-[1.2em] text-indigo-400" /> 4-Film
              Blend
            </span>
            <span>
              <Wand2 className="h-[1.2em] w-[1.2em] text-rose-400" /> Vibe AI
            </span>
            <span className="text-sky-300">
              <Volume2 className="h-[1.2em] w-[1.2em]" /> Sound On
            </span>
          </div>
        </div>
      </footer>

      {/* ===== Launch: slow C break & cut -> CineDNA AI reveal (synced to the sound) ===== */}
      {launching && (
        <div
          className="gs-launch fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#010204]"
          style={{ animation: "launchIn .45s ease-out both" }}
        >
          <div
            className="absolute inset-0 flex flex-col items-center justify-center"
            style={{
              animation: `launchOut .6s ease-in ${TL.fadeOut}s both, impactShake .55s ease-out ${TL.impact}s both`,
            }}
          >
            {/* Flash on the first drum hit */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute h-[70vmin] w-[70vmin] rounded-full opacity-0"
              style={{
                animation: `impactFlash 1s ease-out ${TL.impact}s both`,
                background:
                  "radial-gradient(circle, rgba(255,255,255,0.9) 0%, rgba(255,70,80,0.55) 30%, rgba(56,189,248,0.2) 60%, transparent 72%)",
              }}
            />

            {/* Shining background behind the reveal */}
            <div
              aria-hidden="true"
              style={{
                animation: `dnaBackdropShine 3.2s cubic-bezier(0.22,1,0.36,1) ${TL.reveal - 0.1}s both`,
                background: `
                  radial-gradient(circle at 38% 48%, rgba(229,9,20,0.44), transparent 56%),
                  radial-gradient(circle at 64% 52%, rgba(56,189,248,0.36), transparent 58%),
                  radial-gradient(circle at 50% 50%, rgba(129,140,248,0.22), transparent 68%)
                `,
              }}
              className="pointer-events-none absolute h-[min(620px,90vh)] w-[min(820px,100vw)] rounded-full opacity-0 blur-3xl"
            />

            <div
              aria-hidden="true"
              style={{
                animation: `dnaBackdropShine 3.6s cubic-bezier(0.22,1,0.36,1) ${TL.reveal}s both`,
                background:
                  "conic-gradient(from 180deg at 50% 50%, rgba(229,9,20,0.16), rgba(56,189,248,0.18), rgba(168,85,247,0.14), rgba(229,9,20,0.16))",
                WebkitMaskImage:
                  "radial-gradient(circle at 50% 50%, black 18%, transparent 72%)",
                maskImage:
                  "radial-gradient(circle at 50% 50%, black 18%, transparent 72%)",
              }}
              className="pointer-events-none absolute h-[min(540px,80vmin)] w-[min(540px,80vmin)] rounded-full opacity-0 blur-2xl"
            />

            <div
              aria-hidden="true"
              style={{
                animation: `cinemaGraceAura 2.1s cubic-bezier(0.22,1,0.36,1) ${TL.impact - 0.33}s forwards`,
                background:
                  "radial-gradient(circle, rgba(229,9,20,0.42) 0%, rgba(56,189,248,0.18) 46%, transparent 74%)",
              }}
              className="pointer-events-none absolute h-[min(460px,70vmin)] w-[min(460px,70vmin)] rounded-full opacity-0 blur-2xl"
            />

            {/* A ring on every break, a glow on every rejoin, a shockwave on every surge */}
            {T_BREAK.map((t, i) => (
              <span
                key={`br-${i}`}
                aria-hidden="true"
                className="pointer-events-none absolute h-[min(150px,28vw)] w-[min(150px,28vw)] rounded-full border opacity-0"
                style={{
                  borderColor: BREAK_RING_COLORS[i],
                  animation: `breakRing .85s cubic-bezier(0.2,0.8,0.2,1) ${t}s forwards`,
                }}
              />
            ))}
            {T_REJOIN.map((t, i) => (
              <span
                key={`rj-${i}`}
                aria-hidden="true"
                className="pointer-events-none absolute h-[min(190px,36vw)] w-[min(190px,36vw)] rounded-full opacity-0"
                style={{
                  background:
                    "radial-gradient(circle, rgba(255,235,238,0.9) 0%, rgba(255,70,85,0.5) 38%, transparent 70%)",
                  animation: `rejoinPulse .6s ease-out ${t}s forwards`,
                }}
              />
            ))}
            {T_SURGE.map((t, i) => (
              <span
                key={`sg-${i}`}
                aria-hidden="true"
                className="pointer-events-none absolute h-[min(120px,22vw)] w-[min(120px,22vw)] rounded-full border-2 opacity-0"
                style={{
                  borderColor: SURGE_RING_COLORS[i],
                  animation: `surgeRing 1.15s cubic-bezier(0.2,0.7,0.2,1) ${t}s forwards`,
                }}
              />
            ))}

            {/* Razor lines: each one crosses the C at the exact moment of its break */}
            {SLASHES.map((sl, i) => (
              <div
                key={`slash-${i}`}
                aria-hidden="true"
                style={{
                  ...(sl.top ? { top: sl.top } : null),
                  "--rz": sl.rz,
                  height: sl.h,
                  boxShadow: sl.glow,
                  animation: `slowRazorSlash ${SLASH_DUR}s cubic-bezier(0.22,1,0.36,1) ${Math.max(0, T_BREAK[i] - SLASH_LEAD)}s forwards`,
                }}
                className={`pointer-events-none absolute w-[140vw] bg-gradient-to-r from-transparent ${sl.via} to-transparent opacity-0`}
              />
            ))}

            {/* Step 1: the C breaks into three slices */}
            <div className="pointer-events-none absolute flex items-center justify-center">
              <svg
                viewBox="0 0 180 180"
                fill="none"
                className="overflow-visible drop-shadow-[0_0_58px_rgba(229,9,20,0.98)]"
                style={{
                  width: "min(245px, 46vw)",
                  height: "min(245px, 46vw)",
                }}
              >
                {C_CUT_SLICES.map((slice) => (
                  <path
                    key={slice.id}
                    d={slice.d}
                    stroke={slice.color}
                    strokeWidth="22"
                    strokeLinecap="round"
                    style={{
                      "--slice-dx": `${slice.dx}px`,
                      "--slice-dy": `${slice.dy}px`,
                      "--slice-rot": `${slice.rot}deg`,
                      transformOrigin: "84px 90px",
                      animation: `cSlowBreakCut ${C_DUR}s cubic-bezier(0.22,1,0.36,1) ${slice.delay}s forwards`,
                    }}
                  />
                ))}
              </svg>
            </div>

            {/* Step 2: "Cine" + "DNA" join, then "AI" lands */}
            <div className="relative z-10 flex flex-col items-center justify-center px-6 text-center">
              <div className="flex flex-wrap items-baseline justify-center gap-x-3 font-display text-6xl font-black sm:text-8xl">
                <span className="inline-flex items-baseline">
                  <span
                    style={{
                      animation: `cineSlowJoin 1.85s cubic-bezier(0.22,1,0.36,1) ${TL.reveal}s both`,
                    }}
                    className="text-[#e50914] drop-shadow-[0_0_38px_rgba(229,9,20,0.98)]"
                  >
                    Cine
                  </span>
                  <span
                    style={{
                      animation: `dnaSlowJoin 2.35s cubic-bezier(0.22,1,0.36,1) ${TL.dna}s both`,
                    }}
                    className="bg-gradient-to-b from-sky-200 via-sky-400 to-blue-600 bg-clip-text text-transparent drop-shadow-[0_0_32px_rgba(56,189,248,0.82)]"
                  >
                    DNA
                  </span>
                </span>

                <span
                  style={{
                    animation: `cineDnaAiReveal 1.35s cubic-bezier(0.22,1,0.36,1) ${TL.ai}s both, aiPulse 2.2s ease-in-out ${TL.ai + 1.4}s infinite`,
                  }}
                  className="rounded-2xl border border-sky-300/35 bg-gradient-to-br from-white/15 via-sky-400/15 to-indigo-500/15 px-3.5 py-0.5 text-4xl tracking-wider text-white backdrop-blur-md sm:text-6xl"
                >
                  <span className="bg-gradient-to-r from-white via-sky-200 to-indigo-200 bg-clip-text text-transparent">
                    AI
                  </span>
                </span>
              </div>

              <p
                style={{ animation: `subFade 1.6s ease-out ${TL.sub}s both` }}
                className="mt-4 text-xs font-bold uppercase tracking-[0.28em] text-white/80 sm:text-sm"
              >
                Decoding Your Cinema Universe
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
