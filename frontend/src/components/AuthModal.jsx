import { useState, useEffect, useRef } from "react";
import {
  X,
  Mail,
  Lock,
  User,
  Phone,
  Sparkles,
  ArrowRight,
  Loader2,
  Eye,
  EyeOff,
  UserCheck,
  Film,
  ShieldCheck,
  Clapperboard,
  Ticket,
  Check,
  RotateCcw,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

/* ────────────────────────────────────────────────────────────
1. ERROR MESSAGES (logic unchanged)
   ──────────────────────────────────────────────────────────── */

function getFriendlyAuthModalError(err, context = "general") {
  const code = err?.code || "";
  const msg = err?.message || "";

  if (context === "phone") {
    if (
      code.includes("quota-exceeded") ||
      code.includes("too-many-requests") ||
      code.includes("operation-not-allowed") ||
      code.includes("billing-not-enabled") ||
      msg.includes("quota-exceeded") ||
      msg.includes("too-many-requests") ||
      msg.includes("operation-not-allowed") ||
      msg.includes("BILLING_NOT_ENABLED")
    ) {
      return "Today's mobile OTP quota is completed for signing up or signing in by mobile. Please choose Email, Google, or GitHub.";
    }
    if (code.includes("invalid-phone-number")) {
      return "Enter a valid mobile number with country code (e.g. +919876543210).";
    }
    return "Could not send OTP right now. Please try Email, Google, or GitHub.";
  }

  if (context === "social") {
    if (code.includes("account-exists-with-different-credential")) {
      return "An account already exists with this email under a different sign-in method. Please sign in using Email or your original provider.";
    }
    if (code.includes("popup-closed-by-user")) {
      return "Sign-in window was closed before completing. Please try again.";
    }
    if (code.includes("popup-blocked")) {
      return "Pop-up was blocked by your browser. Please allow pop-ups and try again.";
    }
    if (code.includes("operation-not-allowed")) {
      return "This sign-in provider is not enabled yet. Please use Email or Google.";
    }
  }

  if (code.includes("email-already-in-use")) {
    return "This email is already registered. Switch to Sign In to continue.";
  }
  if (
    code.includes("invalid-credential") ||
    code.includes("wrong-password") ||
    code.includes("user-not-found")
  ) {
    return "Invalid email or password. Please check your credentials and try again.";
  }
  if (code.includes("weak-password")) {
    return "Password must be at least 6 characters long.";
  }
  if (code.includes("too-many-requests")) {
    return "Too many attempts. Please wait a few minutes and try again.";
  }

  const cleaned = msg
    .replace("Firebase: ", "")
    .replace(/\(auth\/.*\)\.?/, "")
    .trim();
  return cleaned && cleaned.toLowerCase() !== "error"
    ? cleaned
    : "Authentication failed. Please try again.";
}

/* ────────────────────────────────────────────────────────────
2. CONTENT + STYLE CONSTANTS
   ──────────────────────────────────────────────────────────── */

const MODE_META = {
  signup: {
    badge: "MEMBERSHIP PASS",
    title: "Create your free pass",
    tag: "45K+ films, 4-film DNA Blend and your own vault.",
    headlineA: "Build your own",
    headlineB: "cinema universe.",
    story:
      "Your taste isn't random, it's a DNA code. Pick a name, fuse up to 4 films in DNA Blend, and unlock recommendations that hit different.",
    cta: "Create my pass",
    perks: ["Custom profile", "Saved watchlist", "4-film DNA Blend"],
    switchText: "Already a member?",
    switchLabel: "Sign in",
    switchTo: "signin",
  },
  signin: {
    badge: "SCREENING ROOM",
    title: "Welcome back",
    tag: "Your blends, history and AI picks are waiting.",
    headlineA: "Lights down.",
    headlineB: "Your reel is ready.",
    story:
      "Step back into your screening room. Your saved DNA blends, watch timeline and tailored picks are right where you left them.",
    cta: "Enter screening room",
    perks: ["Instant sync", "Watch history", "Vibe AI picks"],
    switchText: "New to CineDNA?",
    switchLabel: "Create a free pass",
    switchTo: "signup",
  },
  guest: {
    badge: "VIP DAY PASS",
    title: "Skip the sign-up",
    tag: "No password. Upgrade to a full pass anytime.",
    headlineA: "Walk in like a VIP.",
    headlineB: "No pass needed.",
    story:
      "Try CineDNA AI and the 4-film DNA Blend right now. Explore everything first and claim your permanent pass whenever you're ready.",
    cta: "Continue as guest",
    perks: ["Instant access", "Full AI engine", "No password"],
    switchText: "Want to keep your picks?",
    switchLabel: "Create a free pass",
    switchTo: "signup",
  },
};

const TABS = [
  { id: "signup", label: "Sign up", icon: Sparkles },
  { id: "signin", label: "Sign in", icon: Clapperboard },
  { id: "guest", label: "Guest", icon: Ticket },
];

const COUNTRY_CODES = [
  { code: "+91", label: "IN +91" },
  { code: "+1", label: "US +1" },
  { code: "+44", label: "UK +44" },
];

const POSTER_COLORS = [
  ["#ff4d5a", "#7a0f2e"],
  ["#ffb347", "#c2410c"],
  ["#38bdf8", "#1e3a8a"],
  ["#a78bfa", "#4c1d95"],
  ["#34d399", "#064e3b"],
  ["#f472b6", "#831843"],
  ["#fde047", "#a16207"],
  ["#60a5fa", "#312e81"],
  ["#fb7185", "#1f2937"],
  ["#2dd4bf", "#0f172a"],
];

const POSTER_OVERLAYS = [
  "radial-gradient(circle at 50% 62%, rgba(255,255,255,0.55) 0 22%, transparent 23%)",
  "repeating-linear-gradient(0deg, rgba(255,255,255,0.16) 0 6px, transparent 6px 15px)",
  "linear-gradient(135deg, transparent 50%, rgba(0,0,0,0.38) 50%)",
  "repeating-radial-gradient(circle at 50% 70%, rgba(255,255,255,0.22) 0 4px, transparent 4px 13px)",
];

const MODE_TINT = {
  signup:
    "linear-gradient(160deg, rgba(229,9,20,0.55) 0%, rgba(10,12,22,0.92) 72%)",
  signin:
    "linear-gradient(160deg, rgba(37,99,235,0.52) 0%, rgba(10,12,22,0.92) 72%)",
  guest:
    "linear-gradient(160deg, rgba(168,85,247,0.48) 0%, rgba(10,12,22,0.92) 72%)",
};

const MODAL_CSS = `
@keyframes cdPop {
  0% { opacity: 0; transform: translateY(14px) scale(0.98); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes cdSwap {
  0% { opacity: 0; transform: translateY(8px); }
  100% { opacity: 1; transform: translateY(0); }
}
@keyframes cdDrift {
  0% { transform: translateY(0); }
  100% { transform: translateY(-50%); }
}
.cd-drift-up { animation: cdDrift 75s linear infinite; }
.cd-drift-down { animation: cdDrift 90s linear infinite reverse; }
.cd-card-shell {
  transform: perspective(1600px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg));
  transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
}
.cd-auth input:-webkit-autofill {
  -webkit-text-fill-color: #fff;
  -webkit-box-shadow: 0 0 0 40px #141826 inset;
}
@media (prefers-reduced-motion: reduce) {
  .cd-auth, .cd-auth * { animation: none !important; transition: none !important; transform: none !important; }
}
`;

const inputCls =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] py-2.5 pr-4 pl-10 text-sm text-white placeholder-white/30 outline-none transition focus:border-sky-400/60 focus:bg-white/[0.065] focus:ring-2 focus:ring-sky-400/10";

