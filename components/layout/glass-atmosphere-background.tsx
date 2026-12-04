"use client";

import React from "react";

/**
 * Ambient liquid-glass atmosphere layer tailored for VYBE's frosted UI cards.
 * Uses pure CSS radial washes, drifting pastel/aurora orbs, subtle caustic
 * rings, and a micro-dot architectural veil with full Light & Dark calibration
 * and `prefers-reduced-motion` support.
 */
export function GlassAtmosphereBackground() {
  return (
    <div
      className="fixed inset-0 -z-10 pointer-events-none select-none overflow-hidden transition-colors duration-500 bg-[#F6F4FB] dark:bg-[#07080F]"
      aria-hidden="true"
    >
      {/* Multi-stop ambient canvas wash */}
      <div
        className="absolute inset-0 opacity-100 dark:opacity-0 transition-opacity duration-500"
        style={{
          background: [
            "radial-gradient(62% 52% at 12% 8%, rgba(250, 216, 198, 0.72) 0%, transparent 65%)",
            "radial-gradient(58% 48% at 88% 14%, rgba(217, 201, 245, 0.68) 0%, transparent 62%)",
            "radial-gradient(55% 46% at 52% 48%, rgba(246, 201, 221, 0.42) 0%, transparent 68%)",
            "radial-gradient(50% 45% at 18% 88%, rgba(186, 230, 253, 0.52) 0%, transparent 62%)",
            "radial-gradient(46% 42% at 84% 86%, rgba(211, 229, 122, 0.34) 0%, transparent 60%)",
            "linear-gradient(165deg, #FDFBFA 0%, #F5F3FB 48%, #EFF2FA 100%)",
          ].join(", "),
        }}
      />
      <div
        className="absolute inset-0 opacity-0 dark:opacity-100 transition-opacity duration-500"
        style={{
          background: [
            "radial-gradient(58% 48% at 14% 10%, rgba(124, 58, 237, 0.24) 0%, transparent 64%)",
            "radial-gradient(54% 46% at 86% 16%, rgba(219, 39, 119, 0.16) 0%, transparent 62%)",
            "radial-gradient(52% 48% at 48% 52%, rgba(56, 189, 248, 0.11) 0%, transparent 66%)",
            "radial-gradient(48% 44% at 16% 86%, rgba(99, 102, 241, 0.18) 0%, transparent 62%)",
            "radial-gradient(42% 38% at 82% 84%, rgba(163, 230, 53, 0.08) 0%, transparent 58%)",
            "linear-gradient(165deg, #07080F 0%, #0A0C16 52%, #06070D 100%)",
          ].join(", "),
        }}
      />

      {/* Slowly drifting luminous orbs for real backdrop-filter color refraction */}
      <div
        className="absolute -top-28 -left-24 w-[460px] h-[460px] rounded-full blur-[95px] opacity-65 dark:opacity-25 motion-reduce:animate-none"
        style={{
          background:
            "radial-gradient(circle, #FAD8C6 0%, #F6C9DD 55%, transparent 75%)",
          animation: "drift-1 22s ease-in-out infinite alternate",
        }}
      />
      <div
        className="absolute top-[14%] -right-24 w-[520px] h-[520px] rounded-full blur-[105px] opacity-60 dark:opacity-28 motion-reduce:animate-none"
        style={{
          background:
            "radial-gradient(circle, #D9C9F5 0%, #A78BFA 52%, transparent 76%)",
          animation: "drift-2 26s ease-in-out infinite alternate",
        }}
      />
      <div
        className="absolute -bottom-32 left-[14%] w-[480px] h-[480px] rounded-full blur-[100px] opacity-55 dark:opacity-20 motion-reduce:animate-none"
        style={{
          background:
            "radial-gradient(circle, #BAE6FD 0%, #D3E57A 58%, transparent 78%)",
          animation: "drift-3 24s ease-in-out infinite alternate",
        }}
      />

      {/* Prismatic diagonal sheen & floating frosted lens accents */}
      <div
        className="absolute inset-0 opacity-60 dark:opacity-35"
        style={{
          background:
            "linear-gradient(122deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0) 38%, rgba(217,201,245,0.16) 66%, rgba(255,255,255,0) 100%)",
        }}
      />

      {/* Subtle architectural glass caustic rings */}
      <div className="absolute -top-[18vw] right-[12%] w-[44vw] h-[44vw] max-w-[640px] max-h-[640px] rounded-full border border-white/55 dark:border-white/[0.06] bg-white/[0.12] dark:bg-white/[0.015] backdrop-blur-[2px]" />
      <div className="absolute -bottom-[22vw] -left-[8vw] w-[48vw] h-[48vw] max-w-[680px] max-h-[680px] rounded-full border border-white/45 dark:border-white/[0.05] bg-white/[0.08] dark:bg-white/[0.012]" />

      {/* Micro-dot grid veil for tactile glass clarity */}
      <div
        className="absolute inset-0 opacity-[0.22] dark:opacity-[0.14]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(120, 113, 148, 0.24) 1px, transparent 1px)",
          backgroundSize: "26px 26px",
        }}
      />
    </div>
  );
}
