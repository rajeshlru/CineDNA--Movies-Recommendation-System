import { useState, useRef, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Camera,
  User,
  Mail,
  Lock,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Bookmark,
  History,
  Loader2,
  Trash2,
  Eye,
  EyeOff,
  X,
  Film,
  ChevronRight,
  SlidersHorizontal,
  Shield,
  Clapperboard,
  Check,
  Sparkles,
  Ticket,
  Dna,
  Circle,
  AlertTriangle,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useMovieContext } from "../context/MovieContext";

function compressAvatarImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image format."));
      img.onload = () => {
        const size = 320;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.86));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function generatePresetAvatar(bg1, bg2, symbol) {
  const canvas = document.createElement("canvas");
  canvas.width = 280;
  canvas.height = 280;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 280, 280);
  grad.addColorStop(0, bg1);
  grad.addColorStop(1, bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 280, 280);

  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.beginPath();
  ctx.arc(210, 70, 90, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = "bold 110px system-ui, -apple-system, sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(symbol, 140, 148);
  return canvas.toDataURL("image/png");
}

function getFriendlyAuthError(err) {
  const code = err?.code || "";
  const msg = err?.message || "";

  if (
    code.includes("user-mismatch") ||
    msg.includes("user-mismatch") ||
    msg.includes("not your registered CineDNA account")
  ) {
    return "Please select your registered CineDNA account to delete. This is not your registered CineDNA account.";
  }
  if (
    code.includes("wrong-password") ||
    code.includes("invalid-credential") ||
    msg.includes("wrong-password") ||
    msg.includes("invalid-credential")
  ) {
    return "Password does not match our records.";
  }
  if (code.includes("weak-password") || msg.includes("weak-password")) {
    return "Password must be at least 6 characters long.";
  }
  if (
    code.includes("requires-recent-login") ||
    msg.includes("requires-recent-login")
  ) {
    return "Please sign out and sign in again to complete this action.";
  }
  if (code.includes("popup-closed-by-user")) {
    return "Verification popup was closed before completing.";
  }
  if (code.includes("too-many-requests") || msg.includes("too-many-requests")) {
    return "Too many attempts. Please wait a few minutes and try again.";
  }

  const cleaned = msg
    .replace("Firebase: ", "")
    .replace(/\(auth\/.*\)\.?/, "")
    .trim();
  return cleaned && cleaned.toLowerCase() !== "error"
    ? cleaned
    : "Verification failed. Please try again.";
}

const GENRE_TAGS = [
  "Sci-Fi",
  "Thriller",
  "Action",
  "Drama",
  "Mystery",
  "Anime",
  "Crime",
  "Noir",
];

const AVATAR_PRESETS = [
  {
    id: "crimson",
    label: "Cinema Red",
    c1: "#9f1239",
    c2: "#1e1b4b",
    icon: "🎬",
  },
  {
    id: "midnight",
    label: "Midnight Blue",
    c1: "#0c4a6e",
    c2: "#090d16",
    icon: "🌌",
  },
  { id: "noir", label: "Noir Gold", c1: "#78350f", c2: "#18181b", icon: "🎞️" },
  { id: "emerald", label: "Sci-Fi", c1: "#065f46", c2: "#0f172a", icon: "🛸" },
  { id: "violet", label: "Director", c1: "#581c87", c2: "#111827", icon: "🎥" },
];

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

function genreColor(name) {
  let hue = GENRE_HUES[String(name).toLowerCase()];
  if (hue === undefined) {
    let h = 0;
    for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) % 360;
    hue = h;
  }
  return `hsl(${hue} 78% 62%)`;
}

const ARCHETYPES = {
  action: "Adrenaline Seeker",
  adventure: "Trail Blazer",
  animation: "Pixel Dreamer",
  comedy: "Laugh Chaser",
  crime: "Case Cracker",
  drama: "Story Soul",
  fantasy: "Realm Walker",
  horror: "Fear Seeker",
  mystery: "Puzzle Solver",
  romance: "Hopeless Romantic",
  "sci-fi": "Future Gazer",
  "science fiction": "Future Gazer",
  thriller: "Edge-of-Seat Fan",
};

function genresOf(movie) {
  const g = movie?.genres;
  if (Array.isArray(g)) return g.map(String).filter(Boolean);
  if (typeof g === "string")
    return g
      .split(/[,|]/)
      .map((x) => x.trim())
      .filter(Boolean);
  return [];
}