/* ────────────────────────────────────────────────────────────
3. SMALL ICONS
   ──────────────────────────────────────────────────────────── */

function GoogleIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"
      />
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.7-.2-2.5H12v4.8h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"
      />
      <path
        fill="#FBBC05"
        d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.2-1.7.4-2.5L1.6 7C.6 8.9 0 11.1 0 13.3s.6 4.4 1.6 6.3l3.7-2.8z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 21.4 7.4 24 12 24z"
      />
    </svg>
  );
}

function GithubIcon() {
  return (
    <svg className="h-4 w-4 fill-white" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2.02c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.58.24 2.75.12 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
    </svg>
  );
}

/* ────────────────────────────────────────────────────────────
4. POSTER WALL
   ──────────────────────────────────────────────────────────── */

function PosterCard({ index }) {
  const [c1, c2] = POSTER_COLORS[index % POSTER_COLORS.length];
  return (
    <div
      className="relative aspect-[2/3] w-full shrink-0 overflow-hidden rounded-xl ring-1 ring-white/10"
      style={{ background: `linear-gradient(155deg, ${c1}, ${c2})` }}
    >
      <span
        className="absolute inset-0"
        style={{ background: POSTER_OVERLAYS[index % POSTER_OVERLAYS.length] }}
      />
      <span className="absolute top-2.5 right-2.5 rounded-full bg-black/35 px-1.5 py-0.5 font-mono text-[8px] font-bold tracking-wider text-white/70">
        4K
      </span>
      <span className="absolute inset-x-3 bottom-3 space-y-1.5">
        <span className="block h-1.5 w-3/4 rounded-full bg-white/70" />
        <span className="block h-1 w-1/2 rounded-full bg-white/35" />
      </span>
    </div>
  );
}

