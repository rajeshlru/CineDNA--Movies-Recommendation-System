import {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useMemo,
  useCallback,
  memo,
} from "react";
import { useNavigate } from "react-router-dom";
import { Play, Layers, Wand2, Cpu, ArrowRight, Volume2 } from "lucide-react";
import { fetchMovieDetails } from "../api/movieApi";
import PosterArtwork from "../components/PosterArtwork";
import AuthModal from "../components/AuthModal";
import { useAuth } from "../context/AuthContext";

const DESIGN_H = 576;
const WIDE_ASPECT = 1.25;

const PORTRAIT = { top: 48, w: 421, h: 515 };
const FINGER_IN_PORTRAIT = { x: 90, y: 176 };
const SPOT = { w: 135, h: 181 };

const EASE = "cubic-bezier(0.22,1,0.36,1)";
const ROTATE_MS = 3400;
const MASTER_VOLUME = 1.6;

const RING_MOVIES = [
  {
    title: "Interstellar",
    tag: "SCI-FI EPIC",
    accent: "#38bdf8",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BYzdjMDAxZGItMjI2My00ODA1LTlkNzItOWFjMDU5ZDJlYWY3XkEyXkFqcGc@._V1_QL75_UX380_CR0,0,380,562_.jpg",
  },
  {
    title: "Avatar",
    tag: "FANTASY WORLD",
    accent: "#22d3ee",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BNmQxNjZlZTctMWJiMC00NGMxLWJjNTctNTFiNjA1Njk3ZDQ5XkEyXkFqcGc@._V1_QL75_UX380_CR0,0,380,562_.jpg",
  },
  {
    title: "Mad Max: Fury Road",
    tag: "HIGH OCTANE",
    accent: "#facc15",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BN2EwM2I5OWMtMGQyMi00Zjg1LWJkNTctZTdjYTA4OGUwZjMyXkEyXkFqcGdeQXVyMTMxODk2OTU@._V1_SX300.jpg",
  },
  {
    title: "John Wick",
    tag: "ACTION NOIR",
    accent: "#f43f5e",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BMTU2NjA1ODgzMF5BMl5BanBnXkFtZTgwMTM2MTI4MjE@._V1_QL75_UX380_CR0,0,380,562_.jpg",
  },
  {
    title: "Gladiator",
    tag: "HISTORIC DRAMA",
    accent: "#f59e0b",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BYWQ4YmNjYjEtOWE1Zi00Y2U4LWI4NTAtMTU0MjkxNWQ1ZmJiXkEyXkFqcGc@._V1_QL75_UX380_CR0,0,380,562_.jpg",
  },
  {
    title: "The Avengers",
    tag: "HERO SAGA",
    accent: "#60a5fa",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BNGE0YTVjNzUtNzJjOS00NGNlLTgxMzctZTY4YTE1Y2Y1ZTU4XkEyXkFqcGc@._V1_QL75_UX380_CR0,0,380,562_.jpg",
  },
  {
    title: "The Matrix",
    tag: "CYBER MYSTERY",
    accent: "#10b981",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BN2NmN2VhMTQtMDNiOS00NDlhLTliMjgtODE2ZTY0ODQyNDRhXkEyXkFqcGc@._V1_QL75_UX380_CR0,0,380,562_.jpg",
  },
  {
    title: "Guardians of the Galaxy",
    tag: "COSMIC ACTION",
    accent: "#ec4899",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BMTAwMjU5OTgxNjZeQTJeQWpwZ15BbWU4MDUxNDYxODEx._V1_SX300.jpg",
  },
  {
    title: "The Dark Knight",
    tag: "DARK THRILLER",
    accent: "#ef4444",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BMTMxNTMwODM0NF5BMl5BanBnXkFtZTcwODAyMTk2Mw@@._V1_QL75_UX380_CR0,0,380,562_.jpg",
  },
  {
    title: "Dune",
    tag: "DESERT SAGA",
    accent: "#fb923c",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BMDQ0NjgyN2YtNWViNS00YjA3LTkxNDktYzFkZTExZGMxZDkxXkEyXkFqcGdeQXVyODE5NzE3OTE@._V1_SX300.jpg",
  },
  {
    title: "Inception",
    tag: "MIND-BENDER",
    accent: "#818cf8",
    poster_url:
      "https://m.media-amazon.com/images/M/MV5BMjAxMzY3NjcxNF5BMl5BanBnXkFtZTcwNTI5OTM0Mw@@._V1_QL75_UX380_CR0,0,380,562_.jpg",
  },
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

function buildTallSlots(cx, cy, uc, rxFactor) {
  const rx = 168 * rxFactor;
  const ry = 196;
  const slots = [
    {
      cx: cx - 90 * uc,
      cy: cy - 114 * uc,
      w: 92 * uc,
      h: 126 * uc,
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

      if (Math.abs(dx) < 76 && Math.abs(dy) < 115) {
        dx += cosA >= 0 ? 78 : -78;
      }

      const z =
        sinA > 0 ? 26 + Math.round(sinA * 5) : 10 + Math.round((sinA + 1) * 4);

      return {
        cx: cx + dx * uc,
        cy: cy + dy * uc,
        w: 56 * uc,
        h: 80 * uc,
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
    dx: -24,
    dy: -34,
    rot: -15,
    delay: 0.1,
  },
  {
    id: "mid",
    d: "M42 74 C42 84, 42 96, 42 106",
    color: "#e50914",
    dx: -36,
    dy: 0,
    rot: -6,
    delay: 0.38,
  },
  {
    id: "bot",
    d: "M42 106 C42 150, 98 158, 126 140",
    color: "#b80610",
    dx: 24,
    dy: 34,
    rot: 15,
    delay: 0.66,
  },
];

const C_DUR = 2.4;
const T_BREAK = C_CUT_SLICES.map((sl) => sl.delay);
const T_REJOIN = T_BREAK.map((d) => d + C_DUR * 0.5);
const T_SURGE = T_BREAK.map((d) => d + C_DUR * 0.76);
const SLASH_DUR = 0.82;
const SLASH_LEAD = SLASH_DUR * 0.131;

const BAR_CUT_TIMES = T_BREAK.map((b) =>
  Math.max(0.02, b - SLASH_LEAD + SLASH_DUR * 0.26),
);

const TL = {
  cut1: BAR_CUT_TIMES[0],
  cut2: BAR_CUT_TIMES[1],
  cut3: BAR_CUT_TIMES[2],
  impact: T_SURGE[0],
  reveal: T_SURGE[1],
  dna: T_SURGE[2],
  ai: T_SURGE[2] + 0.65,
  sub: T_SURGE[2] + 1.0,
  fadeOut: 5.55,
  navigate: 6.1,
};

const SLASHES = [
  {
    top: "44%",
    rz: "-24deg",
    h: 3.5,
    via: "via-rose-100",
    glow: "0 0 28px rgba(255,65,80,0.98), 0 0 12px rgba(255,255,255,0.8)",
  },
  {
    top: "54%",
    rz: "-24deg",
    h: 2.5,
    via: "via-sky-100",
    glow: "0 0 22px rgba(56,189,248,0.92), 0 0 10px rgba(255,255,255,0.75)",
  },
  {
    top: "47%",
    rz: "21deg",
    h: 3,
    via: "via-amber-100",
    glow: "0 0 26px rgba(251,113,133,0.95), 0 0 12px rgba(255,255,255,0.8)",
  },
];
const BREAK_RING_COLORS = [
  "rgba(255,90,100,0.95)",
  "rgba(125,211,252,0.9)",
  "rgba(255,220,225,0.92)",
];
const SURGE_RING_COLORS = [
  "rgba(255,70,85,0.85)",
  "rgba(56,189,248,0.85)",
  "rgba(167,139,250,0.85)",
];

const DUST = Array.from({ length: 16 }, (_, i) => {
  const bokeh = i % 4 === 3;
  const tint = ["rgba(186,214,255,", "rgba(255,120,130,", "rgba(255,255,255,"][
    i % 3
  ];
  return {
    left: `${(i * 37 + 11) % 96}%`,
    top: `${22 + ((i * 53 + 7) % 70)}%`,
    size: bokeh ? 34 + (i % 5) * 9 : 1.6 + (i % 3) * 0.9,
    dx: (i % 2 ? 1 : -1) * (12 + (i % 4) * 9),
    dur: 14 + (i % 5) * 2.6,
    delay: -((i * 1.9) % 15),
    op: bokeh ? 0.5 : 0.75,
    bg: bokeh
      ? `radial-gradient(circle, ${tint}0.2), transparent 70%)`
      : `${tint}0.85)`,
    glow: bokeh ? "none" : `0 0 8px ${tint}0.8)`,
  };
});

const SPARKS = Array.from({ length: 20 }, (_, i) => {
  const a = (i / 20) * Math.PI * 2 + (i % 2) * 0.12;
  const d = 24 + ((i * 7) % 5) * 7;
  return {
    sx: Number((Math.cos(a) * d).toFixed(1)),
    sy: Number((Math.sin(a) * d).toFixed(1)),
    sa: Math.round((a * 180) / Math.PI),
    len: 10 + (i % 3) * 6,
    bg: i % 3 === 0 ? "#ffffff" : i % 3 === 1 ? "#ff5a66" : "#7dd3fc",
  };
});

function upgradeHD(url) {
  if (!url) return url;
  return url
    .replace(/_V1_SX\d+\.jpg/i, "_V1_SX640.jpg")
    .replace("600x600bb", "1200x1200bb");
}

function createNoiseBuffer(ctx) {
  const noiseBuf = ctx.createBuffer(
    1,
    Math.floor(ctx.sampleRate * 2),
    ctx.sampleRate,
  );
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

function scheduleCineDnaSound(ctx, noiseBuf, base) {
  const now = ctx.currentTime;
  const at = (x) => Math.max(now, base + Math.max(0, x));

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-9, now);
  compressor.knee.setValueAtTime(12, now);
  compressor.ratio.setValueAtTime(8, now);
  compressor.attack.setValueAtTime(0.002, now);
  compressor.release.setValueAtTime(0.42, now);

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(MASTER_VOLUME, now);

  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.setValueAtTime(-3, now);
  limiter.knee.setValueAtTime(0, now);
  limiter.ratio.setValueAtTime(20, now);
  limiter.attack.setValueAtTime(0.001, now);
  limiter.release.setValueAtTime(0.2, now);

  compressor.connect(masterGain);
  masterGain.connect(limiter);
  limiter.connect(ctx.destination);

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
    sub.frequency.exponentialRampToValueAtTime(endFreq * 0.5, startTime + 0.24);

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

  const playShinyBarCut = (cutT, i) => {
    const k = 1 + i * 0.24;
    noiseHit(at(cutT - 0.08), 0.13, {
      type: "bandpass",
      f0: 1500 * k,
      f1: 7600 * k,
      q: 6.5,
      peak: 0.38,
      attack: 0.015,
    });
    noiseHit(at(cutT), 0.24, {
      type: "highpass",
      f0: 2500 * k,
      f1: 950,
      q: 1.8,
      peak: 0.6,
      attack: 0.002,
    });
    tone(at(cutT), 240 * k, 0.15, 0.62, {
      type: "triangle",
      f1: 52,
      attack: 0.002,
    });
    [3520, 4820, 6340].forEach((f, j) =>
      tone(at(cutT + j * 0.01), f * k * (1 + j * 0.015), 0.28 + j * 0.05, 0.1, {
        type: "sine",
        attack: 0.002,
      }),
    );
  };

  BAR_CUT_TIMES.forEach((cutT, i) => {
    playShinyBarCut(cutT, i);
  });

  const tensionOsc = ctx.createOscillator();
  const tensionFilter = ctx.createBiquadFilter();
  const tensionGain = ctx.createGain();

  tensionOsc.type = "sawtooth";
  tensionOsc.frequency.setValueAtTime(55, at(BAR_CUT_TIMES[0]));
  tensionOsc.frequency.exponentialRampToValueAtTime(208, at(TL.impact - 0.02));

  tensionFilter.type = "bandpass";
  tensionFilter.Q.setValueAtTime(5.0, at(BAR_CUT_TIMES[0]));
  tensionFilter.frequency.setValueAtTime(190, at(BAR_CUT_TIMES[0]));
  tensionFilter.frequency.exponentialRampToValueAtTime(
    1640,
    at(TL.impact - 0.02),
  );

  tensionGain.gain.setValueAtTime(0.0005, at(BAR_CUT_TIMES[0]));
  tensionGain.gain.linearRampToValueAtTime(0.18, at(TL.impact - 0.45));
  tensionGain.gain.exponentialRampToValueAtTime(0.0001, at(TL.impact + 0.04));

  tensionOsc.connect(tensionFilter);
  tensionFilter.connect(tensionGain);
  tensionGain.connect(compressor);
  tensionOsc.start(at(BAR_CUT_TIMES[0]));
  tensionOsc.stop(at(TL.impact + 0.07));

  T_REJOIN.forEach((r, i) => {
    const f = [880, 1174.66, 1567.98][i];
    noiseHit(at(r - 0.11), 0.15, {
      f0: 550,
      f1: 3900,
      q: 3.8,
      peak: 0.16,
      attack: 0.09,
    });
    tone(at(r), f, 0.55, 0.13);
    tone(at(r), f * 2, 0.38, 0.05, { type: "triangle" });
    tone(at(r), 116 * (1 + i * 0.12), 0.2, 0.32, { f1: 72, attack: 0.004 });
  });

  T_SURGE.forEach((sg, i) => {
    const k = 1 + i * 0.17;
    noiseHit(at(sg - 0.06), 0.65, {
      f0: 260 * k,
      f1: 4500 * k,
      q: 2.6,
      peak: 0.4,
      attack: 0.15,
    });
    tone(at(sg), 96, 0.52, 0.45, { f1: 38, attack: 0.008 });
  });

  tudumHit(at(TL.impact), 156, 52, 0.45, 0.98);
  tudumHit(at(TL.reveal), 110, 29, 1.95, 1.0);
  tudumHit(at(TL.dna), 132, 40, 0.85, 0.85);

  const swell = ctx.createBufferSource();
  swell.buffer = noiseBuf;
  const swellFilter = ctx.createBiquadFilter();
  swellFilter.type = "bandpass";
  swellFilter.Q.setValueAtTime(3.8, at(TL.reveal));
  swellFilter.frequency.setValueAtTime(220, at(TL.reveal));
  swellFilter.frequency.exponentialRampToValueAtTime(
    3100,
    at(TL.reveal + 0.65),
  );
  swellFilter.frequency.exponentialRampToValueAtTime(340, at(TL.reveal + 1.32));
  const swellGain = ctx.createGain();
  swellGain.gain.setValueAtTime(0.0001, at(TL.reveal));
  swellGain.gain.linearRampToValueAtTime(0.32, at(TL.reveal + 0.6));
  swellGain.gain.exponentialRampToValueAtTime(0.0001, at(TL.reveal + 1.35));
  swell.connect(swellFilter);
  swellFilter.connect(swellGain);
  swellGain.connect(compressor);
  swell.start(at(TL.reveal), 0.3);
  swell.stop(at(TL.reveal + 1.38));

  const chordNotes = [
    { freq: 65.41, type: "sine", peak: 0.14, delay: TL.reveal + 0.08 },
    { freq: 130.81, type: "sawtooth", peak: 0.082, delay: TL.reveal + 0.18 },
    { freq: 196.0, type: "triangle", peak: 0.075, delay: TL.dna + 0.02 },
    { freq: 246.94, type: "sawtooth", peak: 0.056, delay: TL.dna + 0.1 },
    { freq: 293.66, type: "triangle", peak: 0.056, delay: TL.dna + 0.18 },
    { freq: 392.0, type: "sine", peak: 0.065, delay: TL.ai },
  ];

  chordNotes.forEach(({ freq, type, peak, delay }) => {
    const osc = ctx.createOscillator();
    const lpf = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, at(delay));

    lpf.type = "lowpass";
    lpf.frequency.setValueAtTime(240, at(delay));
    lpf.frequency.exponentialRampToValueAtTime(3400, at(delay + 1.5));
    lpf.frequency.exponentialRampToValueAtTime(920, at(TL.fadeOut + 0.4));

    gain.gain.setValueAtTime(0.0001, at(delay));
    gain.gain.linearRampToValueAtTime(peak, at(delay + 1.0));
    gain.gain.exponentialRampToValueAtTime(0.0001, at(TL.fadeOut + 0.45));

    osc.connect(lpf);
    lpf.connect(gain);
    gain.connect(compressor);

    osc.start(at(delay));
    osc.stop(at(TL.fadeOut + 0.5));
  });

  tone(at(TL.ai), 784, 1.15, 0.085, { attack: 0.004 });
  [1568, 2093, 2637].forEach((f, j) =>
    tone(at(TL.ai + j * 0.08), f, 0.88, 0.065, { attack: 0.004 }),
  );

  noiseHit(at(TL.sub), 1.45, {
    f0: 5400,
    f1: 8000,
    q: 1.2,
    peak: 0.028,
    attack: 0.8,
  });

  return {
    stop() {
      try {
        const t = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(t);
        masterGain.gain.setTargetAtTime(0, t, 0.03);
        setTimeout(() => {
          try {
            masterGain.disconnect();
            limiter.disconnect();
          } catch {}
        }, 260);
      } catch {}
    },
  };
}

const CARD_STYLE = {
  wide: {
    persp: 900,
    padSpot: 4,
    rSpot: 15,
    rInSpot: 11,
    tag: 8.5,
    title: 12,
    glowSpot: "0 0 44px rgba(125,211,252,0.7), 0 22px 50px rgba(0,0,0,0.75)",
    glow: "0 10px 24px rgba(0,0,0,0.65)",
    ms: 1100,
  },
  tall: {
    persp: 800,
    padSpot: 3,
    rSpot: 13,
    rInSpot: 10,
    tag: 7.5,
    title: 10,
    glowSpot: "0 0 32px rgba(125,211,252,0.72), 0 16px 34px rgba(0,0,0,0.8)",
    glow: "0 8px 18px rgba(0,0,0,0.7)",
    ms: 1000,
  },
};

const OrbitCard = memo(function OrbitCard({
  movie,
  idx,
  poster,
  slot,
  base,
  variant,
  k,
  onSelectIdx,
}) {
  const c = CARD_STYLE[variant];
  const spot = Boolean(slot.spot);
  const cardMovie = useMemo(
    () => ({
      ...movie,
      poster_url: poster || upgradeHD(movie.poster_url) || null,
    }),
    [movie, poster],
  );

  const x = slot.cx - base.w / 2;
  const y = slot.cy - base.h / 2;
  const sx = slot.w / base.w;
  const sy = slot.h / base.h;
  const t = `${c.ms}ms ${EASE}`;

  return (
    <div
      className="gs-card"
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: base.w,
        height: base.h,
        transform: `translate3d(${x}px, ${y}px, 0) perspective(${c.persp}px) rotateY(${slot.rotY}deg) scale(${sx}, ${sy})`,
        opacity: slot.op,
        zIndex: slot.z,
        transition: `transform ${t}, opacity ${t}`,
        "--fd": `${-(idx % 9) * 0.8}s`,
      }}
    >
      <button
        type="button"
        onClick={() => onSelectIdx(idx)}
        aria-label={`Show ${movie.title}`}
        title={movie.title}
        className="block h-full w-full cursor-pointer overflow-hidden"
        style={{
          padding: c.padSpot * k,
          borderRadius: c.rSpot * k,
          border: "1px solid rgba(180,210,245,0.34)",
          background: "rgba(255,255,255,0.09)",
          boxShadow: c.glow,
        }}
      >
        <div
          className="relative h-full w-full overflow-hidden bg-black/45"
          style={{ borderRadius: c.rInSpot * k }}
        >
          <PosterArtwork
            movie={cardMovie}
            className="relative h-full w-full object-cover"
          />
          <div
            className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent text-left"
            style={{
              padding: 10 * k,
              opacity: spot ? 1 : 0,
              transition: `opacity ${t}`,
            }}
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
        </div>
      </button>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          borderRadius: c.rSpot * k,
          border: "2px solid #e0f2fe",
          boxShadow: c.glowSpot,
          opacity: spot ? 1 : 0,
          transition: `opacity ${t}`,
        }}
      />
    </div>
  );
});