function TasteDonut({ genres, hover, setHover, ready, topLabel }) {
  const r = 54;
  const C = 2 * Math.PI * r;
  let acc = 0;

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[190px] sm:max-w-[210px]">
      <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
        <circle
          cx="70"
          cy="70"
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth="14"
        />
        {genres.map((g, i) => {
          const len = Math.max(0, C * g.share - 3);
          const offset = -acc * C;
          acc += g.share;
          const active = hover === g.name;
          return (
            <circle
              key={g.name}
              cx="70"
              cy="70"
              r={r}
              fill="none"
              stroke={g.color}
              strokeWidth={active ? 18 : 14}
              strokeLinecap="butt"
              strokeDasharray={ready ? `${len} ${C - len}` : `0 ${C}`}
              strokeDashoffset={offset}
              opacity={hover && !active ? 0.35 : 1}
              onMouseEnter={() => setHover(g.name)}
              onMouseLeave={() => setHover(null)}
              style={{
                transition: `stroke-dasharray 900ms cubic-bezier(.22,1,.36,1) ${i * 90}ms, stroke-width 200ms, opacity 200ms`,
                cursor: "pointer",
              }}
            />
          );
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[10px] font-semibold tracking-[0.18em] text-zinc-400 uppercase">
          {hover ? "Genre" : "You are a"}
        </span>
        <span className="mt-0.5 max-w-[110px] font-display text-[15px] leading-tight font-bold text-white">
          {hover || topLabel}
        </span>
      </div>
    </div>
  );
}

function PosterRail({
  title,
  icon: Icon,
  accent,
  items,
  onOpen,
  emptyText,
  onEmptyClick,
  emptyCta,
}) {
  return (
    <section className="w-full min-w-0 max-w-full overflow-hidden">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-xs font-semibold tracking-wide text-zinc-200">
          <Icon className={`h-3.5 w-3.5 shrink-0 ${accent}`} />
          <span>{title}</span>
          <span className="rounded-full bg-white/[0.07] px-2 py-0.5 text-[10px] font-medium text-zinc-400">
            {items.length}
          </span>
        </h3>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-white/12 px-4 py-5 text-xs text-zinc-400">
          <span>{emptyText}</span>
          <button
            type="button"
            onClick={onEmptyClick}
            className="shrink-0 rounded-full border border-white/20 px-3.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-white/10"
          >
            {emptyCta}
          </button>
        </div>
      ) : (
        <div className="pf-scroll flex w-full max-w-full gap-2.5 overflow-x-auto pt-1 pb-2 sm:gap-3">
          {items.slice(0, 12).map((m, i) => (
            <button
              key={m.id || m.title || i}
              type="button"
              onClick={() => onOpen(m)}
              title={m.title}
              className="group w-[78px] shrink-0 text-left sm:w-[96px]"
            >
              <div className="relative aspect-[2/3] overflow-hidden rounded-lg border border-white/10 bg-[#161b26] transition duration-300 group-hover:-translate-y-1.5 group-hover:border-white/35 group-hover:shadow-[0_16px_30px_-12px_rgba(0,0,0,0.9)]">
                {m.poster_url ? (
                  <img
                    src={m.poster_url}
                    alt={m.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center p-1.5 text-center text-[9px] text-zinc-400">
                    {m.title}
                  </div>
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
              </div>
              <p className="mt-1.5 truncate text-[10.5px] font-medium text-zinc-300 transition group-hover:text-white">
                {m.title}
              </p>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

const PROFILE_CSS = `
@keyframes pf-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes pf-spin { to { transform: rotate(360deg); } }
@keyframes pf-fill { from { transform: scaleX(0); } to { transform: scaleX(1); } }
.pf-rise { animation: pf-rise 520ms cubic-bezier(.22,1,.36,1) both; }
.pf-fillbar { transform-origin: left; animation: pf-fill 900ms cubic-bezier(.22,1,.36,1) both; }

.pf-tilt-wrap { perspective: 1100px; }
.pf-tilt {
  transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg));
  transition: transform 500ms cubic-bezier(.22,1,.36,1);
  transform-style: preserve-3d;
}
.pf-tilt.pf-live { transition: transform 90ms linear; }

.pf-sprockets {
  background-image: radial-gradient(circle at center, #06080d 3px, transparent 3.5px);
  background-size: 100% 13px;
  background-position: center 4px;
}

.pf-seal {
  background: conic-gradient(from 0deg, #f43f5e, #fbbf24, #38bdf8, #a78bfa, #f43f5e);
  animation: pf-spin 9s linear infinite;
}

.pf-scroll { scrollbar-width: none; -ms-overflow-style: none; }
.pf-scroll::-webkit-scrollbar { display: none; }

@media (prefers-reduced-motion: reduce) {
  .pf-rise, .pf-fillbar, .pf-seal { animation: none !important; }
  .pf-tilt, .pf-tilt.pf-live { transform: none !important; transition: none !important; }
}
`;

const TABS = [
  {
    id: "identity",
    label: "Profile",
    icon: SlidersHorizontal,
    tint: "text-[#e11d48]",
  },
  { id: "taste", label: "My Taste", icon: Dna, tint: "text-amber-400" },
  { id: "security", label: "Security", icon: Shield, tint: "text-sky-400" },
];

export default function ProfilePage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const cardRef = useRef(null);

  const {
    user,
    isGuest,
    displayName,
    profilePhoto,
    bio,
    updateUserProfileDetails,
    changeUserPassword,
    sendResetEmail,
    deleteUserAccount,
    logout,
  } = useAuth();
  const { watchlist, recentlyViewed, pushToast } = useMovieContext();

  const [nameInput, setNameInput] = useState(displayName || "");
  const [bioInput, setBioInput] = useState(bio || "");
  const [photoPreview, setPhotoPreview] = useState(profilePhoto || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);

  const [currentPass, setCurrentPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [savingPass, setSavingPass] = useState(false);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePass, setDeletePass] = useState("");
  const [showDeletePass, setShowDeletePass] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const [statusMsg, setStatusMsg] = useState({ type: "", text: "" });
  const [activeTab, setActiveTab] = useState("identity");
  const [mounted, setMounted] = useState(false);
  const [dnaReady, setDnaReady] = useState(false);
  const [hoverGenre, setHoverGenre] = useState(null);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    setNameInput(displayName || "");
    setBioInput(bio || "");
    setPhotoPreview(profilePhoto || "");
  }, [displayName, bio, profilePhoto]);

  useEffect(() => {
    if (!statusMsg.text) return;
    const timer = setTimeout(() => {
      setStatusMsg({ type: "", text: "" });
    }, 4000);
    return () => clearTimeout(timer);
  }, [statusMsg]);

  useEffect(() => {
    setDnaReady(false);
    if (activeTab !== "taste") return;
    const raf = requestAnimationFrame(() =>
      requestAnimationFrame(() => setDnaReady(true)),
    );
    return () => cancelAnimationFrame(raf);
  }, [activeTab]);

  const authProviderId = user?.providerData?.[0]?.providerId || "";
  const isEmailUser = Boolean(
    user?.providerData?.some((p) => p.providerId === "password"),
  );
  const providerLabel =
    authProviderId === "google.com"
      ? "Google"
      : authProviderId === "github.com"
        ? "GitHub"
        : authProviderId || "your sign-in provider";

  const initialLetter = (nameInput || displayName || "G")
    .charAt(0)
    .toUpperCase();

  const coverBackdrop =
    watchlist?.[0]?.backdrop_url ||
    recentlyViewed?.[0]?.backdrop_url ||
    watchlist?.[0]?.poster_url ||
    recentlyViewed?.[0]?.poster_url ||
    "";

  const passwordStrength = !newPass
    ? 0
    : newPass.length >= 10 && /[0-9!@#$%^&*]/.test(newPass)
      ? 3
      : newPass.length >= 7
        ? 2
        : 1;

  const taste = useMemo(() => {
    const map = new Map();
    [...(watchlist || []), ...(recentlyViewed || [])].forEach((m) =>
      genresOf(m).forEach((g) => map.set(g, (map.get(g) || 0) + 1)),
    );
    const total = [...map.values()].reduce((a, b) => a + b, 0);
    const list = [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, count]) => ({
        name,
        count,
        share: total ? count / total : 0,
        pct: total ? Math.round((count / total) * 100) : 0,
        color: genreColor(name),
      }));
    const top = list[0]?.name;
    return {
      list,
      total,
      archetype: top
        ? ARCHETYPES[top.toLowerCase()] || `${top} Fan`
        : "Cinephile",
    };
  }, [watchlist, recentlyViewed]);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setStatusMsg({
        type: "error",
        text: "Please select a valid image file.",
      });
      return;
    }
    try {
      const compressed = await compressAvatarImage(file);
      setPhotoPreview(compressed);
      setShowAvatarPicker(false);
      if (user) {
        await updateUserProfileDetails({ photoData: compressed });
        pushToast("Profile photo updated");
      }
      setStatusMsg({ type: "success", text: "Profile photo updated." });
    } catch (err) {
      setStatusMsg({
        type: "error",
        text: err.message || "Failed to upload photo.",
      });
    }
  };

  const handleSelectPresetAvatar = async (preset) => {
    const dataUrl = generatePresetAvatar(preset.c1, preset.c2, preset.icon);
    setPhotoPreview(dataUrl);
    setShowAvatarPicker(false);
    if (user) {
      await updateUserProfileDetails({ photoData: dataUrl });
      pushToast(`${preset.label} avatar applied`);
    }
    setStatusMsg({ type: "success", text: "Avatar updated." });
  };

  const handleRemovePhoto = async () => {
    setPhotoPreview("");
    if (user) {
      await updateUserProfileDetails({ photoData: "" });
      pushToast("Profile photo removed");
    }
  };

  const handleToggleGenreChip = (tag) => {
    const parts = bioInput
      .split("·")
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = parts.some((p) => p.toLowerCase() === tag.toLowerCase());

    if (exists) {
      const filtered = parts.filter(
        (p) => p.toLowerCase() !== tag.toLowerCase(),
      );
      setBioInput(filtered.join(" · "));
    } else {
      const next = [...parts, tag].join(" · ");
      if (next.length <= 140) setBioInput(next);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!user) return;
    if (!nameInput.trim()) {
      setStatusMsg({ type: "error", text: "Display name cannot be empty." });
      return;
    }
    setStatusMsg({ type: "", text: "" });
    setSavingProfile(true);
    try {
      await updateUserProfileDetails({
        name: nameInput.trim(),
        newBio: bioInput.trim(),
        photoData: photoPreview,
      });
      setStatusMsg({
        type: "success",
        text: "Profile details saved.",
      });
      pushToast("Profile saved");
    } catch (err) {
      setStatusMsg({
        type: "error",
        text: err.message || "Could not save profile.",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setStatusMsg({ type: "", text: "" });

    if (!currentPass.trim()) {
      setStatusMsg({
        type: "error",
        text: "Please enter your current password.",
      });
      return;
    }
    if (newPass.length < 6) {
      setStatusMsg({
        type: "error",
        text: "New password must be at least 6 characters.",
      });
      return;
    }
    if (currentPass === newPass) {
      setStatusMsg({
        type: "error",
        text: "New password must be different from your current password.",
      });
      return;
    }
    if (newPass !== confirmPass) {
      setStatusMsg({
        type: "error",
        text: "New password and confirm password do not match.",
      });
      return;
    }

    setSavingPass(true);
    try {
      await changeUserPassword(currentPass, newPass);
      setCurrentPass("");
      setNewPass("");
      setConfirmPass("");
      setShowCurrentPass(false);
      setShowNewPass(false);
      setShowConfirmPass(false);
      setStatusMsg({
        type: "success",
        text: "Password updated successfully.",
      });
      pushToast("Password updated");
    } catch (err) {
      setStatusMsg({
        type: "error",
        text: getFriendlyAuthError(err),
      });
    } finally {
      setSavingPass(false);
    }
  };

  const handleSendReset = async () => {
    setStatusMsg({ type: "", text: "" });
    try {
      await sendResetEmail();
      setStatusMsg({
        type: "success",
        text: `Password reset link sent to ${user.email}`,
      });
    } catch (err) {
      setStatusMsg({ type: "error", text: getFriendlyAuthError(err) });
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate("/welcome", { replace: true });
  };

  const handleConfirmDeleteAccount = async (e) => {
    e.preventDefault();
    if (!user) return;
    if (isEmailUser && !deletePass.trim()) {
      const msg = "Please enter your password to delete your account.";
      setDeleteError(msg);
      setStatusMsg({ type: "error", text: msg });
      return;
    }

    setDeletingAccount(true);
    setDeleteError("");
    setStatusMsg({ type: "", text: "" });
    try {
      await deleteUserAccount(deletePass);
      setShowDeleteModal(false);
      setDeletePass("");
      setDeleteError("");
      pushToast("Your CineDNA account has been deleted");
      navigate("/welcome", { replace: true });
    } catch (err) {
      const friendlyMsg = getFriendlyAuthError(err);
      setDeleteError(friendlyMsg);
      setStatusMsg({
        type: "error",
        text: friendlyMsg,
      });
    } finally {
      setDeletingAccount(false);
    }
  };

  const openMovie = (m) =>
    navigate(`/movie/${encodeURIComponent(m.title)}`, { state: { movie: m } });

  const onCardMove = (e) => {
    const el = cardRef.current;
    if (!el || e.pointerType === "touch") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.classList.add("pf-live");
    el.style.setProperty("--ry", `${((px - 0.5) * 7).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${((0.5 - py) * 7).toFixed(2)}deg`);
  };
  const onCardLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.classList.remove("pf-live");
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };

  const memberSince = user?.metadata?.creationTime
    ? new Date(user.metadata.creationTime).toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      })
    : "2026";

  const passCode = user?.uid
    ? `DNA-${user.uid.slice(0, 4).toUpperCase()}`
    : "DNA-GUEST";

  const tabIndex = Math.max(
    0,
    TABS.findIndex((t) => t.id === activeTab),
  );

  const fieldCls =
    "w-full rounded-xl border border-white/10 bg-[#141926]/90 py-2.5 pr-4 pl-10 text-sm text-white shadow-inner outline-none transition-all";

  return (
    <div className="relative flex min-h-[100dvh] w-full max-w-full flex-col overflow-x-hidden bg-[#06080d] pb-16 text-white selection:bg-[#e11d48]/30 selection:text-white lg:h-[100dvh] lg:overflow-hidden lg:pb-0">
      <style>{PROFILE_CSS}</style>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="h-96 w-full bg-[radial-gradient(ellipse_at_top,#2d101e_0%,#0c1629_55%,#06080d_100%)]" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-[#06080d]/85 to-[#06080d]" />
        <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_40%,transparent_55%,rgba(0,0,0,0.6)_100%)]" />
      </div>

      {statusMsg.text && (
        <div
          role="alert"
          className={`fixed top-4 right-4 left-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-medium shadow-[0_20px_50px_rgba(0,0,0,0.85)] backdrop-blur-2xl transition-all duration-300 sm:right-5 sm:left-auto ${
            statusMsg.type === "success"
              ? "border-emerald-500/35 bg-[#0b1d17]/95 text-emerald-200"
              : "border-rose-500/35 bg-[#210d12]/95 text-rose-200"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {statusMsg.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            )}
            <span>{statusMsg.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusMsg({ type: "", text: "" })}
            className="rounded-lg p-1 text-white/50 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {showDeleteModal && user && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
        >
          <form
            onSubmit={handleConfirmDeleteAccount}
            className="pf-rise w-full max-w-md rounded-3xl border border-rose-500/30 bg-[#0f131d] p-5 shadow-[0_25px_70px_rgba(0,0,0,0.9)] sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/15 text-rose-400">
                  <AlertTriangle className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-display text-base font-bold text-white sm:text-lg">
                    Delete CineDNA Account?
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    This action is permanent and cannot be undone.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeletePass("");
                  setDeleteError("");
                }}
                className="rounded-lg p-1 text-zinc-400 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3.5 text-xs leading-relaxed text-zinc-300">
              Your profile details, custom avatar, watchlist, and viewing
              history will be permanently erased from CineDNA.
            </p>

            {isEmailUser ? (
              <div className="mt-4">
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Confirm Current Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6e768a]" />
                  <input
                    type={showDeletePass ? "text" : "password"}
                    required
                    value={deletePass}
                    onChange={(e) => {
                      setDeletePass(e.target.value);
                      if (deleteError) setDeleteError("");
                    }}
                    placeholder="Enter your password"
                    className={`${fieldCls} pr-10 focus:border-rose-500/50`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowDeletePass((prev) => !prev)}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-[#6e768a] transition hover:text-white"
                  >
                    {showDeletePass ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-sky-500/25 bg-sky-500/10 p-3.5 text-xs leading-relaxed text-sky-200">
                <p>
                  You entered with{" "}
                  <span className="font-bold text-white">{providerLabel}</span>{" "}
                  sign up. In order to delete, please verify with your{" "}
                  <span className="font-semibold text-white">
                    {user?.email || providerLabel}
                  </span>{" "}
                  account.
                </p>
              </div>
            )}

            {deleteError && (
              <div className="mt-3.5 flex items-start gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/15 p-3 text-xs font-medium text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{deleteError}</span>
              </div>
            )}

            <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeletePass("");
                  setDeleteError("");
                }}
                className="rounded-xl border border-white/12 bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-zinc-200 transition hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={deletingAccount}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white shadow-[0_8px_24px_rgba(225,29,72,0.35)] transition hover:bg-rose-500 disabled:opacity-60"
              >
                {deletingAccount ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>
                      {isEmailUser
                        ? "Yes, Delete Forever"
                        : `Verify with ${providerLabel} & Delete`}
                    </span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      <header
        className={`relative z-10 mx-auto flex w-full max-w-7xl shrink-0 flex-wrap items-center justify-between gap-2.5 px-4 pt-4 pb-2.5 transition-all duration-500 sm:px-8 lg:px-12 ${
          mounted ? "translate-y-0 opacity-100" : "-translate-y-2 opacity-0"
        }`}
      >
        <div className="flex min-w-0 items-center gap-2 text-xs font-semibold tracking-wider text-zinc-300 uppercase">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] shadow-inner">
            <Clapperboard className="h-3.5 w-3.5 text-[#e11d48]" />
          </span>
          <span className="truncate">
            <span className="text-sky-400">
              {displayName || "Guest"}&apos;s
            </span>{" "}
            CineDNA Account
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleSignOut}
            className="group inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold text-zinc-200 backdrop-blur-md transition-all duration-200 hover:border-white/25 hover:bg-white/10 hover:text-white active:scale-95 sm:gap-2 sm:px-4 sm:text-xs"
          >
            <LogOut className="h-3.5 w-3.5 text-sky-400 transition-transform duration-200 group-hover:-translate-x-0.5" />
            <span>{isGuest ? "Exit Guest Mode" : "Sign Out"}</span>
          </button>

          {user && !isGuest && (
            <button
              type="button"
              onClick={() => {
                setDeleteError("");
                setShowDeleteModal(true);
              }}
              className="group inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-[11px] font-semibold text-rose-300 backdrop-blur-md transition-all duration-200 hover:border-rose-500/60 hover:bg-rose-600/25 hover:text-white active:scale-95 sm:gap-2 sm:px-4 sm:text-xs"
            >
              <Trash2 className="h-3.5 w-3.5 text-rose-400 transition-transform duration-200 group-hover:scale-110" />
              <span>Delete Account</span>
            </button>
          )}
        </div>
      </header>

      <div className="relative z-10 mx-auto flex min-h-0 w-full max-w-7xl flex-1 px-4 py-1.5 sm:px-8 lg:px-12 lg:pb-4">
        <div className="grid min-h-0 w-full min-w-0 grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
          <aside
            className={`pf-tilt-wrap flex min-h-0 w-full min-w-0 flex-col transition-all duration-500 delay-75 lg:col-span-4 ${
              mounted ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
            }`}
          >
            <div
              ref={cardRef}
              onPointerMove={onCardMove}
              onPointerLeave={onCardLeave}
              className="pf-tilt relative flex h-full min-h-0 w-full flex-col overflow-hidden rounded-3xl border border-white/12 bg-gradient-to-b from-[#121827] via-[#0c1019] to-[#090c13] shadow-[0_30px_70px_rgba(0,0,0,0.85)]"
            >
              <div
                aria-hidden="true"
                className="pf-sprockets pointer-events-none absolute top-0 bottom-0 left-0 z-20 w-3.5 border-r border-white/[0.06] bg-white/[0.02]"
              />
              <div
                aria-hidden="true"
                className="pf-sprockets pointer-events-none absolute top-0 right-0 bottom-0 z-20 w-3.5 border-l border-white/[0.06] bg-white/[0.02]"
              />

              <div className="relative h-24 w-full shrink-0 overflow-hidden bg-gradient-to-r from-[#2b1020] via-[#131c31] to-[#0d2436]">
                {coverBackdrop && (
                  <img
                    src={coverBackdrop}
                    alt=""
                    aria-hidden="true"
                    className="h-full w-full scale-125 object-cover opacity-35 blur-md saturate-125"
                  />
                )}
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(225,29,72,0.22),transparent_60%)]" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0e121c] via-[#0e121c]/45 to-black/25" />

                <div className="absolute top-3 right-6 left-6 flex items-center justify-between text-[10px] font-semibold tracking-widest text-white/80 uppercase">
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/50 px-2.5 py-0.5 backdrop-blur-md">
                    <Ticket className="h-3 w-3 text-[#e11d48]" />
                    <span>{isGuest ? "GUEST PASS" : "CINEMA PASS"}</span>
                  </span>
                  <span className="rounded-full border border-white/10 bg-black/50 px-2.5 py-0.5 font-mono text-[10px] text-sky-300 backdrop-blur-md">
                    {passCode}
                  </span>
                </div>
              </div>
              <div className="pf-scroll relative -mt-11 flex min-h-0 flex-1 flex-col justify-between overflow-y-auto px-6 pb-4 sm:px-7">
                <div>
                  <div className="flex flex-col items-center text-center">
                    <div className="group relative">
                      <div className="rounded-full bg-gradient-to-tr from-[#e11d48] via-violet-500/70 to-sky-400 p-[2.5px] shadow-[0_12px_35px_rgba(225,29,72,0.3)] transition-transform duration-300 group-hover:scale-[1.04]">
                        <div className="h-22 w-22 overflow-hidden rounded-full border-[3px] border-[#0d111a] bg-[#141824] sm:h-24 sm:w-24">
                          {photoPreview ? (
                            <img
                              src={photoPreview}
                              alt={displayName}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#232b40] to-[#111520] font-display text-3xl font-bold text-white">
                              {initialLetter}
                            </div>
                          )}
                        </div>
                      </div>

                      {user && (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          title="Upload custom photo"
                          className="absolute right-0 bottom-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#0d111a] bg-[#e11d48] text-white shadow-lg transition-all duration-200 hover:scale-110 hover:bg-[#be123c] active:scale-95"
                        >
                          <Camera className="h-3.5 w-3.5" />
                        </button>
                      )}

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </div>

                    <h1 className="mt-2 font-display text-xl font-bold tracking-tight text-white">
                      {displayName || "Guest"}
                    </h1>

                    <p className="mt-0.5 max-w-full truncate text-xs text-[#8e96aa]">
                      {user?.email ||
                        user?.phoneNumber ||
                        "Sign in to sync your library"}
                    </p>

                    <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-0.5 text-[11px] font-medium text-zinc-300">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                      <span>
                        {isGuest
                          ? "Guest Session"
                          : `Member since ${memberSince}`}
                      </span>
                    </div>

                    {bioInput && (
                      <p className="mt-2 line-clamp-2 w-full rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-1.5 text-xs leading-relaxed text-zinc-300">
                        {bioInput}
                      </p>
                    )}

                    {user && (
                      <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="rounded-lg border border-white/12 bg-white/[0.05] px-2.5 py-1 text-[11px] font-medium text-zinc-200 transition-all hover:border-white/25 hover:bg-white/10 active:scale-95"
                        >
                          Upload Photo
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowAvatarPicker((prev) => !prev)}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-all active:scale-95 ${
                            showAvatarPicker
                              ? "border-sky-400/40 bg-sky-500/15 text-sky-200"
                              : "border-white/12 bg-white/[0.05] text-zinc-200 hover:border-white/25 hover:bg-white/10"
                          }`}
                        >
                          {showAvatarPicker ? "Close Icons" : "Choose Icon"}
                        </button>
                        {photoPreview && (
                          <button
                            type="button"
                            onClick={handleRemovePhoto}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-[11px] font-medium text-rose-300 transition-all hover:border-rose-500/30 hover:bg-rose-500/10 active:scale-95"
                          >
                            <Trash2 className="h-3 w-3" />
                            Remove
                          </button>
                        )}
                      </div>
                    )}

                    {user && showAvatarPicker && (
                      <div className="pf-rise mt-2 w-full rounded-2xl border border-white/10 bg-[#131826] p-2.5">
                        <div className="grid grid-cols-5 gap-2">
                          {AVATAR_PRESETS.map((preset) => (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => handleSelectPresetAvatar(preset)}
                              title={preset.label}
                              className="group/av flex flex-col items-center gap-1"
                            >
                              <span
                                style={{
                                  background: `linear-gradient(135deg, ${preset.c1}, ${preset.c2})`,
                                }}
                                className="flex aspect-square w-full items-center justify-center rounded-full border border-white/20 text-base shadow transition-transform duration-200 group-hover/av:scale-110 group-active/av:scale-95"
                              >
                                {preset.icon}
                              </span>
                              <span className="max-w-full truncate text-[9px] text-zinc-400 transition group-hover/av:text-white">
                                {preset.label}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div
                    aria-hidden="true"
                    className="relative mt-4 mb-3 flex shrink-0 items-center"
                  >
                    <span className="absolute -left-[38px] h-6 w-6 rounded-full border border-white/15 bg-[#06080d] shadow-[inset_-4px_0_8px_rgba(0,0,0,0.95)] sm:-left-[42px]" />
                    <div className="w-full border-t-[1.5px] border-dashed border-white/30" />
                    <span className="absolute -right-[38px] h-6 w-6 rounded-full border border-white/15 bg-[#06080d] shadow-[inset_4px_0_8px_rgba(0,0,0,0.95)] sm:-right-[42px]" />
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => navigate("/watchlist")}
                      className="group relative overflow-hidden rounded-xl border border-white/[0.08] bg-gradient-to-br from-[#161c2c] to-[#111521] p-2.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-rose-500/35"
                    >
                      <div className="flex items-center justify-between text-[11px] text-[#8e96aa]">
                        <span>Watchlist</span>
                        <Bookmark className="h-3.5 w-3.5 text-[#e11d48] transition-transform duration-200 group-hover:scale-110" />
                      </div>
                      <div className="mt-1 flex items-baseline justify-between">
                        <p className="font-display text-lg font-bold text-white">
                          {watchlist.length}
                        </p>
                        <ChevronRight className="h-3.5 w-3.5 text-zinc-500 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-white" />
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate("/")}
                      className="group relative overflow-hidden rounded-xl border border-white/[0.08] bg-gradient-to-br from-[#161c2c] to-[#111521] p-2.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-500/35"
                    >
                      <div className="flex items-center justify-between text-[11px] text-[#8e96aa]">
                        <span>History</span>
                        <History className="h-3.5 w-3.5 text-sky-400 transition-transform duration-200 group-hover:scale-110" />
                      </div>
                      <div className="mt-1 flex items-baseline justify-between">
                        <p className="font-display text-lg font-bold text-white">
                          {recentlyViewed.length}
                        </p>
                        <ChevronRight className="h-3.5 w-3.5 text-zinc-500 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-white" />
                      </div>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 divide-x divide-white/[0.08] rounded-xl border border-white/[0.07] bg-white/[0.025] py-1.5 text-center text-[10px] tracking-wider text-zinc-400 uppercase">
                    <span className="px-2">ADMIT ONE</span>
                    <span className="truncate px-2 font-mono text-zinc-300">
                      {taste.archetype}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </aside>

          <main
            className={`flex h-full min-h-0 w-full min-w-0 flex-col transition-all duration-500 delay-150 lg:col-span-8 ${
              mounted ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
            }`}
          >
            {isGuest && !user ? (
              <div className="relative flex h-full flex-col items-center justify-center overflow-hidden rounded-3xl border border-white/12 bg-gradient-to-b from-[#101521] to-[#0a0d14] p-8 text-center shadow-2xl backdrop-blur-xl sm:p-12">
                <div className="pointer-events-none absolute -top-24 h-56 w-56 rounded-full bg-[#e11d48]/15 blur-3xl" />
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/12 bg-white/[0.05] text-[#e11d48] shadow-lg">
                  <Film className="h-6 w-6" />
                </div>
                <h2 className="mt-4 font-display text-2xl font-bold text-white">
                  You’re exploring in Guest Mode
                </h2>
                <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#8e96aa] sm:text-sm">
                  Create a free CineDNA account to personalize your profile,
                  keep your watchlist synced across devices, and save your
                  viewing history.
                </p>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#e11d48] px-7 py-2.5 text-xs font-bold tracking-wide text-white shadow-[0_10px_28px_rgba(225,29,72,0.35)] transition hover:bg-[#be123c] active:scale-95 sm:text-sm"
                >
                  Sign In or Create Account
                </button>
              </div>
            ) : (
              <div className="flex h-full min-h-0 w-full min-w-0 flex-1 flex-col gap-3.5">
                <div className="relative grid w-full shrink-0 grid-cols-3 rounded-2xl border border-white/12 bg-[#0d111a]/95 p-1.5 shadow-lg backdrop-blur-xl">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 rounded-xl border border-white/12 bg-gradient-to-r from-[#1b2234] to-[#151b29] shadow-md transition-transform duration-300 ease-out"
                    style={{
                      width: "calc((100% - 12px) / 3)",
                      transform: `translateX(${tabIndex * 100}%)`,
                    }}
                  />
                  {TABS.map((t) => {
                    const Icon = t.icon;
                    const on = activeTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setActiveTab(t.id)}
                        aria-pressed={on}
                        className={`relative z-10 flex min-w-0 items-center justify-center gap-1.5 rounded-xl px-1 py-2 text-[11px] font-semibold transition-colors duration-200 sm:gap-2 sm:text-sm ${
                          on
                            ? "text-white"
                            : "text-[#8e96aa] hover:text-zinc-200"
                        }`}
                      >
                        <Icon
                          className={`h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4 ${t.tint}`}
                        />
                        <span className="truncate">{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                {activeTab === "identity" && (
                  <form
                    key="identity"
                    onSubmit={handleSaveProfile}
                    className="pf-rise relative flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden rounded-3xl border border-white/12 bg-gradient-to-b from-[#101521] via-[#0c1019] to-[#0a0d14] shadow-[0_24px_60px_rgba(0,0,0,0.75)] backdrop-blur-xl"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"
                    />

                    <div className="pf-scroll flex min-h-0 flex-1 flex-col justify-between gap-4 overflow-y-auto p-4 sm:p-6">
                      <div className="space-y-4">
                        <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-3">
                          <div>
                            <h2 className="font-display text-lg font-bold text-white">
                              Personal Information
                            </h2>
                            <p className="mt-0.5 text-xs text-[#8e96aa]">
                              Customize your display name, bio, and favorite
                              film genres.
                            </p>
                          </div>
                          <span className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[11px] font-medium text-zinc-400 sm:inline-flex">
                            <Sparkles className="h-3 w-3 text-amber-400" />
                            <span>Synced Profile</span>
                          </span>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                          <div>
                            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                              Display Name
                            </label>
                            <div className="group relative">
                              <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6e768a] transition-colors group-focus-within:text-white" />
                              <input
                                type="text"
                                required
                                value={nameInput}
                                onChange={(e) => setNameInput(e.target.value)}
                                placeholder="Your name"
                                className={`${fieldCls} focus:border-rose-500/45 focus:bg-[#171d2c]`}
                              />
                            </div>
                          </div>

                          <div>
                            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                              Account Email / Phone
                            </label>
                            <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#141926]/55 px-3.5 py-2.5 text-sm text-[#8e96aa]">
                              <div className="flex items-center gap-2.5 truncate">
                                <Mail className="h-4 w-4 shrink-0 text-[#6e768a]" />
                                <span className="truncate">
                                  {user?.email ||
                                    user?.phoneNumber ||
                                    "Connected"}
                                </span>
                              </div>
                              <span className="ml-2 shrink-0 rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-400">
                                Verified
                              </span>
                            </div>
                          </div>
                        </div>

                        <div>
                          <div className="mb-1.5 flex items-center justify-between">
                            <label className="text-xs font-medium text-zinc-300">
                              Cinema Bio &amp; Taste
                            </label>
                            <span className="text-[11px] text-[#6e768a]">
                              {bioInput.length}/140
                            </span>
                          </div>
                          <textarea
                            rows={3}
                            maxLength={140}
                            value={bioInput}
                            onChange={(e) => setBioInput(e.target.value)}
                            placeholder="Tell us what kind of cinema you love..."
                            className="w-full resize-none rounded-xl border border-white/10 bg-[#141926]/90 px-4 py-2.5 text-sm text-white shadow-inner outline-none transition-all focus:border-rose-500/45 focus:bg-[#171d2c]"
                          />

                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                            <span className="mr-1 text-[11px] font-medium text-[#8e96aa]">
                              Genres:
                            </span>
                            {GENRE_TAGS.map((tag) => {
                              const isSelected = bioInput
                                .toLowerCase()
                                .includes(tag.toLowerCase());
                              return (
                                <button
                                  key={tag}
                                  type="button"
                                  onClick={() => handleToggleGenreChip(tag)}
                                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-all duration-200 active:scale-95 ${
                                    isSelected
                                      ? "border-rose-500/45 bg-rose-500/15 text-rose-200 shadow-[0_0_12px_rgba(225,29,72,0.18)]"
                                      : "border-white/[0.08] bg-[#141926] text-zinc-300 hover:border-white/25 hover:bg-[#191f2e] hover:text-white"
                                  }`}
                                >
                                  {isSelected ? (
                                    <Check className="h-3 w-3 text-rose-400" />
                                  ) : (
                                    <span>+</span>
                                  )}
                                  <span>{tag}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3 text-center sm:gap-2.5">
                        <div>
                          <p className="text-[10px] tracking-wider text-zinc-400 uppercase">
                            Pass ID
                          </p>
                          <p className="mt-0.5 font-mono text-xs font-semibold text-sky-300">
                            {passCode}
                          </p>
                        </div>
                        <div className="border-x border-white/[0.08]">
                          <p className="text-[10px] tracking-wider text-zinc-400 uppercase">
                            Archetype
                          </p>
                          <p className="mt-0.5 truncate px-1 text-xs font-semibold text-amber-300">
                            {taste.archetype}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] tracking-wider text-zinc-400 uppercase">
                            Library
                          </p>
                          <p className="mt-0.5 text-xs font-semibold text-white">
                            {watchlist.length + recentlyViewed.length} titles
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col justify-between gap-3 border-t border-white/[0.08] bg-[#0a0d14]/80 px-4 py-3.5 sm:flex-row sm:items-center sm:px-6">
                      <p className="text-[11px] text-[#7a8296]">
                        Changes reflect immediately across your CineDNA profile.
                      </p>
                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#e11d48] to-[#be123c] px-7 py-2.5 text-xs font-bold tracking-wide text-white shadow-[0_8px_24px_rgba(225,29,72,0.38)] transition-all duration-200 hover:brightness-110 active:scale-[0.98] disabled:opacity-60 sm:w-auto sm:text-sm"
                      >
                        {savingProfile ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <span>Save Profile Changes</span>
                        )}
                      </button>
                    </div>
                  </form>
                )}

                {activeTab === "taste" && (
                  <section
                    key="taste"
                    className="pf-rise relative flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden rounded-3xl border border-white/12 bg-gradient-to-b from-[#101521] via-[#0c1019] to-[#0a0d14] shadow-[0_24px_60px_rgba(0,0,0,0.75)] backdrop-blur-xl"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"
                    />
                    <div className="pf-scroll min-h-0 w-full min-w-0 flex-1 space-y-5 overflow-x-hidden overflow-y-auto p-4 sm:p-6">
                      <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-3">
                        <div className="min-w-0">
                          <h2 className="font-display text-lg font-bold text-white">
                            Your Taste DNA
                          </h2>
                          <p className="mt-0.5 text-xs text-[#8e96aa]">
                            Built from the films in your watchlist and history.
                          </p>
                        </div>
                        <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-amber-400/20 bg-amber-400/10 px-3 py-1 text-[11px] font-medium text-amber-300 sm:inline-flex">
                          <Dna className="h-3 w-3" />
                          {watchlist.length + recentlyViewed.length} films
                        </span>
                      </div>

                      {taste.list.length > 0 ? (
                        <div className="grid w-full min-w-0 grid-cols-1 items-center gap-5 sm:grid-cols-[200px_1fr] sm:gap-6">
                          <TasteDonut
                            genres={taste.list}
                            hover={hoverGenre}
                            setHover={setHoverGenre}
                            ready={dnaReady}
                            topLabel={taste.archetype}
                          />

                          <ul className="w-full min-w-0 space-y-2">
                            {taste.list.map((g, i) => (
                              <li
                                key={g.name}
                                onMouseEnter={() => setHoverGenre(g.name)}
                                onMouseLeave={() => setHoverGenre(null)}
                                className={`cursor-default rounded-xl px-2.5 py-1.5 transition sm:px-3 ${
                                  hoverGenre === g.name
                                    ? "bg-white/[0.06]"
                                    : hoverGenre
                                      ? "opacity-50"
                                      : ""
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2 text-xs">
                                  <span className="flex min-w-0 items-center gap-2 font-semibold text-zinc-100">
                                    <span
                                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                                      style={{ backgroundColor: g.color }}
                                    />
                                    <span className="truncate">{g.name}</span>
                                  </span>
                                  <span className="shrink-0 font-mono text-[11px] text-zinc-400">
                                    {g.pct}%
                                  </span>
                                </div>
                                <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-white/[0.07]">
                                  <div
                                    className="pf-fillbar h-full rounded-full"
                                    style={{
                                      width: `${g.pct}%`,
                                      backgroundColor: g.color,
                                      animationDelay: `${i * 80}ms`,
                                    }}
                                  />
                                </div>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-white/12 px-4 py-8 text-center">
                          <Dna className="h-7 w-7 text-zinc-500" />
                          <p className="text-sm font-semibold text-white">
                            Your taste is still a mystery
                          </p>
                          <p className="max-w-xs text-xs text-zinc-400">
                            Save a few films or open some movie pages and your
                            genre DNA will appear here.
                          </p>
                          <button
                            type="button"
                            onClick={() => navigate("/")}
                            className="mt-2 rounded-full bg-white px-5 py-2 text-xs font-bold text-zinc-950 transition hover:bg-zinc-200 active:scale-95"
                          >
                            Start exploring
                          </button>
                        </div>
                      )}

                      <PosterRail
                        title="Watchlist"
                        icon={Bookmark}
                        accent="text-[#e11d48]"
                        items={watchlist}
                        onOpen={openMovie}
                        emptyText="Nothing saved yet."
                        emptyCta="Find a film"
                        onEmptyClick={() => navigate("/recommendations")}
                      />
                      <PosterRail
                        title="Recently viewed"
                        icon={History}
                        accent="text-sky-400"
                        items={recentlyViewed}
                        onOpen={openMovie}
                        emptyText="No history yet."
                        emptyCta="Discover"
                        onEmptyClick={() => navigate("/")}
                      />
                    </div>
                  </section>
                )}

                {activeTab === "security" && (
                  <div
                    key="security"
                    className="pf-rise relative flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden rounded-3xl border border-white/12 bg-gradient-to-b from-[#101521] via-[#0c1019] to-[#0a0d14] shadow-[0_24px_60px_rgba(0,0,0,0.75)] backdrop-blur-xl"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"
                    />

                    <div className="pf-scroll flex min-h-0 flex-1 flex-col justify-between gap-4 overflow-y-auto p-4 sm:p-6">
                      <div>
                        <div className="relative flex items-start justify-between border-b border-white/[0.08] pb-3">
                          <div>
                            <h2 className="font-display text-lg font-bold text-white">
                              Password &amp; Account Security
                            </h2>
                            <p className="mt-0.5 text-xs text-[#8e96aa]">
                              Update your password to keep your account
                              protected.
                            </p>
                          </div>
                          <span className="hidden items-center gap-1.5 rounded-full border border-sky-400/20 bg-sky-500/10 px-3 py-1 text-[11px] font-medium text-sky-300 sm:inline-flex">
                            <Shield className="h-3 w-3" />
                            <span>Protected</span>
                          </span>
                        </div>

                        {isEmailUser ? (
                          <form
                            id="pf-pass-form"
                            onSubmit={handlePasswordChange}
                            className="relative mt-4 space-y-3.5"
                          >
                            <div>
                              <div className="mb-1.5 flex items-center justify-between">
                                <label className="text-xs font-medium text-zinc-300">
                                  Current Password
                                </label>
                                {user?.email && (
                                  <button
                                    type="button"
                                    onClick={handleSendReset}
                                    className="text-xs font-medium text-zinc-400 underline-offset-2 transition hover:text-white hover:underline"
                                  >
                                    Forgot password?
                                  </button>
                                )}
                              </div>
                              <div className="group relative">
                                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6e768a] transition-colors group-focus-within:text-white" />
                                <input
                                  type={showCurrentPass ? "text" : "password"}
                                  required
                                  value={currentPass}
                                  onChange={(e) =>
                                    setCurrentPass(e.target.value)
                                  }
                                  placeholder="Enter current password"
                                  className={`${fieldCls} pr-10 focus:border-sky-400/45 focus:bg-[#171d2c]`}
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setShowCurrentPass((prev) => !prev)
                                  }
                                  aria-label={
                                    showCurrentPass
                                      ? "Hide password"
                                      : "Show password"
                                  }
                                  className="absolute top-1/2 right-3 -translate-y-1/2 text-[#6e768a] transition hover:text-white"
                                >
                                  {showCurrentPass ? (
                                    <EyeOff className="h-4 w-4" />
                                  ) : (
                                    <Eye className="h-4 w-4" />
                                  )}
                                </button>
                              </div>
                            </div>

                            <div className="grid gap-3.5 sm:grid-cols-2">
                              <div>
                                <div className="mb-1.5 flex items-center justify-between">
                                  <label className="text-xs font-medium text-zinc-300">
                                    New Password
                                  </label>
                                  {newPass && (
                                    <span className="text-[10px] font-semibold text-zinc-300">
                                      {passwordStrength === 3
                                        ? "Strong"
                                        : passwordStrength === 2
                                          ? "Good"
                                          : "Weak"}
                                    </span>
                                  )}
                                </div>
                                <div className="group relative">
                                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6e768a] transition-colors group-focus-within:text-white" />
                                  <input
                                    type={showNewPass ? "text" : "password"}
                                    required
                                    minLength={6}
                                    value={newPass}
                                    onChange={(e) => setNewPass(e.target.value)}
                                    placeholder="At least 6 characters"
                                    className={`${fieldCls} pr-10 focus:border-sky-400/45 focus:bg-[#171d2c]`}
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setShowNewPass((prev) => !prev)
                                    }
                                    aria-label={
                                      showNewPass
                                        ? "Hide password"
                                        : "Show password"
                                    }
                                    className="absolute top-1/2 right-3 -translate-y-1/2 text-[#6e768a] transition hover:text-white"
                                  >
                                    {showNewPass ? (
                                      <EyeOff className="h-4 w-4" />
                                    ) : (
                                      <Eye className="h-4 w-4" />
                                    )}
                                  </button>
                                </div>
                              </div>

                              <div>
                                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                                  Confirm New Password
                                </label>
                                <div className="group relative">
                                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6e768a] transition-colors group-focus-within:text-white" />
                                  <input
                                    type={showConfirmPass ? "text" : "password"}
                                    required
                                    minLength={6}
                                    value={confirmPass}
                                    onChange={(e) =>
                                      setConfirmPass(e.target.value)
                                    }
                                    placeholder="Re-enter new password"
                                    className={`${fieldCls} pr-10 focus:border-sky-400/45 focus:bg-[#171d2c]`}
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setShowConfirmPass((prev) => !prev)
                                    }
                                    aria-label={
                                      showConfirmPass
                                        ? "Hide password"
                                        : "Show password"
                                    }
                                    className="absolute top-1/2 right-3 -translate-y-1/2 text-[#6e768a] transition hover:text-white"
                                  >
                                    {showConfirmPass ? (
                                      <EyeOff className="h-4 w-4" />
                                    ) : (
                                      <Eye className="h-4 w-4" />
                                    )}
                                  </button>
                                </div>
                              </div>
                            </div>

                            <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                              {[1, 2, 3].map((level) => (
                                <div
                                  key={level}
                                  className={`h-1 rounded-full transition-all duration-300 ${
                                    passwordStrength >= level
                                      ? "bg-white/80"
                                      : "bg-white/[0.07]"
                                  }`}
                                />
                              ))}
                            </div>

                            <ul className="grid gap-1.5 text-[11px] sm:grid-cols-3">
                              {[
                                { ok: newPass.length >= 6, t: "6+ characters" },
                                {
                                  ok: newPass.length >= 8,
                                  t: "8+ is stronger",
                                },
                                {
                                  ok: /[0-9!@#$%^&*]/.test(newPass),
                                  t: "A number or symbol",
                                },
                              ].map((r) => (
                                <li
                                  key={r.t}
                                  className={`flex items-center gap-1.5 transition ${
                                    r.ok ? "text-zinc-200" : "text-zinc-500"
                                  }`}
                                >
                                  {r.ok ? (
                                    <Check className="h-3 w-3" />
                                  ) : (
                                    <Circle className="h-3 w-3" />
                                  )}
                                  {r.t}
                                </li>
                              ))}
                            </ul>
                          </form>
                        ) : (
                          <div className="my-5 space-y-4 rounded-2xl border border-white/[0.08] bg-[#141926]/80 p-5 text-xs text-[#8e96aa] sm:text-sm">
                            <p className="leading-relaxed">
                              You signed in via{" "}
                              <span className="font-semibold text-white">
                                {user?.providerData?.[0]?.providerId ||
                                  "Social / OTP"}
                              </span>
                              . Password settings are managed directly through
                              your sign-in provider.
                            </p>
                            {user?.email && (
                              <button
                                type="button"
                                onClick={handleSendReset}
                                className="rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/10 active:scale-95"
                              >
                                Send Password Setup Email
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3 text-center sm:gap-2.5">
                        <div>
                          <p className="text-[10px] tracking-wider text-zinc-400 uppercase">
                            Sign-In Method
                          </p>
                          <p className="mt-0.5 truncate px-1 text-xs font-semibold text-white">
                            {isEmailUser
                              ? "Email & Password"
                              : user?.providerData?.[0]?.providerId ||
                                "Account"}
                          </p>
                        </div>
                        <div className="border-x border-white/[0.08]">
                          <p className="text-[10px] tracking-wider text-zinc-400 uppercase">
                            Status
                          </p>
                          <p className="mt-0.5 text-xs font-semibold text-emerald-400">
                            Active &amp; Verified
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] tracking-wider text-zinc-400 uppercase">
                            Member Since
                          </p>
                          <p className="mt-0.5 text-xs font-semibold text-sky-300">
                            {memberSince}
                          </p>
                        </div>
                      </div>
                    </div>

                    {isEmailUser && (
                      <div className="flex shrink-0 flex-col justify-between gap-3 border-t border-white/[0.08] bg-[#0a0d14]/80 px-4 py-3.5 sm:flex-row sm:items-center sm:px-6">
                        <p className="text-[11px] text-[#7a8296]">
                          Use 8+ characters with numbers for stronger security.
                        </p>
                        <button
                          type="submit"
                          form="pf-pass-form"
                          disabled={savingPass}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-7 py-2.5 text-xs font-bold tracking-wide text-zinc-950 shadow-[0_8px_24px_rgba(255,255,255,0.14)] transition-all duration-200 hover:bg-zinc-200 active:scale-[0.98] disabled:opacity-60 sm:w-auto sm:text-sm"
                        >
                          {savingPass ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <span>Update Password</span>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