function PosterColumn({ offset, direction }) {
  const cards = Array.from({ length: 7 }, (_, i) => offset + i * 3);
  const half = (
    <div className="flex flex-col gap-3 pb-3">
      {cards.map((n) => (
        <PosterCard key={n} index={n} />
      ))}
    </div>
  );
  return (
    <div className={direction === "up" ? "cd-drift-up" : "cd-drift-down"}>
      {half}
      {half}
    </div>
  );
}

function PosterWall({ mode }) {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
      <div className="absolute -inset-[30%] grid -rotate-[14deg] grid-cols-3 gap-3 opacity-70">
        <PosterColumn offset={0} direction="up" />
        <PosterColumn offset={4} direction="down" />
        <PosterColumn offset={7} direction="up" />
      </div>

      {Object.keys(MODE_TINT).map((key) => (
        <div
          key={key}
          style={{ background: MODE_TINT[key] }}
          className={`absolute inset-0 transition-opacity duration-700 ${
            mode === key ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}

      <div className="absolute inset-x-0 bottom-0 h-[72%] bg-gradient-to-t from-[#06070d] via-[#06070d]/85 to-transparent" />
      <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#06070d]/75 to-transparent" />
    </div>
  );
}

function PosterPanel({ mode, meta, onSwitch, className }) {
  return (
    <aside
      className={`hidden overflow-hidden bg-[#06070d] md:block md:absolute md:inset-y-0 md:left-0 md:w-1/2 md:transition-transform md:duration-[750ms] md:ease-[cubic-bezier(0.77,0,0.175,1)] ${className}`}
    >
      <PosterWall mode={mode} />

      <div className="relative z-10 flex h-full flex-col justify-between p-9 lg:p-11">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#e50914] to-[#2563eb]">
              <Film className="h-[18px] w-[18px]" />
            </span>
            <span className="font-display text-lg font-black tracking-tight">
              CineDNA <span className="text-white/50">AI</span>
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/20 px-3 py-1 text-[10px] font-bold tracking-widest text-white/75 uppercase backdrop-blur-md h-10">
            {meta.badge}
          </span>
        </div>

        <div key={mode} style={{ animation: "cdSwap 0.55s 0.25s ease both" }}>
          <h2 className="font-display text-4xl leading-[1.05] font-black tracking-tight lg:text-[44px]">
            {meta.headlineA}
            <br />
            <span className="text-white/55">{meta.headlineB}</span>
          </h2>
          <p className="mt-3.5 max-w-[380px] text-sm leading-relaxed text-white/65">
            {meta.story}
          </p>

          <ul className="mt-5 space-y-2">
            {meta.perks.map((perk) => (
              <li
                key={perk}
                className="flex items-center gap-2.5 text-sm font-medium text-white/85"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/12">
                  <Check className="h-3 w-3" />
                </span>
                {perk}
              </li>
            ))}
          </ul>

          <div className="mt-7 pt-4">
            <p className="text-sm text-white/55">
              {meta.switchText}{" "}
              <button
                type="button"
                onClick={() => onSwitch(meta.switchTo)}
                className="inline-flex items-center gap-1 font-bold text-white underline decoration-white/30 underline-offset-4 transition hover:decoration-white"
              >
                <span>{meta.switchLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}

/* ────────────────────────────────────────────────────────────
5. FORM PIECES
   ──────────────────────────────────────────────────────────── */

function ModeTabs({ mode, onChange }) {
  const activeIndex = Math.max(
    0,
    TABS.findIndex((t) => t.id === mode),
  );
  return (
    <div
      role="tablist"
      aria-label="Account options"
      className="relative grid flex-1 grid-cols-3 rounded-xl bg-white/[0.045] p-1 backdrop-blur-md"
    >
      <span
        aria-hidden="true"
        style={{
          transform: `translateX(${activeIndex * 100}%)`,
          width: "calc((100% - 0.5rem) / 3)",
        }}
        className="absolute top-1 bottom-1 left-1 rounded-lg bg-gradient-to-r from-[#e50914] via-[#b8356b] to-[#2563eb] transition-transform duration-[750ms] ease-[cubic-bezier(0.77,0,0.175,1)]"
      />
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive = mode === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`relative z-10 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-sky-400/50 focus-visible:outline-none ${
              isActive ? "text-white" : "text-white/55 hover:text-white"
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function MethodToggle({ mode, authMethod, onChange }) {
  const isPhone = authMethod === "phone";
  return (
    <div className="mb-3.5 flex items-center justify-between">
      <span className="text-xs font-semibold text-white/50">
        {mode === "signup" ? "Register with" : "Continue with"}
      </span>
      <div className="relative inline-grid grid-cols-2 rounded-full bg-white/[0.045] p-0.5 text-xs backdrop-blur-md">
        <span
          aria-hidden="true"
          style={{
            transform: `translateX(${isPhone ? "100%" : "0%"})`,
            width: "calc(50% - 2px)",
          }}
          className="absolute top-0.5 bottom-0.5 left-0.5 rounded-full bg-sky-500/25 transition-transform duration-300 ease-out"
        />
        <button
          type="button"
          onClick={() => onChange("email")}
          className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1 font-bold transition-colors ${
            !isPhone ? "text-sky-200" : "text-white/50 hover:text-white"
          }`}
        >
          <Mail className="h-3 w-3" />
          Email
        </button>
        <button
          type="button"
          onClick={() => onChange("phone")}
          className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1 font-bold transition-colors ${
            isPhone ? "text-sky-200" : "text-white/50 hover:text-white"
          }`}
        >
          <Phone className="h-3 w-3" />
          Mobile OTP
        </button>
      </div>
    </div>
  );
}

function Field({ id, label, labelRight, icon: Icon, trailing, ...inputProps }) {
  return (
    <div className="group">
      <div className="mb-1 flex items-center justify-between">
        <label htmlFor={id} className="block text-xs font-medium text-white/55">
          {label}
        </label>
        {labelRight}
      </div>
      <div className="relative">
        <Icon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/35 transition group-focus-within:text-sky-300" />
        <input
          id={id}
          className={`${inputCls} ${trailing ? "pr-10" : ""}`}
          {...inputProps}
        />
        {trailing}
      </div>
    </div>
  );
}

function SubmitButton({ loading, tone = "brand", children, ...rest }) {
  const tones = {
    brand:
      "bg-gradient-to-r from-[#e50914] via-[#c2275a] to-[#2563eb] focus-visible:ring-sky-400/30",
    green:
      "bg-gradient-to-r from-emerald-500 to-teal-600 focus-visible:ring-emerald-400/30",
  };
  return (
    <button
      disabled={loading}
      className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white transition hover:brightness-105 focus-visible:ring-4 focus-visible:outline-none active:scale-[0.99] disabled:opacity-60 ${tones[tone]}`}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : children}
    </button>
  );
}

function EmailForm({
  mode,
  cta,
  loading,
  onSubmit,
  name,
  setName,
  email,
  setEmail,
  password,
  setPassword,
  showPass,
  setShowPass,
}) {
  const strength = !password
    ? 0
    : password.length >= 10 && /[0-9!@#$%^&*]/.test(password)
      ? 3
      : password.length >= 7
        ? 2
        : 1;

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      {mode === "signup" && (
        <Field
          id="cd-name"
          label="Name"
          icon={User}
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name or cinephile handle"
        />
      )}
      <Field
        id="cd-email"
        label="Email"
        icon={Mail}
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="name@gmail.com"
      />
      <div>
        <Field
          id="cd-password"
          label="Password"
          labelRight={
            mode === "signup" &&
            password && (
              <span
                className={`text-[10px] font-bold ${
                  strength === 3
                    ? "text-emerald-400"
                    : strength === 2
                      ? "text-amber-300"
                      : "text-rose-400"
                }`}
              >
                {strength === 3 ? "Strong" : strength === 2 ? "Good" : "Weak"}
              </span>
            )
          }
          icon={Lock}
          type={showPass ? "text" : "password"}
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 6 characters"
          trailing={
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              aria-label={showPass ? "Hide password" : "Show password"}
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-white/40 transition hover:text-white"
            >
              {showPass ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          }
        />
        {mode === "signup" && password && (
          <div className="mt-1.5 grid grid-cols-3 gap-1.5">
            {[1, 2, 3].map((lvl) => (
              <span
                key={lvl}
                className={`h-1 rounded-full transition-all duration-300 ${
                  strength >= lvl
                    ? strength === 3
                      ? "bg-emerald-400"
                      : strength === 2
                        ? "bg-amber-400"
                        : "bg-rose-500"
                    : "bg-white/10"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      <div className="pt-0.5">
        <SubmitButton type="submit" loading={loading}>
          <Film className="h-4 w-4" />
          <span>{cta}</span>
          <ArrowRight className="h-4 w-4" />
        </SubmitButton>
      </div>
    </form>
  );
}

function PhoneForm({
  mode,
  loading,
  onSubmit,
  name,
  setName,
  phone,
  setPhone,
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      {mode === "signup" && (
        <Field
          id="cd-phone-name"
          label="Name"
          icon={User}
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name or cinephile handle"
        />
      )}
      <Field
        id="cd-phone"
        label="Mobile number"
        labelRight={
          <div className="flex items-center gap-1">
            {COUNTRY_CODES.map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => setPhone(c.code)}
                className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold transition ${
                  phone.startsWith(c.code)
                    ? "bg-sky-500/25 text-sky-200"
                    : "bg-white/[0.05] text-white/50 hover:text-white"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        }
        icon={Phone}
        type="tel"
        required
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        placeholder="+91 9876543210"
      />
      <div className="pt-0.5">
        <SubmitButton type="submit" loading={loading}>
          <span>Send verification OTP</span>
          <ArrowRight className="h-4 w-4" />
        </SubmitButton>
      </div>
    </form>
  );
}

function OtpForm({ phone, otp, setOtp, loading, onSubmit, onResetPhone }) {
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="flex items-center justify-between text-xs text-white/60">
        <span>Code sent to {phone}</span>
        <button
          type="button"
          onClick={onResetPhone}
          className="inline-flex items-center gap-1 font-semibold text-sky-300 hover:underline"
        >
          <RotateCcw className="h-3 w-3" />
          Edit number
        </button>
      </div>
      <input
        type="text"
        required
        maxLength={6}
        inputMode="numeric"
        autoComplete="one-time-code"
        value={otp}
        onChange={(e) => setOtp(e.target.value)}
        placeholder="••••••"
        aria-label="OTP code"
        className="w-full rounded-xl border border-sky-400/50 bg-white/[0.05] py-3 text-center text-xl font-black tracking-[0.5em] text-white placeholder-white/30 outline-none transition focus:ring-2 focus:ring-sky-400/15"
      />
      <SubmitButton type="submit" tone="green" loading={loading}>
        <ShieldCheck className="h-4 w-4" />
        <span>Verify OTP &amp; launch</span>
      </SubmitButton>
    </form>
  );
}

function SocialRow({ loading, onLogin }) {
  const btn =
    "flex items-center justify-center gap-2 rounded-xl bg-white/[0.045] py-2.5 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-sky-400/30 focus-visible:outline-none active:scale-[0.99] disabled:opacity-60";
  return (
    <>
      <div className="my-4 flex items-center gap-3">
        <span className="h-px flex-1 bg-white/10" />
        <span className="text-xs text-white/40">or continue with</span>
        <span className="h-px flex-1 bg-white/10" />
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={loading}
          onClick={() => onLogin("google")}
          className={btn}
        >
          <GoogleIcon />
          <span>Google</span>
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={() => onLogin("github")}
          className={btn}
        >
          <GithubIcon />
          <span>GitHub</span>
        </button>
      </div>
    </>
  );
}

function GuestPanel({ cta, onGuest, onSwitch }) {
  return (
    <div className="space-y-4 py-2">
      <div className="relative overflow-hidden rounded-2xl bg-white/[0.04] p-4.5 backdrop-blur-md">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#e50914]/85 to-[#2563eb]/85">
              <Ticket className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold">Admit one, front row</p>
              <p className="mt-0.5 text-xs leading-relaxed text-white/55">
                Full AI engine. Picks stay on this device only.
              </p>
            </div>
          </div>
          <span className="hidden rounded-md bg-black/35 px-2 py-1 font-mono text-[10px] tracking-widest text-sky-300 sm:inline-block">
            VIP-PASS
          </span>
        </div>
      </div>

      <SubmitButton type="button" onClick={onGuest}>
        <UserCheck className="h-4 w-4" />
        <span>{cta}</span>
        <ArrowRight className="h-4 w-4" />
      </SubmitButton>

      <p className="pt-0.5 text-center text-xs text-white/50">
        Want cloud watchlists and custom avatars?{" "}
        <button
          type="button"
          onClick={() => onSwitch("signup")}
          className="font-bold text-sky-300 underline-offset-2 hover:underline"
        >
          Create your free pass
        </button>
      </p>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────
6. MAIN MODAL (state + handlers unchanged)
   ──────────────────────────────────────────────────────────── */

export default function AuthModal({
  open,
  onClose,
  onAuthSuccess,
  onGuestSuccess,
}) {
  const {
    signupWithEmail,
    loginWithEmail,
    loginWithProvider,
    sendPhoneOtp,
    verifyPhoneOtp,
    enterAsGuest,
  } = useAuth();

  const cardRef = useRef(null);

  const [mode, setMode] = useState("signup"); // "signup" | "signin" | "guest"
  const [authMethod, setAuthMethod] = useState("email"); // "email" | "phone"

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);

  const [phone, setPhone] = useState("+91");
  const [otp, setOtp] = useState("");
  const [confirmationObj, setConfirmationObj] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(""), 5000);
    return () => clearTimeout(timer);
  }, [error]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const meta = MODE_META[mode] || MODE_META.signup;
  const isSignup = mode === "signup";
  const isGuest = mode === "guest";

  /* Very gentle card bend on desktop pointer move */
  const handleCardMove = (e) => {
    const el = cardRef.current;
    if (!el || e.pointerType === "touch") return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const rotateY = ((nx - 0.5) * 1.4).toFixed(2);
    const rotateX = ((0.5 - ny) * 1.1).toFixed(2);
    el.style.setProperty("--rx", `${rotateX}deg`);
    el.style.setProperty("--ry", `${rotateY}deg`);
  };

  const resetCardTilt = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
    setConfirmationObj(null);
    setOtp("");
  };

  const changeMethod = (method) => {
    setAuthMethod(method);
    setError("");
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (mode === "signup") {
        if (!name.trim()) throw new Error("Please enter your name.");
        const u = await signupWithEmail(name, email.trim(), password);
        onAuthSuccess?.(u.displayName || name.trim());
      } else {
        const u = await loginWithEmail(email.trim(), password);
        onAuthSuccess?.(u.displayName || email.split("@")[0]);
      }
    } catch (err) {
      setError(getFriendlyAuthModalError(err, "email"));
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError("");
    if (phone.trim().length < 10) {
      setError(
        "Enter a valid mobile number with country code (e.g. +919876543210).",
      );
      return;
    }
    setLoading(true);
    try {
      const res = await sendPhoneOtp(phone.trim(), "cinedna-recaptcha");
      setConfirmationObj(res);
    } catch (err) {
      setError(getFriendlyAuthModalError(err, "phone"));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const u = await verifyPhoneOtp(confirmationObj, otp.trim(), name);
      onAuthSuccess?.(
        u.displayName || name.trim() || u.phoneNumber || "Member",
      );
    } catch {
      setError("Invalid OTP code. Please check and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = async (provider) => {
    setError("");
    setLoading(true);
    try {
      const u = await loginWithProvider(provider);
      onAuthSuccess?.(u.displayName || u.email?.split("@")[0] || "Member");
    } catch (err) {
      setError(getFriendlyAuthModalError(err, "social"));
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = () => {
    enterAsGuest();
    if (typeof onGuestSuccess === "function") {
      onGuestSuccess("Guest");
    } else {
      onAuthSuccess?.("Guest");
    }
  };

  const posterPos = isSignup ? "md:translate-x-0" : "md:translate-x-full";
  const formPos = isSignup ? "md:translate-x-full" : "md:translate-x-0";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="CineDNA Authentication"
      onClick={onClose}
      className="cd-auth fixed inset-0 z-[70] flex items-center justify-center overflow-hidden bg-[#03040a]/85 p-3 backdrop-blur-xl sm:p-5"
    >
      <style>{MODAL_CSS}</style>
      <div id="cinedna-recaptcha" />

      <div
        ref={cardRef}
        onPointerMove={handleCardMove}
        onPointerLeave={resetCardTilt}
        onClick={(e) => e.stopPropagation()}
        style={{ animation: "cdPop 0.45s cubic-bezier(0.22,1,0.36,1) both" }}
        className="cd-card-shell relative w-full max-w-[490px] overflow-hidden rounded-[28px] bg-[#0d1019]/75 text-white shadow-[0_40px_110px_-20px_rgba(0,0,0,0.95)] backdrop-blur-2xl md:h-[min(710px,calc(100dvh-2.5rem))] md:max-w-[1100px]"
      >
        {/* Sliding poster panel (desktop) */}
        <PosterPanel
          mode={mode}
          meta={meta}
          onSwitch={switchMode}
          className={posterPos}
        />

        {/* Sliding borderless glass form panel (no scrollbars) */}
        <section
          className={`relative z-10 flex flex-col justify-center overflow-hidden bg-gradient-to-b from-[#131726]/65 via-[#0e111c]/75 to-[#0a0c14]/85 p-5 backdrop-blur-2xl sm:p-7 md:absolute md:inset-y-0 md:left-0 md:w-1/2 md:px-8 md:py-6 md:transition-transform md:duration-[750ms] md:ease-[cubic-bezier(0.77,0,0.175,1)] ${formPos}`}
        >
          {/* Glass card adapts naturally to content in Guest mode, taller in Sign up / Sign in */}
          <div
            className={`relative mx-auto flex w-full max-w-[450px] flex-col justify-center rounded-2xl bg-white/[0.035] p-6 backdrop-blur-xl sm:p-7 ${
              isGuest ? "" : "md:min-h-[560px]"
            }`}
          >
            {/* tabs + close */}
            <div className="flex items-center gap-2">
              <ModeTabs mode={mode} onChange={switchMode} />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl bg-white/[0.045] text-white/70 transition hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-sky-400/50 focus-visible:outline-none"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* content re-enters after the panels land */}
            <div
              key={mode}
              style={{ animation: "cdSwap 0.5s 0.3s ease both" }}
              className="mt-5"
            >
              {/* mobile brand */}
              <div className="mb-3 flex items-center gap-2 md:hidden">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-[#e50914] to-[#2563eb]">
                  <Film className="h-3 w-3" />
                </span>
                <span className="font-display text-sm font-black">
                  CineDNA <span className="text-white/50">AI</span>
                </span>
              </div>

              <h3 className="font-display text-2xl font-black tracking-tight md:text-[26px]">
                {meta.title}
              </h3>
              <p className="mt-1 text-xs text-white/55 sm:text-sm">
                {meta.tag}
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-3 rounded-xl bg-rose-500/15 px-3.5 py-2 text-xs leading-relaxed font-medium text-rose-200"
                >
                  {error}
                </div>
              )}

              <div className="mt-5">
                {isGuest ? (
                  <GuestPanel
                    cta={meta.cta}
                    onGuest={handleGuest}
                    onSwitch={switchMode}
                  />
                ) : (
                  <>
                    <MethodToggle
                      mode={mode}
                      authMethod={authMethod}
                      onChange={changeMethod}
                    />

                    {authMethod === "email" ? (
                      <EmailForm
                        mode={mode}
                        cta={meta.cta}
                        loading={loading}
                        onSubmit={handleEmailSubmit}
                        name={name}
                        setName={setName}
                        email={email}
                        setEmail={setEmail}
                        password={password}
                        setPassword={setPassword}
                        showPass={showPass}
                        setShowPass={setShowPass}
                      />
                    ) : !confirmationObj ? (
                      <PhoneForm
                        mode={mode}
                        loading={loading}
                        onSubmit={handleSendOtp}
                        name={name}
                        setName={setName}
                        phone={phone}
                        setPhone={setPhone}
                      />
                    ) : (
                      <OtpForm
                        phone={phone}
                        otp={otp}
                        setOtp={setOtp}
                        loading={loading}
                        onSubmit={handleVerifyOtp}
                        onResetPhone={() => {
                          setConfirmationObj(null);
                          setOtp("");
                          setError("");
                        }}
                      />
                    )}

                    <SocialRow loading={loading} onLogin={handleSocialLogin} />
                  </>
                )}
              </div>

              {/* mobile-only switch link */}
              {!isGuest && (
                <p className="mt-4 text-center text-xs text-white/50 md:hidden">
                  {meta.switchText}{" "}
                  <button
                    type="button"
                    onClick={() => switchMode(meta.switchTo)}
                    className="font-bold text-sky-300 underline-offset-2 hover:underline"
                  >
                    {meta.switchLabel}
                  </button>
                </p>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