function Ripples({ x, y, k }) {
  const base = { width: 78 * k, height: 20 * k };
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute z-[18]"
      style={{ left: x, top: y, width: 0, height: 0 }}
    >
      <span
        style={{ animation: "rippleWave 2.6s ease-out infinite", ...base }}
        className="gs-live absolute top-0 left-0 rounded-full border-2 border-white/90 shadow-[0_0_16px_rgba(186,230,253,1)]"
      />
      <span
        style={{
          animation: "rippleWave 2.6s ease-out 0.85s infinite",
          ...base,
        }}
        className="gs-live absolute top-0 left-0 rounded-full border border-sky-200/80"
      />
      <span
        style={{ animation: "rippleWave 2.6s ease-out 1.7s infinite", ...base }}
        className="gs-live absolute top-0 left-0 rounded-full border border-sky-100/55"
      />
    </div>
  );
}

function Portrait({ photoError, onError, style, wide }) {
  return (
    <div className="pointer-events-none absolute z-20" style={style}>
      <div
        aria-hidden="true"
        className="gs-breath absolute rounded-full"
        style={{
          inset: wide ? 32 : 18,
          background:
            "radial-gradient(closest-side, rgba(56,189,248,0.2), rgba(129,140,248,0.11) 55%, rgba(239,68,68,0.08) 80%, transparent)",
        }}
      />
      <div
        aria-hidden="true"
        className="gs-breath absolute rounded-full"
        style={{
          left: "-14%",
          top: "18%",
          width: "46%",
          height: "64%",
          background:
            "radial-gradient(closest-side, rgba(229,9,20,0.26), transparent)",
        }}
      />
      <div
        aria-hidden="true"
        className="gs-breath absolute rounded-full"
        style={{
          right: "-14%",
          top: "18%",
          width: "46%",
          height: "64%",
          animationDelay: "-4.5s",
          background:
            "radial-gradient(closest-side, rgba(56,189,248,0.26), transparent)",
        }}
      />
      {!photoError ? (
        <img
          src="/creator.jpg"
          alt="CineDNA Creator"
          onError={onError}
          decoding="async"
          draggable={false}
          className="relative h-full w-full object-cover object-top brightness-105 contrast-105 drop-shadow-[0_18px_42px_rgba(0,0,0,0.9)]"
          style={{
            WebkitMaskImage:
              "radial-gradient(ellipse 75% 84% at 50% 42%, black 60%, transparent 95%)",
            maskImage:
              "radial-gradient(ellipse 75% 84% at 50% 42%, black 60%, transparent 95%)",
          }}
        />
      ) : (
        <div className="relative mx-auto mt-[18%] flex h-[52%] w-[62%] flex-col items-center justify-center rounded-3xl border border-white/15 bg-white/[0.05] p-4 text-center">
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

const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

const PAGE_CSS = `
.gs { height: 100vh; height: 100dvh; -webkit-tap-highlight-color: transparent; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; text-rendering: optimizeLegibility; }

@keyframes rippleWave {
  0% { transform: translate(-50%, -50%) scale(0.5); opacity: 0.95; }
  100% { transform: translate(-50%, -50%) scale(2.1); opacity: 0; }
}
@keyframes cSlowBreakCut {
  0% { transform: translate(0,0) rotate(0deg) scale(1); opacity: 1; }
  52% { transform: translate(var(--slice-dx, -24px), var(--slice-dy, -34px)) rotate(var(--slice-rot, -15deg)) scale(1.11); opacity: 1; }
  78% { transform: translate(0,0) rotate(0deg) scale(1.24); opacity: 1; }
  100% { transform: translate(0,0) rotate(0deg) scale(7.2); opacity: 0; }
}
@keyframes cGlowPulse {
  0% { opacity: 0; transform: scale(0.7); }
  52% { opacity: 0.85; transform: scale(1.15); }
  78% { opacity: 1; transform: scale(1.4); }
  100% { opacity: 0; transform: scale(2.6); }
}
@keyframes slowRazorSlash {
  0% { transform: translateX(-140%) rotate(var(--rz, -24deg)); opacity: 0; }
  13% { opacity: 1; }
  100% { transform: translateX(140%) rotate(var(--rz, -24deg)); opacity: 0; }
}
@keyframes breakRing {
  0% { transform: scale(.3); opacity: .98; }
  100% { transform: scale(2.85); opacity: 0; }
}
@keyframes rejoinPulse {
  0% { transform: scale(.35); opacity: 0; }
  35% { opacity: .95; }
  100% { transform: scale(1.55); opacity: 0; }
}
@keyframes surgeRing {
  0% { transform: scale(.4); opacity: .88; }
  100% { transform: scale(5.4); opacity: 0; }
}
@keyframes cinemaGraceAura {
  0% { opacity: 0; transform: scale(0.55); }
  45% { opacity: 0.92; transform: scale(1.2); }
  100% { opacity: 0; transform: scale(1.9); }
}
@keyframes dnaBackdropShine {
  0% { opacity: 0; transform: scale(0.78) rotate(0deg); }
  50% { opacity: 0.92; transform: scale(0.98) rotate(8deg); }
  100% { opacity: 0.68; transform: scale(1.04) rotate(14deg); }
}
@keyframes anamorphicBeam {
  0% { opacity: 0; transform: scaleX(0.25); }
  35% { opacity: 0.9; transform: scaleX(1.08); }
  100% { opacity: 0; transform: scaleX(1.45); }
}
@keyframes cineSlowJoin {
  0% { opacity: 0; transform: translate3d(-44px,0,0) scale(0.92); }
  55% { opacity: 0.85; transform: translate3d(-11px,0,0) scale(0.99); }
  100% { opacity: 1; transform: translate3d(0,0,0) scale(1); }
}
@keyframes dnaSlowJoin {
  0% { opacity: 0; transform: translate3d(52px,0,0) scale(0.9); }
  50% { opacity: 0.78; transform: translate3d(15px,0,0) scale(0.98); }
  100% { opacity: 1; transform: translate3d(0,0,0) scale(1); }
}
@keyframes cineDnaAiReveal {
  0% { opacity: 0; transform: translate3d(0,16px,0) scale(0.8); }
  65% { opacity: 0.92; transform: translate3d(0,2px,0) scale(1.04); }
  100% { opacity: 1; transform: translate3d(0,0,0) scale(1); }
}
@keyframes topWelcomeReveal {
  0% { opacity: 0; transform: translate(-50%, -18px) scale(0.92); }
  100% { opacity: 1; transform: translate(-50%, 0) scale(1); }
}
@keyframes subFade {
  0% { opacity: 0; transform: translate3d(0,8px,0); }
  100% { opacity: 1; transform: translate3d(0,0,0); }
}
@keyframes spotGlow { 0%, 100% { opacity: .78; } 50% { opacity: 1; } }
@keyframes ambientDrift {
  0%, 100% { transform: scale(1) translate3d(0, 0, 0); }
  50% { transform: scale(1.05) translate3d(1%, -1%, 0); }
}
@keyframes launchIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes launchOut { from { opacity: 1; } to { opacity: 0; } }
@keyframes impactFlash {
  0% { opacity: 0; transform: scale(.4); }
  12% { opacity: .98; }
  100% { opacity: 0; transform: scale(2.5); }
}
@keyframes impactShake {
  0%, 100% { transform: translate3d(0,0,0) scale(1); }
  18% { transform: translate3d(-4px,2px,0) scale(1.01); }
  36% { transform: translate3d(3px,-2px,0) scale(1.014); }
  54% { transform: translate3d(-2px,1px,0) scale(1.006); }
  74% { transform: translate3d(1px,-1px,0) scale(1.003); }
}
@keyframes aiGlow { 0%, 100% { opacity: .55; } 50% { opacity: 1; } }

@keyframes gsFade { from { opacity: 0; } to { opacity: 1; } }
@keyframes gsRise { from { opacity: 0; transform: translate3d(0,14px,0); } to { opacity: 1; transform: translate3d(0,0,0); } }
@keyframes gsDrop { from { opacity: 0; transform: translate3d(0,-10px,0); } to { opacity: 1; transform: translate3d(0,0,0); } }
@keyframes gsBarGrow { from { opacity: 0; transform: scaleY(0); } to { opacity: 1; transform: scaleY(1); } }
@keyframes gsBreath { 0%, 100% { opacity: .55; } 50% { opacity: 1; } }
@keyframes gsFloat { 0%, 100% { transform: translate3d(0,0,0); } 50% { transform: translate3d(0,-3px,0); } }
@keyframes gsDust {
  0% { opacity: 0; transform: translate3d(0,0,0) scale(.8); }
  18% { opacity: var(--do, .7); }
  82% { opacity: var(--do, .7); }
  100% { opacity: 0; transform: translate3d(var(--dx, 16px),-110px,0) scale(1.15); }
}
@keyframes gsGridDrift {
  0% { transform: scale(1.02) translate3d(-1%,0,0); }
  100% { transform: scale(1.06) translate3d(1%,-1%,0); }
}
@keyframes gsBtnSheen {
  0%, 62% { transform: translate3d(-160%,0,0) skewX(-18deg); }
  100% { transform: translate3d(420%,0,0) skewX(-18deg); }
}
@keyframes gsSweep {
  0% { transform: translate3d(-80%,0,0) skewX(-16deg); opacity: 0; }
  6% { opacity: 1; }
  40% { opacity: 1; }
  46%, 100% { transform: translate3d(380%,0,0) skewX(-16deg); opacity: 0; }
}
@keyframes sparkOut {
  0% { opacity: 0; transform: translate3d(0,0,0) rotate(var(--sa, 0deg)) scaleX(1); }
  10% { opacity: 1; }
  100% { opacity: 0; transform: translate3d(calc(var(--sx, 0) * 1vmin), calc(var(--sy, 0) * 1vmin), 0) rotate(var(--sa, 0deg)) scaleX(.25); }
}
@keyframes gsLeak {
  0% { opacity: 0; transform: translate3d(-230%,0,0) skewX(-14deg); }
  25% { opacity: 1; }
  75% { opacity: 1; }
  100% { opacity: 0; transform: translate3d(230%,0,0) skewX(-14deg); }
}
@keyframes logoGlint {
  0% { opacity: 0; transform: translate3d(-34vw,0,0) skewX(-18deg); }
  30% { opacity: 1; }
  100% { opacity: 0; transform: translate3d(34vw,0,0) skewX(-18deg); }
}
@keyframes lineGrow {
  0% { opacity: 0; transform: scaleX(0); }
  100% { opacity: 1; transform: scaleX(1); }
}

.gs-fade-in { animation: gsFade 1.7s ${EASE} .1s backwards; }
.gs-live, .gs-ambient, .gs-sweep { will-change: transform, opacity; }
.gs-ambient { animation: ambientDrift 16s ease-in-out infinite; }
.gs-sweep { animation: gsSweep 18s linear 2.5s infinite; }
.gs-breath { animation: gsBreath 9s ease-in-out infinite; will-change: opacity; }
.gs-grid { animation: gsGridDrift 28s ease-in-out infinite alternate; will-change: transform; }
.gs-dust { position: absolute; border-radius: 999px; opacity: 0; animation: gsDust var(--dd, 16s) linear var(--dl, 0s) infinite; }
.gs-card { will-change: transform, opacity; }
.gs-card button, .gs-card > span { animation: gsFloat 7s ease-in-out var(--fd, 0s) infinite; }
.gs-card:hover { opacity: 1 !important; }
.gs-card button:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
.gs-grain { background-image: ${GRAIN}; background-size: 160px 160px; opacity: .05; }

.gs[data-launching="1"] .gs-live,
.gs[data-launching="1"] .gs-ambient,
.gs[data-launching="1"] .gs-sweep,
.gs[data-launching="1"] .gs-breath,
.gs[data-launching="1"] .gs-grid,
.gs[data-launching="1"] .gs-card button,
.gs[data-launching="1"] .gs-card > span,
.gs[data-launching="1"] .gs-btn::after,
.gs[data-auth="1"] .gs-live,
.gs[data-auth="1"] .gs-sweep,
.gs[data-auth="1"] .gs-card button,
.gs[data-auth="1"] .gs-card > span,
.gs[data-auth="1"] .gs-btn::after { animation-play-state: paused !important; }
.gs[data-resizing="1"] .gs-card { transition: none !important; }

.gs-launch[data-run="0"] * { animation-play-state: paused !important; }

.gs-header, .gs-footer { position: absolute; left: 0; right: 0; z-index: 40; }
.gs-header { top: 0; display: flex; align-items: center; justify-content: space-between; gap: 10px; isolation: isolate; animation: gsDrop 1s ${EASE} .25s backwards; }
.gs-header::before { content: ""; position: absolute; inset: 0 0 -22px 0; z-index: -1; pointer-events: none; background: linear-gradient(to bottom, rgba(4,6,12,.7), transparent); }
.gs-footer { bottom: 0; display: flex; }

.gs-logo { display: flex; align-items: center; gap: calc(8 * var(--u)); flex: none; }
.gs-logo-text { font-size: max(16px, calc(20 * var(--u))); font-weight: 900; letter-spacing: .02em; color: #fff; text-shadow: 0 0 14px rgba(255,255,255,.4); }
.gs-logo-text span { color: #ef4444; text-shadow: 0 0 14px rgba(239,68,68,.9); }

.gs-pill { min-width: 0; overflow: hidden; border: 1px solid rgba(255,255,255,.16); background: linear-gradient(180deg, rgba(255,255,255,.09), rgba(255,255,255,.04)); box-shadow: inset 0 1px 0 rgba(255,255,255,.1); color: rgba(255,255,255,.88); font-weight: 600; border-radius: 999px; white-space: nowrap; display: flex; align-items: center; }
.gs-pill span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gs-pill-tall { display: none; }

.gs-bar { flex: none; border-radius: 999px; background: linear-gradient(to bottom, #ef4444, #dc2626 55%, #3b82f6); box-shadow: 0 0 18px rgba(220,38,38,.9); align-self: stretch; transform-origin: top; animation: gsBarGrow 1.1s ${EASE} .45s backwards; }
.gs-copy { display: flex; align-items: stretch; min-width: 0; }
.gs-h1 { font-weight: 900; text-transform: uppercase; color: #fff; word-spacing: .28em; text-wrap: balance; text-shadow: 0 2px 14px rgba(0,0,0,1), 0 0 18px rgba(255,255,255,.2); animation: gsRise 1.1s ${EASE} .6s backwards; }
.gs-tag { font-weight: 800; text-transform: uppercase; color: #fff; text-shadow: 0 2px 10px rgba(0,0,0,.95); animation: gsRise 1.1s ${EASE} .8s backwards; }
.gs-desc { color: rgba(255,255,255,.92); text-shadow: 0 2px 10px rgba(0,0,0,.95); animation: gsRise 1.1s ${EASE} .98s backwards; }
.gs-desc strong { color: #fff; }
.gs-desc .blend { color: #7dd3fc; }
.gs-cta { display: flex; flex-direction: column; animation: gsRise 1.1s ${EASE} 1.15s backwards; }

.gs-btn {
  position: relative; overflow: hidden; isolation: isolate;
  display: inline-flex; align-items: center; justify-content: center; border-radius: 999px; color: #fff;
  font-weight: 900; text-transform: uppercase; letter-spacing: .07em; cursor: pointer; border: 0;
  touch-action: manipulation;
  background: linear-gradient(100deg, #e5384a 0%, #c43c62 38%, #6a50d8 72%, #2f6fe0 100%);
  box-shadow: 0 8px 22px -4px rgba(0,0,0,.7), 0 10px 30px -10px rgba(196,60,98,.6), inset 0 0 0 1px rgba(255,255,255,.14), inset 0 1px 0 rgba(255,255,255,.3);
  transition: transform .38s ${EASE}, filter .38s ease, box-shadow .38s ease;
}
.gs-btn::after {
  content: ""; position: absolute; top: 0; bottom: 0; left: 0; width: 38%; pointer-events: none;
  background: linear-gradient(100deg, transparent, rgba(255,255,255,.38), transparent);
  transform: translate3d(-160%,0,0) skewX(-18deg);
  animation: gsBtnSheen 6.5s ${EASE} 2.2s infinite;
}
.gs-btn:active { transform: scale(.965); transition-duration: .12s; }
.gs-btn:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
.gs-btn svg.arrow { transition: transform .38s ${EASE}; }
@media (hover: hover) {
  .gs-btn:hover { transform: scale(1.045); filter: brightness(1.08); box-shadow: 0 10px 26px -4px rgba(0,0,0,.75), 0 14px 38px -10px rgba(196,60,98,.8), inset 0 0 0 1px rgba(255,255,255,.2), inset 0 1px 0 rgba(255,255,255,.34); }
  .gs-btn:hover svg.arrow { transform: translateX(4px); }
}
.gs-strip { display: flex; align-items: center; color: rgba(255,255,255,.78); font-weight: 500; white-space: nowrap; }
.gs-strip span { display: inline-flex; align-items: center; gap: .3em; }

.gs[data-mode="wide"] .gs-header { padding: calc(27 * var(--u) + env(safe-area-inset-top, 0px)) calc(27 * var(--u) + env(safe-area-inset-right, 0px)) 0 calc(26 * var(--u) + env(safe-area-inset-left, 0px)); }
.gs[data-mode="wide"] .gs-pill { height: max(24px, calc(26 * var(--u))); padding: 0 calc(16 * var(--u)); font-size: max(9px, calc(10.5 * var(--u))); letter-spacing: .04em; }
.gs[data-mode="wide"] .gs-footer { align-items: flex-end; justify-content: space-between; gap: calc(24 * var(--u)); padding: 0 calc(27 * var(--u) + env(safe-area-inset-right, 0px)) calc(14 * var(--u) + env(safe-area-inset-bottom, 0px)) calc(26 * var(--u) + env(safe-area-inset-left, 0px)); }
.gs[data-mode="wide"] .gs-copy { gap: calc(18 * var(--u)); }
.gs[data-mode="wide"] .gs-bar { width: max(4px, calc(6 * var(--u))); }
.gs[data-mode="wide"] .gs-h1 { font-size: max(15px, calc(25 * var(--u))); line-height: .95; letter-spacing: -.02em; }
.gs[data-mode="wide"] .gs-tag { margin-top: calc(6 * var(--u)); font-size: max(10px, calc(13.5 * var(--u))); letter-spacing: .08em; }
.gs[data-mode="wide"] .gs-desc { margin-top: calc(3 * var(--u)); font-size: max(10px, calc(12.5 * var(--u))); }
.gs[data-mode="wide"] .gs-cta { align-items: flex-end; gap: calc(12 * var(--u)); }
.gs[data-mode="wide"] .gs-btn { width: max(170px, calc(202 * var(--u))); height: max(38px, calc(40 * var(--u))); gap: calc(10 * var(--u)); font-size: max(11px, calc(12.5 * var(--u))); }
.gs[data-mode="wide"] .gs-strip { gap: calc(12 * var(--u)); font-size: max(9px, calc(10 * var(--u))); }

.gs[data-mode="tall"] .gs-header { padding: calc(12 * var(--u) + env(safe-area-inset-top, 0px)) calc(16 * var(--u) + env(safe-area-inset-right, 0px)) 0 calc(16 * var(--u) + env(safe-area-inset-left, 0px)); }
.gs[data-mode="tall"] .gs-pill { padding: calc(4 * var(--u)) calc(10 * var(--u)); font-size: max(8px, calc(8.5 * var(--u))); letter-spacing: .05em; }
.gs[data-mode="tall"] .gs-pill-wide { display: none; }
.gs[data-mode="tall"] .gs-pill-tall { display: inline; }
.gs[data-mode="tall"] .gs-footer { flex-direction: column; gap: calc(10 * var(--u)); padding: 0 calc(16 * var(--u) + env(safe-area-inset-right, 0px)) calc(14 * var(--u) + env(safe-area-inset-bottom, 0px)) calc(16 * var(--u) + env(safe-area-inset-left, 0px)); }
.gs[data-mode="tall"] .gs-copy { gap: calc(12 * var(--u)); }
.gs[data-mode="tall"] .gs-bar { width: max(3px, calc(4 * var(--u))); }
.gs[data-mode="tall"] .gs-h1 { font-size: max(14px, calc(16 * var(--u))); line-height: 1.15; }
.gs[data-mode="tall"] .gs-tag { margin-top: calc(2 * var(--u)); font-size: max(10px, calc(11 * var(--u))); letter-spacing: .12em; }
.gs[data-mode="tall"] .gs-desc { margin-top: calc(2 * var(--u)); font-size: max(10px, calc(10.5 * var(--u))); line-height: 1.35; }
.gs[data-mode="tall"] .gs-cta { gap: calc(10 * var(--u)); flex-direction: column-reverse; }
.gs[data-mode="tall"] .gs-btn { width: 100%; max-width: calc(440 * var(--u)); align-self: center; min-height: 44px; height: calc(46 * var(--u)); gap: calc(12 * var(--u)); font-size: max(13px, calc(14 * var(--u))); }
.gs[data-mode="tall"] .gs-strip { justify-content: space-between; flex-wrap: wrap; row-gap: 4px; font-size: max(9px, calc(9.5 * var(--u))); }

@media (prefers-reduced-motion: reduce) {
  .gs, .gs *, .gs *::before, .gs *::after { animation: none !important; transition-duration: .01ms !important; }
}
`;

export default function GetStartedPage({
  targetPath = "/discover",
  onAnimationComplete,
}) {
  const navigate = useNavigate();
  const { user, isGuest, displayName } = useAuth();
  const [posters, setPosters] = useState({});
  const [activeIdx, setActiveIdx] = useState(0);
  const [authOpen, setAuthOpen] = useState(false);
  const [welcomeName, setWelcomeName] = useState("");
  const [launching, setLaunching] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const [view, setView] = useState(() => ({
    w: typeof window !== "undefined" ? window.innerWidth : 1024,
    h: typeof window !== "undefined" ? window.innerHeight : 576,
  }));
  const [chrome, setChrome] = useState(null);

  const fetchedRef = useRef(false);
  const navTimerRef = useRef(null);
  const audioRef = useRef(null);
  const soundRef = useRef(null);
  const finishRef = useRef(null);
  const launchedRef = useRef(false);
  const rootRef = useRef(null);
  const launchRef = useRef(null);
  const headerRef = useRef(null);
  const footerRef = useRef(null);

  const reduced = useMemo(
    () =>
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches),
    [],
  );

  finishRef.current = () => {
    try {
      sessionStorage.setItem("cinedna_entered", "true");
    } catch {}
    onAnimationComplete?.();
    navigate(targetPath || "/discover", { replace: true });
  };

  const cleanupLaunch = useCallback(() => {
    clearTimeout(navTimerRef.current);
    soundRef.current?.stop?.();
    soundRef.current = null;
    const a = audioRef.current;
    audioRef.current = null;
    try {
      const p = a?.ctx?.close?.();
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch {}
  }, []);

  const primeAudio = useCallback(() => {
    if (reduced || typeof window === "undefined") return null;
    const existing = audioRef.current;
    if (existing) {
      const st = existing.ctx.state;
      if (st === "suspended" || st === "interrupted") {
        try {
          const p = existing.ctx.resume?.();
          if (p && typeof p.catch === "function") p.catch(() => {});
        } catch {}
      }
      return existing;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      const ctx = new AudioCtx({ latencyHint: "interactive" });
      const noise = createNoiseBuffer(ctx);
      audioRef.current = { ctx, noise };
      try {
        const p = ctx.resume?.();
        if (p && typeof p.catch === "function") p.catch(() => {});
      } catch {}
      return audioRef.current;
    } catch {
      return null;
    }
  }, [reduced]);

  useEffect(() => {
    let raf = 0;
    let tmr = 0;
    let lastW = window.innerWidth;

    const apply = () => {
      raf = 0;
      const w = window.innerWidth;
      const h = window.innerHeight;
      lastW = w;
      setView((p) => (p.w === w && p.h === h ? p : { w, h }));
    };

    const schedule = () => {
      const ae = document.activeElement;
      const typing = ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName || "");
      if (typing && window.innerWidth === lastW) return;
      const root = rootRef.current;
      if (root) {
        root.dataset.resizing = "1";
        clearTimeout(tmr);
        tmr = setTimeout(() => {
          if (rootRef.current) delete rootRef.current.dataset.resizing;
        }, 220);
      }
      if (!raf) raf = requestAnimationFrame(apply);
    };

    apply();
    window.addEventListener("resize", schedule);
    window.addEventListener("orientationchange", schedule);
    window.visualViewport?.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(tmr);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("orientationchange", schedule);
      window.visualViewport?.removeEventListener("resize", schedule);
    };
  }, []);

  useLayoutEffect(() => {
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

  useEffect(() => {
    if (launching || authOpen || reduced) return;
    const timer = setInterval(() => {
      if (document.hidden) return;
      setActiveIdx((prev) => (prev + 1) % RING_MOVIES.length);
    }, ROTATE_MS);
    return () => clearInterval(timer);
  }, [launching, authOpen, reduced]);

  useEffect(() => () => cleanupLaunch(), [cleanupLaunch]);

  useEffect(() => {
    if (reduced) return;
    const prime = () => {
      primeAudio();
    };
    const opts = { capture: true, passive: true };
    const events = ["pointerup", "touchend", "click", "keydown"];
    events.forEach((ev) => window.addEventListener(ev, prime, opts));
    return () =>
      events.forEach((ev) => window.removeEventListener(ev, prime, opts));
  }, [reduced, primeAudio]);

  useEffect(() => {
    if (!launching) return;
    const overlay = launchRef.current;
    let started = false;
    let cancelled = false;
    let raf = 0;
    let watchdog = 0;

    const begin = () => {
      if (started || cancelled) return;
      started = true;
      cancelAnimationFrame(raf);
      clearTimeout(watchdog);
      if (overlay) overlay.dataset.run = "1";
      navTimerRef.current = setTimeout(
        () => finishRef.current?.(),
        reduced ? 1050 : TL.navigate * 1000,
      );
    };

    if (reduced) {
      begin();
      return () => {
        cancelled = true;
      };
    }

    watchdog = setTimeout(begin, 1100);
    const eng = primeAudio();

    if (!eng) {
      begin();
    } else {
      const { ctx, noise } = eng;
      const go = () => {
        if (cancelled || started) return;
        try {
          const base = ctx.currentTime + 0.22;
          soundRef.current = scheduleCineDnaSound(ctx, noise, base);
          const latency = Math.min(
            0.25,
            ctx.outputLatency || ctx.baseLatency || 0,
          );
          const target = base + latency;
          const tick = () => {
            if (cancelled || started) return;
            if (ctx.currentTime >= target - 0.008) begin();
            else raf = requestAnimationFrame(tick);
          };
          raf = requestAnimationFrame(tick);
        } catch {
          begin();
        }
      };

      if (ctx.state === "running") {
        go();
      } else {
        try {
          const p = ctx.resume?.();
          if (p && typeof p.then === "function") {
            p.then(() => (ctx.state === "running" ? go() : begin())).catch(
              begin,
            );
          } else {
            begin();
          }
        } catch {
          begin();
        }
      }
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      clearTimeout(watchdog);
    };
  }, [launching, reduced, primeAudio]);

  const startCineDnaAnimation = useCallback(
    (resolvedName) => {
      if (launching || launchedRef.current) return;
      launchedRef.current = true;
      clearTimeout(navTimerRef.current);
      const label =
        (typeof resolvedName === "string" && resolvedName.trim()) ||
        (typeof resolvedName === "object" &&
          (resolvedName?.displayName ||
            resolvedName?.username ||
            resolvedName?.name)) ||
        displayName ||
        (isGuest ? "Guest" : "Cinephile");

      setAuthOpen(false);
      setWelcomeName(label);
      setLaunching(true);
    },
    [launching, displayName, isGuest],
  );

  const handleGetStarted = () => {
    if (launching) return;
    primeAudio();
    if (user || isGuest) {
      startCineDnaAnimation(displayName || (isGuest ? "Guest" : "Cinephile"));
      return;
    }
    setAuthOpen(true);
  };

  const aspect = view.w / Math.max(1, view.h);
  const wide = aspect >= WIDE_ASPECT;
  const u = wide ? view.h / DESIGN_H : Math.min(view.w / 390, view.h / 780);

  const DW = view.w / u;
  const wideGeo = useMemo(() => (wide ? buildWideSlots(DW) : null), [wide, DW]);

  const hT = chrome?.hT ?? 46 * u;
  const fH = chrome?.fH ?? 190 * u;
  const regionH = Math.max(200, view.h - hT - fH);
  const uc = Math.max(0.45, Math.min(view.w / 390, regionH / 544));
  const rxFactor = Math.min(2.2, Math.max(1, view.w / (390 * uc)));
  const tallCx = view.w / 2;
  const tallCy = hT + 0.48 * regionH;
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
          idx={idx}
          poster={posters[movie.title]}
          slot={slot}
          base={slots[0]}
          variant={variant}
          k={k}
          onSelectIdx={setActiveIdx}
        />
      );
    });

  return (
    <div
      ref={rootRef}
      className="gs relative h-[100dvh] w-full max-w-full select-none overflow-hidden bg-[#04060c] text-white"
      data-mode={wide ? "wide" : "tall"}
      data-auth={authOpen ? "1" : "0"}
      data-launching={launching ? "1" : "0"}
      style={{ "--u": `${u}px` }}
    >
      <style>{PAGE_CSS}</style>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthSuccess={(nameFromAuth) => startCineDnaAnimation(nameFromAuth)}
        onGuestSuccess={(guestName) =>
          startCineDnaAnimation(guestName || "Guest")
        }
      />

      <div
        aria-hidden="true"
        className="gs-ambient pointer-events-none absolute -inset-[5%]"
        style={{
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
        className="gs-grid pointer-events-none absolute inset-0 opacity-[0.12]"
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
        className="gs-breath pointer-events-none absolute inset-0 z-[1]"
        style={{
          animationDuration: "11s",
          background:
            "radial-gradient(ellipse 46% 60% at 50% -10%, rgba(165,205,255,0.17), transparent 72%)",
        }}
      />

      <div
        aria-hidden="true"
        className="gs-sweep pointer-events-none absolute -top-[10%] left-0 z-[1] h-[120%] w-[28%]"
        style={{
          background:
            "linear-gradient(100deg, transparent 0%, rgba(186,214,255,0.05) 44%, rgba(255,255,255,0.09) 50%, rgba(255,190,200,0.05) 56%, transparent 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="gs-grain pointer-events-none absolute inset-0 z-[2]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[2]"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, transparent 58%, rgba(2, 4, 9, 0.78) 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[11] overflow-hidden"
      >
        {DUST.slice(0, wide ? DUST.length : 9).map((d, i) => (
          <span
            key={`dust-${i}`}
            className="gs-dust gs-live"
            style={{
              left: d.left,
              top: d.top,
              width: d.size,
              height: d.size,
              background: d.bg,
              boxShadow: d.glow,
              "--dx": `${d.dx}px`,
              "--dd": `${d.dur}s`,
              "--dl": `${d.delay}s`,
              "--do": d.op,
            }}
          />
        ))}
      </div>

      <header ref={headerRef} className="gs-header">
        <div className="gs-logo">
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

      {wide && wideGeo ? (
        <div
          className="gs-fade-in absolute top-0 left-0 z-10"
          style={{
            width: DW,
            height: DESIGN_H,
            transform: `scale(${u})`,
            transformOrigin: "0 0",
          }}
        >
          {showDecor && (
            <>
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

          {cards(wideGeo.slots, "wide", 1)}

          <div
            aria-hidden="true"
            className="gs-live pointer-events-none absolute z-[18] rounded-full"
            style={{
              left: wideGeo.finger.x - 86,
              top: wideGeo.finger.y,
              width: 150,
              height: 18,
              background:
                "radial-gradient(closest-side, rgba(150,215,255,0.85), transparent)",
              animation: "spotGlow 3s ease-in-out infinite",
            }}
          />
          <Ripples x={wideGeo.finger.x} y={wideGeo.finger.y + 12} k={1} />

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
        <div className="gs-fade-in absolute inset-0 z-10 overflow-hidden">
          <Portrait
            wide={false}
            photoError={photoError}
            onError={() => setPhotoError(true)}
            style={{
              left: tallCx - 115 * uc,
              top: tallCy - 17 * uc - 166 * uc,
              width: 230 * uc,
              height: 332 * uc,
            }}
          />

          {tallSlots && cards(tallSlots, "tall", uc)}

          <Ripples x={tallCx - 90 * uc} y={tallCy - 51 * uc} k={uc * 0.77} />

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

      <footer ref={footerRef} className="gs-footer">
        <div className="gs-copy">
          <span aria-hidden="true" className="gs-bar" />
          <div className="min-w-0">
            <h1 className="gs-h1 font-display">MOVIE RECOMMENDATION SYSTEM</h1>
            <p className="gs-tag">DECODE YOUR CINEMA UNIVERSE</p>
            <p className="gs-desc">
              Neural story-vector matching across <strong>45,000+ films</strong>
              . Fuse up to 4 favorites in{" "}
              <strong className="blend">DNA Blend</strong>.
            </p>
          </div>
        </div>

        <div className="gs-cta">
          <button
            type="button"
            onClick={handleGetStarted}
            className="gs-btn"
            aria-haspopup={user || isGuest ? undefined : "dialog"}
          >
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

      {launching && (
        <div
          ref={launchRef}
          data-run="0"
          role="status"
          aria-live="polite"
          aria-label="Entering CineDNA"
          className="gs-launch fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#010204]"
          style={{ animation: "launchIn .4s ease-out both" }}
        >
          <div
            style={{
              top: "calc(1.5rem + env(safe-area-inset-top, 0px))",
              animation: `topWelcomeReveal 1.05s ${EASE} ${TL.reveal}s both, launchOut .5s ease-in ${TL.fadeOut}s both`,
            }}
            className="fixed left-1/2 z-20 flex max-w-[88vw] items-center gap-2 rounded-full border border-sky-300/40 bg-[#0a1020] px-5 py-1.5 text-sm font-bold tracking-wider text-sky-200 shadow-[0_0_32px_rgba(56,189,248,0.4)] sm:text-base"
          >
            <span>Welcome</span>
            <span className="min-w-0 truncate text-white">
              {welcomeName || "Guest"}
            </span>
          </div>

          <div
            className="absolute inset-0 flex flex-col items-center justify-center"
            style={{
              animation: `launchOut .55s ease-in ${TL.fadeOut}s both, impactShake .55s ease-out ${TL.impact}s both`,
            }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute h-[3px] w-[110vw] opacity-0"
              style={{
                animation: `anamorphicBeam 1.25s ${EASE} ${TL.impact}s both`,
                background:
                  "linear-gradient(90deg, transparent 0%, rgba(255,70,85,0.65) 22%, rgba(255,255,255,0.98) 50%, rgba(56,189,248,0.75) 78%, transparent 100%)",
                boxShadow:
                  "0 0 38px rgba(56,189,248,0.8), 0 0 64px rgba(229,9,20,0.55)",
              }}
            />

            {[TL.reveal, TL.dna].map((t, i) => (
              <div
                key={`bm-${i}`}
                aria-hidden="true"
                className="pointer-events-none absolute h-[2px] w-[90vw] opacity-0"
                style={{
                  animation: `anamorphicBeam 1.6s ${EASE} ${t}s both`,
                  background:
                    "linear-gradient(90deg, transparent 0%, rgba(125,211,252,0.5) 28%, rgba(255,255,255,0.95) 50%, rgba(255,120,130,0.5) 72%, transparent 100%)",
                  boxShadow: "0 0 26px rgba(125,211,252,0.55)",
                }}
              />
            ))}

            <div
              aria-hidden="true"
              className="pointer-events-none absolute h-[70vmin] w-[70vmin] rounded-full opacity-0"
              style={{
                animation: `impactFlash 1s ease-out ${TL.impact}s both`,
                background:
                  "radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(255,70,80,0.6) 30%, rgba(56,189,248,0.24) 60%, transparent 72%)",
              }}
            />

            {SPARKS.map((s, i) => (
              <span
                key={`sp-${i}`}
                aria-hidden="true"
                className="pointer-events-none absolute h-[2px] rounded-full opacity-0"
                style={{
                  width: s.len,
                  background: s.bg,
                  boxShadow: `0 0 8px ${s.bg}`,
                  "--sx": s.sx,
                  "--sy": s.sy,
                  "--sa": `${s.sa}deg`,
                  animation: `sparkOut 1.25s cubic-bezier(0.16,0.8,0.3,1) ${TL.impact}s both`,
                }}
              />
            ))}

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 opacity-0"
              style={{
                left: "calc(50% - 30vw)",
                width: "60vw",
                background:
                  "linear-gradient(90deg, transparent 0%, rgba(255,110,90,0.16) 30%, rgba(255,215,180,0.22) 50%, rgba(70,170,255,0.16) 70%, transparent 100%)",
                animation: `gsLeak 2s ease-in-out ${TL.reveal - 0.15}s both`,
              }}
            />

            <div
              aria-hidden="true"
              style={{
                animation: `dnaBackdropShine 3.0s ${EASE} ${TL.reveal - 0.1}s both`,
                background: `
                  radial-gradient(ellipse 46% 38% at 39% 49%, rgba(229,9,20,0.34), transparent 64%),
                  radial-gradient(ellipse 46% 38% at 62% 51%, rgba(56,189,248,0.28), transparent 64%),
                  radial-gradient(ellipse 52% 42% at 50% 50%, rgba(129,140,248,0.16), transparent 68%)
                `,
                WebkitMaskImage:
                  "radial-gradient(ellipse 48% 42% at 50% 50%, black 22%, transparent 72%)",
                maskImage:
                  "radial-gradient(ellipse 48% 42% at 50% 50%, black 22%, transparent 72%)",
              }}
              className="pointer-events-none absolute h-[min(420px,62vh)] w-[min(560px,92vw)] rounded-full opacity-0"
            />

            <div
              aria-hidden="true"
              style={{
                animation: `dnaBackdropShine 3.4s ${EASE} ${TL.reveal}s both`,
                background:
                  "conic-gradient(from 180deg at 50% 50%, rgba(229,9,20,0.14), rgba(56,189,248,0.16), rgba(168,85,247,0.12), rgba(229,9,20,0.14))",
                WebkitMaskImage:
                  "radial-gradient(ellipse 52% 44% at 50% 50%, black 16%, transparent 66%)",
                maskImage:
                  "radial-gradient(ellipse 52% 44% at 50% 50%, black 16%, transparent 66%)",
              }}
              className="pointer-events-none absolute h-[min(370px,58vmin)] w-[min(460px,84vw)] rounded-full opacity-0"
            />

            <div
              aria-hidden="true"
              style={{
                animation: `cinemaGraceAura 2.0s ${EASE} ${TL.impact - 0.3}s forwards`,
                background:
                  "radial-gradient(circle, rgba(229,9,20,0.34) 0%, rgba(56,189,248,0.16) 44%, transparent 68%)",
              }}
              className="pointer-events-none absolute h-[min(340px,54vmin)] w-[min(380px,74vw)] rounded-full opacity-0"
            />

            {BAR_CUT_TIMES.map((t, i) => (
              <span
                key={`br-${i}`}
                aria-hidden="true"
                className="pointer-events-none absolute h-[min(150px,28vw)] w-[min(150px,28vw)] rounded-full border opacity-0"
                style={{
                  borderColor: BREAK_RING_COLORS[i],
                  animation: `breakRing .82s cubic-bezier(0.2,0.8,0.2,1) ${t}s forwards`,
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
                    "radial-gradient(circle, rgba(255,235,238,0.95) 0%, rgba(255,70,85,0.55) 38%, transparent 70%)",
                  animation: `rejoinPulse .58s ease-out ${t}s forwards`,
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
                  animation: `surgeRing 1.1s cubic-bezier(0.2,0.7,0.2,1) ${t}s forwards`,
                }}
              />
            ))}

            {SLASHES.map((sl, i) => (
              <div
                key={`slash-${i}`}
                aria-hidden="true"
                style={{
                  ...(sl.top ? { top: sl.top } : null),
                  "--rz": sl.rz,
                  height: sl.h,
                  boxShadow: sl.glow,
                  animation: `slowRazorSlash ${SLASH_DUR}s ${EASE} ${Math.max(0, T_BREAK[i] - SLASH_LEAD)}s forwards`,
                }}
                className={`pointer-events-none absolute w-[140vw] bg-gradient-to-r from-transparent ${sl.via} to-transparent opacity-0`}
              />
            ))}

            <div className="pointer-events-none absolute flex items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute rounded-full opacity-0"
                style={{
                  width: "min(330px, 62vw)",
                  height: "min(330px, 62vw)",
                  background:
                    "radial-gradient(circle, rgba(255,51,65,0.55) 0%, rgba(229,9,20,0.25) 40%, transparent 70%)",
                  animation: `cGlowPulse ${C_DUR}s ${EASE} ${T_BREAK[0]}s forwards`,
                }}
              />
              <svg
                viewBox="0 0 180 180"
                fill="none"
                className="relative overflow-visible"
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
                      animation: `cSlowBreakCut ${C_DUR}s ${EASE} ${slice.delay}s forwards`,
                    }}
                  />
                ))}
              </svg>
            </div>

            <div className="relative z-10 flex flex-col items-center justify-center px-6 text-center">
              <div className="flex flex-wrap items-baseline justify-center gap-x-3 font-display text-[clamp(2.75rem,12vw,6rem)] font-black">
                <span className="inline-flex items-baseline">
                  <span
                    style={{
                      animation: `cineSlowJoin 1.75s ${EASE} ${TL.reveal}s both`,
                      textShadow: "0 0 34px rgba(229,9,20,0.85)",
                    }}
                    className="text-[#e50914]"
                  >
                    Cine
                  </span>
                  <span
                    style={{
                      animation: `dnaSlowJoin 2.15s ${EASE} ${TL.dna}s both`,
                    }}
                    className="bg-gradient-to-b from-sky-100 via-sky-400 to-blue-600 bg-clip-text text-transparent drop-shadow-[0_0_28px_rgba(56,189,248,0.8)]"
                  >
                    DNA
                  </span>
                </span>

                <span
                  style={{
                    animation: `cineDnaAiReveal 1.25s ${EASE} ${TL.ai}s both`,
                  }}
                  className="relative rounded-2xl border border-sky-200/45 bg-gradient-to-br from-[#16233d] via-[#12264a] to-[#1b1f4d] px-3.5 py-0.5 text-[clamp(1.75rem,7vw,3.75rem)] tracking-wider text-white"
                >
                  <span
                    aria-hidden="true"
                    className="gs-live pointer-events-none absolute inset-0 rounded-2xl"
                    style={{
                      boxShadow:
                        "0 0 56px rgba(56,189,248,0.8), 0 0 24px rgba(129,140,248,0.35), inset 0 1px 0 rgba(255,255,255,0.45)",
                      animation: `aiGlow 2.6s ease-in-out ${TL.ai + 1.3}s infinite`,
                    }}
                  />
                  <span className="relative bg-gradient-to-r from-white via-sky-100 to-indigo-200 bg-clip-text text-transparent">
                    AI
                  </span>
                </span>
              </div>

              <p
                style={{ animation: `subFade 1.45s ease-out ${TL.sub}s both` }}
                className="mt-4 text-xs font-bold uppercase tracking-[0.3em] text-white/85 sm:text-sm"
              >
                Decoding Your Cinema Universe
              </p>

              <div
                aria-hidden="true"
                className="mt-6 h-px w-[min(300px,62vw)] opacity-0"
                style={{
                  background:
                    "linear-gradient(90deg, transparent, rgba(229,9,20,0.9), rgba(255,255,255,0.95), rgba(56,189,248,0.9), transparent)",
                  boxShadow: "0 0 14px rgba(56,189,248,0.6)",
                  animation: `lineGrow 1.4s ${EASE} ${TL.sub + 0.15}s both`,
                }}
              />
            </div>

            <div
              aria-hidden="true"
              className="pointer-events-none absolute z-20 h-[min(240px,34vh)] w-[min(90px,16vw)] opacity-0"
              style={{
                background:
                  "linear-gradient(90deg, transparent, rgba(255,255,255,0.32) 50%, transparent)",
                animation: `logoGlint 1.4s ${EASE} ${TL.dna + 0.25}s both`,
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
