// Hint.jsx — accessible tooltip that triggers on desktop hover AND mobile tap.
// Wraps any trigger node; shows a small bubble on hover/focus/click and hides on
// leave/blur/outside-tap. Keeps the native `title` too as a final fallback.
import React, { useState, useRef, useEffect } from "react";

export default function Hint({ label, children, className = "" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", onDoc);
    return () => document.removeEventListener("pointerdown", onDoc);
  }, [open]);

  return (
    <span ref={ref} className={`relative inline-flex ${className}`}>
      <span
        role="button"
        tabIndex={0}
        title={label}
        aria-label={label}
        className="inline-flex cursor-help items-center"
        onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
      >
        {children}
      </span>
      {open && (
        <span
          role="tooltip"
          className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1.5 w-max max-w-[230px] -translate-x-1/2 whitespace-normal rounded-md bg-slate-800 px-2 py-1 text-[11px] font-medium leading-snug text-white shadow-lg"
        >
          {label}
        </span>
      )}
    </span>
  );
}
