import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";

export default function SelectDropdown({
  label = null,
  value,
  options = [],
  onChange,
  align = "left",
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const [focusedIdx, setFocusedIdx] = useState(-1);
  const wrapperRef = useRef(null);

  useEffect(() => {
    const onOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const selectedOption =
    options.find((o) => String(o.value) === String(value)) || options[0];

  const handleTriggerKeyDown = (e) => {
    if (
      !open &&
      (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ")
    ) {
      e.preventDefault();
      const idx = options.findIndex((o) => String(o.value) === String(value));
      setFocusedIdx(idx >= 0 ? idx : 0);
      setOpen(true);
      return;
    }
    if (!open) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setFocusedIdx((i) => (i + 1) % options.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setFocusedIdx((i) => (i <= 0 ? options.length - 1 : i - 1));
    } else if (e.key === "Enter" && focusedIdx >= 0 && options[focusedIdx]) {
      e.preventDefault();
      onChange(options[focusedIdx].value);
      setOpen(false);
    }
  };

  return (
    <div ref={wrapperRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={() => {
          const idx = options.findIndex(
            (o) => String(o.value) === String(value),
          );
          setFocusedIdx(idx >= 0 ? idx : 0);
          setOpen((o) => !o);
        }}
        onKeyDown={handleTriggerKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="inline-flex w-full items-center justify-between gap-2.5 rounded-xl border border-white/12 bg-[#14151a] px-3.5 py-2 text-xs font-medium text-[#e4e6eb] transition hover:border-white/25 hover:bg-[#1b1d24]"
      >
        <span className="flex items-center gap-1.5 truncate">
          {label && <span className="text-[#8e94a4]">{label}:</span>}
          <span className="font-semibold text-[#f4f5f7]">
            {selectedOption?.label ?? value}
          </span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[#8e94a4] transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={`animate-dropdown-in absolute top-full z-40 mt-2 max-h-64 min-w-[190px] overflow-y-auto rounded-xl border border-white/14 bg-[#181920]/98 p-1.5 shadow-[0_24px_60px_-10px_rgba(0,0,0,0.95)] backdrop-blur-2xl ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          {options.map((opt, idx) => {
            const active = String(opt.value) === String(value);
            const highlighted = idx === focusedIdx;
            return (
              <button
                key={String(opt.value)}
                type="button"
                role="option"
                aria-selected={active}
                onMouseEnter={() => setFocusedIdx(idx)}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-xs transition ${
                  active
                    ? "bg-[#2563eb] font-semibold text-white"
                    : highlighted
                      ? "bg-white/10 text-[#f4f5f7]"
                      : "text-[#c7cbd4] hover:bg-white/[0.08] hover:text-[#f4f5f7]"
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {active && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
