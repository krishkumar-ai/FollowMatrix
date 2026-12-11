"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

const CHROME_EXTENSION_URL =
  process.env.NEXT_PUBLIC_CHROME_EXTENSION_URL ||
  "https://chromewebstore.google.com/";

const INSTAGRAM_OFFICIAL_URL =
  "https://www.instagram.com/thefollowmatrix?evlk=NXBpYTZxdTdwOWtu";

const KRISH_GITHUB_URL = "https://github.com/krishkumar-ai";
const BHUMIKA_GITHUB_URL = "https://github.com/rajputbhumika";

const STARS = Array.from({ length: 42 }, (_, i) => ({
  left: `${((i * 41 + 9) % 96) + 2}%`,
  top: `${((i * 59 + 5) % 94) + 3}%`,
  size: (i % 3) + 1,
  opacity: 0.18 + ((i * 17) % 50) / 100,
}));

function useScrollReveal() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.16 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, visible };
}

export default function LandingExperience() {
  const [splashStage, setSplashStage] = useState<"active" | "fading" | "done">("active");
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [extNotice, setExtNotice] = useState(false);

  const freeReveal = useScrollReveal();
  const proReveal = useScrollReveal();
  const creatorsReveal = useScrollReveal();

  useEffect(() => {
    const t1 = setTimeout(() => setSplashStage("fading"), 1550);
    const t2 = setTimeout(() => setSplashStage("done"), 2250);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  function handleHeroMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 14, ry: x * 16 });
  }

  function handleExtensionClick(e: React.MouseEvent<HTMLAnchorElement>) {
    if (!process.env.NEXT_PUBLIC_CHROME_EXTENSION_URL) {
      e.preventDefault();
      setExtNotice(true);
      setTimeout(() => setExtNotice(false), 3800);
    }
  }

  return (
    <div className="relative min-h-screen bg-[#03040c] text-white overflow-x-hidden">
      {/* 3D Crazy Opening Splash Loader */}
      {splashStage !== "done" && (
        <div
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#03040c] transition-all duration-700 ${
            splashStage === "fading"
              ? "opacity-0 scale-110 pointer-events-none"
              : "opacity-100 scale-100"
          }`}
        >
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full bg-purple-600/20 blur-[120px]" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] h-[320px] rounded-full bg-pink-500/20 blur-[90px]" />
          </div>

          <div
            className="relative w-52 h-52 flex items-center justify-center"
            style={{ perspective: "900px", transformStyle: "preserve-3d" }}
          >
            <div
              className="absolute w-48 h-48 rounded-full border-2 border-fuchsia-500/70"
              style={{
                boxShadow:
                  "0 0 28px rgba(217,70,239,0.55), inset 0 0 24px rgba(56,189,248,0.3)",
                animation: "fmSplashRing1 2.4s linear infinite",
              }}
            />
            <div
              className="absolute w-36 h-36 rounded-full border-2 border-cyan-400/75"
              style={{
                boxShadow: "0 0 24px rgba(56,189,248,0.55)",
                animation: "fmSplashRing2 1.9s linear infinite",
              }}
            />
            <div
              className="absolute w-28 h-28 rounded-full border border-dashed border-amber-300/75"
              style={{
                animation: "fmSplashRing3 1.5s linear infinite",
              }}
            />
            <div className="relative z-10 w-16 h-16 rounded-2xl p-[2px] bg-gradient-to-br from-purple-400 via-pink-500 to-amber-300 shadow-[0_0_45px_rgba(192,132,252,0.8)]">
              <img
                src="/extension-icon.png"
                alt="FollowMatrix"
                className="w-full h-full rounded-[14px] object-cover"
              />
            </div>
          </div>

          <div className="mt-6 text-center relative z-10">
            <div className="text-2xl sm:text-3xl font-black tracking-[0.28em] bg-gradient-to-r from-white via-purple-300 to-amber-200 bg-clip-text text-transparent fm-animate-shimmer">
              FOLLOWMATRIX
            </div>
            <div className="mt-2 text-[11px] uppercase tracking-[0.35em] text-indigo-300/75">
              Initializing 3D Experience
            </div>
          </div>
        </div>
      )}

      {/* Ambient Starfield & Luxury Volumetric Glows */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {STARS.map((s, idx) => (
          <span
            key={idx}
            className="absolute rounded-full bg-indigo-100"
            style={{
              left: s.left,
              top: s.top,
              width: s.size,
              height: s.size,
              opacity: s.opacity,
            }}
          />
        ))}
        <div className="absolute -top-40 left-1/4 w-[620px] h-[420px] rounded-full bg-purple-700/20 blur-[140px]" />
        <div className="absolute top-[38%] -right-24 w-[500px] h-[460px] rounded-full bg-pink-600/15 blur-[140px]" />
        <div className="absolute bottom-0 left-10 w-[520px] h-[420px] rounded-full bg-sky-600/15 blur-[140px]" />
      </div>

      {/* Luxury Glass Navbar */}
      <nav className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#040612]/75 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-xl p-[1.5px] bg-gradient-to-br from-purple-400 via-pink-500 to-amber-300 shadow-[0_0_20px_rgba(168,85,247,0.45)]">
              <img
                src="/extension-icon.png"
                alt="FollowMatrix"
                className="w-full h-full rounded-[10px] object-cover"
              />
            </div>
            <span className="font-black tracking-[0.14em] text-sm sm:text-base bg-gradient-to-r from-white via-purple-200 to-amber-200 bg-clip-text text-transparent">
              FOLLOWMATRIX
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-7 text-xs font-medium text-indigo-100/75">
            <a href="#free" className="hover:text-white transition">
              Free Edition
            </a>
            <a href="#pro" className="hover:text-white transition">
              Pro Edition
            </a>
            <a href="#creators" className="hover:text-white transition">
              Creators
            </a>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/dashboard"
              className="px-3.5 py-2 rounded-xl border border-white/15 bg-white/[0.04] text-xs font-semibold text-indigo-100 hover:bg-white/10 transition"
            >
              Dashboard
            </Link>
            <a
              href={CHROME_EXTENSION_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleExtensionClick}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#833ab4] via-[#e1306c] to-[#fcb045] text-xs font-bold text-white shadow-[0_0_25px_rgba(225,48,108,0.45)] hover:brightness-110 transition"
            >
              <ChromeGlyph className="w-3.5 h-3.5" />
              <span>Add to Chrome</span>
            </a>
          </div>
        </div>
      </nav>

      {/* Extension Store Coming-Soon Toast (shown only until NEXT_PUBLIC_CHROME_EXTENSION_URL is set) */}
      {extNotice && (
        <div className="fixed bottom-6 right-6 z-50 max-w-xs rounded-2xl border border-purple-400/40 bg-[#0b0e24]/95 px-4 py-3 text-xs text-indigo-100 shadow-[0_0_35px_rgba(139,92,246,0.45)] backdrop-blur-xl">
          <div className="font-bold text-white mb-0.5">Chrome Web Store Link Ready Soon</div>
          Extension publish hote hi ye button seedha Chrome Web Store add page par redirect karega!
        </div>
      )}

      {/* HERO SECTION — Crazy Interactive 3D Dual-Icon Stage */}
      <section className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 pt-14 pb-24 lg:pt-20 lg:pb-32">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Hero Copy */}
          <div className="lg:col-span-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-purple-400/30 bg-purple-500/10 text-[11px] font-semibold tracking-wide text-purple-200 mb-6 backdrop-blur-md">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_10px_#4ade80]" />
              100% Browser-Local · Zero Password · Luxury 3D Analytics
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.06]">
              <span className="bg-gradient-to-b from-white via-white to-indigo-200/80 bg-clip-text text-transparent">
                Master Your Instagram
              </span>{" "}
              <span className="bg-gradient-to-r from-[#a855f7] via-[#ec4899] to-[#fbbf24] bg-clip-text text-transparent fm-animate-shimmer">
                In Pure 3D.
              </span>
            </h1>

            <p className="mt-5 text-sm sm:text-base text-indigo-100/70 max-w-xl mx-auto lg:mx-0 leading-relaxed">
              Instantly uncover who doesn&apos;t follow you back, who you don&apos;t follow back,
              and track real-time reciprocity inside a sleek Chrome Extension &amp; Cosmic 3D Dashboard.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-3.5">
              <a
                href={CHROME_EXTENSION_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleExtensionClick}
                className="group relative inline-flex items-center gap-2.5 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-[#833ab4] via-[#e1306c] to-[#fcb045] font-bold text-sm text-white shadow-[0_10px_40px_rgba(225,48,108,0.45)] hover:scale-[1.02] transition"
              >
                <ChromeGlyph className="w-4 h-4" />
                <span>Add Extension to Chrome — Free</span>
              </a>

              <Link
                href="/dashboard"
                prefetch={true}
                className="px-6 py-3.5 rounded-2xl border border-white/15 bg-white/[0.04] text-sm font-semibold text-white hover:bg-white/10 backdrop-blur-md transition"
              >
                Open Interactive Dashboard →
              </Link>
            </div>
          </div>

          {/* Right Crazy 3D Interactive Stage (Instagram Icon + Extension Icon) */}
          <div
            className="lg:col-span-6 relative h-[370px] sm:h-[420px] flex items-center justify-center rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.04] to-transparent backdrop-blur-sm overflow-hidden"
            onMouseMove={handleHeroMouseMove}
            onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
            style={{ perspective: "1200px" }}
          >
            <div
              className="relative w-full h-full flex items-center justify-center transition-transform duration-300 ease-out"
              style={{
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                transformStyle: "preserve-3d",
              }}
            >
              {/* 3D Rotating Gyroscopic Orbits */}
              <div
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
                style={{ transformStyle: "preserve-3d" }}
              >
                <div
                  className="absolute w-[310px] h-[310px] sm:w-[360px] sm:h-[360px] rounded-full border border-fuchsia-500/45"
                  style={{
                    boxShadow:
                      "0 0 28px rgba(236,72,153,0.3), inset 0 0 24px rgba(56,189,248,0.22)",
                    animation: "fmSplashRing1 16s linear infinite",
                  }}
                >
                  <span
                    className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full"
                    style={{
                      background: "radial-gradient(circle at 30% 30%, #fbcfe8, #f43f5e, #881337)",
                      boxShadow: "0 0 18px rgba(244,63,94,0.95)",
                    }}
                  />
                </div>
                <div
                  className="absolute w-[235px] h-[235px] sm:w-[275px] sm:h-[275px] rounded-full border border-sky-400/50"
                  style={{
                    boxShadow: "0 0 20px rgba(56,189,248,0.28)",
                    animation: "fmSplashRing2 12s linear infinite",
                  }}
                >
                  <span
                    className="absolute top-1/2 -right-2 -translate-y-1/2 w-3.5 h-3.5 rounded-full"
                    style={{
                      background: "radial-gradient(circle at 30% 30%, #bbf7d0, #22c55e, #064e3b)",
                      boxShadow: "0 0 16px rgba(34,197,94,0.95)",
                    }}
                  />
                </div>
                <div
                  className="absolute w-[170px] h-[170px] sm:w-[195px] sm:h-[195px] rounded-full border border-dashed border-amber-300/45"
                  style={{ animation: "fmSplashRing3 9s linear infinite" }}
                />
              </div>

              {/* Glowing Energy Bridge between Instagram & Extension Icon */}
              <div
                className="absolute w-44 h-[2px] bg-gradient-to-r from-[#e1306c] via-purple-400 to-[#fbbf24] blur-[1px]"
                style={{ animation: "fmPulseBeam 3s ease-in-out infinite" }}
              />

              {/* Dual 3D Icons Container */}
              <div className="relative z-10 flex items-center gap-10 sm:gap-14">
                {/* 3D Glossy Instagram Icon */}
                <div
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-[28px] p-[3px]"
                  style={{
                    animation: "fmFloatSlow 4.8s ease-in-out infinite",
                    background:
                      "linear-gradient(135deg, #4f5bd5 0%, #962fbf 34%, #d62976 64%, #fa7e1e 86%, #feda75 100%)",
                    boxShadow:
                      "0 20px 50px rgba(214,41,118,0.55), 0 0 60px rgba(139,92,246,0.4), inset 0 2px 8px rgba(255,255,255,0.5)",
                  }}
                >
                  <div className="w-full h-full rounded-[25px] flex items-center justify-center relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-white/30 via-transparent to-black/25" />
                    <InstagramGlyph className="w-14 h-14 sm:w-16 sm:h-16 text-white drop-shadow-md" />
                  </div>
                </div>

                {/* 3D FollowMatrix Extension Icon Prism */}
                <div
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-[28px] p-[3px]"
                  style={{
                    animation: "fmFloatReverse 5.2s ease-in-out infinite",
                    background:
                      "linear-gradient(135deg, #a855f7 0%, #ec4899 50%, #fbbf24 100%)",
                    boxShadow:
                      "0 20px 50px rgba(168,85,247,0.55), 0 0 60px rgba(251,191,36,0.32), inset 0 2px 8px rgba(255,255,255,0.45)",
                  }}
                >
                  <div className="w-full h-full rounded-[25px] bg-[#090b1b] p-1.5 flex items-center justify-center overflow-hidden">
                    <img
                      src="/extension-icon.png"
                      alt="FollowMatrix Chrome Extension"
                      className="w-full h-full rounded-[20px] object-cover"
                    />
                  </div>
                </div>
              </div>

              {/* Floating 3D Status Pills */}
              <div className="absolute top-5 left-5 px-3 py-1.5 rounded-full border border-emerald-400/35 bg-emerald-950/60 backdrop-blur-md text-[11px] font-semibold text-emerald-300 shadow-[0_0_20px_rgba(34,197,94,0.2)]">
                ✦ Mutuals Synced
              </div>
              <div className="absolute bottom-5 right-5 px-3 py-1.5 rounded-full border border-rose-400/35 bg-rose-950/60 backdrop-blur-md text-[11px] font-semibold text-rose-300 shadow-[0_0_20px_rgba(244,63,94,0.2)]">
                × Unfollowers Detected
              </div>
            </div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="mt-14 flex flex-col items-center justify-center text-xs text-indigo-300/60 gap-1.5">
          <span className="uppercase tracking-[0.28em] text-[10px]">Scroll to Explore</span>
          <a
            href="#free"
            className="w-7 h-11 rounded-full border border-white/20 flex items-start justify-center p-1.5 hover:border-purple-400/60 transition"
            aria-label="Scroll to Free Version"
          >
            <span className="w-1.5 h-2.5 rounded-full bg-purple-400 animate-bounce" />
          </a>
        </div>
      </section>

      {/* 1ST SCROLL — FREE VERSION */}
      <section id="free" className="relative z-10 max-w-5xl mx-auto px-5 sm:px-8 py-20">
        <div
          ref={freeReveal.ref}
          className={`fm-reveal ${freeReveal.visible ? "fm-visible" : ""}`}
        >
          <div className="relative rounded-3xl border border-emerald-400/25 bg-gradient-to-br from-[#08131a]/90 via-[#070a18]/90 to-[#040610]/95 p-8 sm:p-12 shadow-[0_25px_80px_rgba(16,185,129,0.12)] backdrop-blur-xl overflow-hidden">
            <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-emerald-500/15 blur-[90px]" />

            <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-[0.25em] text-emerald-400">
                  01 · Free Edition
                </div>
                <h2 className="text-3xl sm:text-4xl font-black mt-1.5 tracking-tight">
                  Start Free. Zero Friction.
                </h2>
              </div>
              <span className="px-4 py-1.5 rounded-full text-sm font-extrabold bg-emerald-500/15 text-emerald-300 border border-emerald-400/35">
                ₹0 / month
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-indigo-100/85">
              {[
                "Full follower & following comparison lists",
                "Unified cross-section global search bar",
                "5 instant scans every month",
                "Clean visual follower vs following bar graph",
                "1 Instagram account profile support",
                "100% browser-local — password never leaves Chrome",
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3.5"
                >
                  <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center text-xs font-bold shrink-0">
                    ✓
                  </span>
                  <span>{item}</span>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href={CHROME_EXTENSION_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleExtensionClick}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-500/20 border border-emerald-400/45 text-emerald-200 font-bold text-sm hover:bg-emerald-500/30 transition"
              >
                <ChromeGlyph className="w-4 h-4" />
                <span>Add Free Extension</span>
              </a>
              <Link
                href="/dashboard"
                className="px-5 py-3 rounded-2xl border border-white/15 text-sm font-semibold text-indigo-100 hover:bg-white/10 transition"
              >
                Try Web Preview →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2ND SCROLL — PRO VERSION */}
      <section id="pro" className="relative z-10 max-w-5xl mx-auto px-5 sm:px-8 py-20">
        <div
          ref={proReveal.ref}
          className={`fm-reveal ${proReveal.visible ? "fm-visible" : ""}`}
        >
          <div className="relative rounded-3xl border border-amber-400/40 bg-gradient-to-br from-[#190d24]/95 via-[#0b0a1c]/95 to-[#180d14]/95 p-8 sm:p-12 shadow-[0_25px_90px_rgba(236,72,153,0.18)] backdrop-blur-xl overflow-hidden">
            <div className="pointer-events-none absolute -top-24 -left-16 w-80 h-80 rounded-full bg-amber-500/15 blur-[100px]" />
            <div className="pointer-events-none absolute -bottom-24 -right-16 w-80 h-80 rounded-full bg-fuchsia-600/20 blur-[100px]" />

            <div className="flex flex-wrap items-center justify-between gap-4 mb-8 relative z-10">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-[0.25em] text-amber-300">
                  02 · Pro Edition
                </div>
                <h2 className="text-3xl sm:text-4xl font-black mt-1.5 tracking-tight">
                  Unleash Full 3D Cosmic Power.
                </h2>
              </div>
              <span className="px-4 py-1.5 rounded-full text-sm font-extrabold bg-gradient-to-r from-amber-500/25 to-rose-500/25 text-amber-200 border border-amber-400/45">
                Starts at ₹9
              </span>
            </div>

            {/* Pricing Tiers */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8 relative z-10">
              {[
                { label: "1 Week", price: "₹9", tag: "" },
                { label: "1 Month", price: "₹29", tag: "Popular", highlight: true },
                { label: "3 Months", price: "₹79", tag: "" },
                { label: "6 Months", price: "₹149", tag: "Best Value", emerald: true },
              ].map((tier) => (
                <div
                  key={tier.label}
                  className={`rounded-2xl p-4 border backdrop-blur-md transition hover:-translate-y-1 ${
                    tier.highlight
                      ? "border-amber-400/55 bg-amber-500/15 shadow-[0_0_25px_rgba(245,158,11,0.2)]"
                      : tier.emerald
                        ? "border-emerald-400/45 bg-emerald-500/10"
                        : "border-white/15 bg-black/35"
                  }`}
                >
                  <div className="text-xs text-indigo-200/80 font-semibold">{tier.label}</div>
                  <div className="text-2xl font-black text-white mt-1">{tier.price}</div>
                  {tier.tag && (
                    <div
                      className={`mt-1.5 text-[10px] font-bold uppercase tracking-wider ${
                        tier.emerald ? "text-emerald-300" : "text-amber-300"
                      }`}
                    >
                      ✦ {tier.tag}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-sm text-indigo-100/90 relative z-10">
              {[
                "Unlimited monthly Instagram scans",
                "Animated 3D Cosmic Orbit, Distribution & Trends",
                "Previous scan history & new unfollowers diff",
                "Pastel Follow Matrix PDF analytics reports",
                "Multiple Instagram account profiles",
                "5 luxury dashboard themes + priority updates",
              ].map((feat) => (
                <div
                  key={feat}
                  className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3"
                >
                  <span className="text-amber-300 font-bold">✦</span>
                  <span>{feat}</span>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3.5 relative z-10">
              <Link
                href="/dashboard"
                className="px-7 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-rose-500 to-purple-600 text-sm font-extrabold text-white shadow-[0_12px_36px_rgba(244,63,94,0.4)] hover:brightness-110 transition"
              >
                Preview Pro Dashboard →
              </Link>
              <a
                href={CHROME_EXTENSION_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleExtensionClick}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl border border-white/15 bg-white/[0.05] text-sm font-semibold text-white hover:bg-white/10 transition"
              >
                <ChromeGlyph className="w-4 h-4" />
                <span>Get Chrome Extension</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 3RD SCROLL — MADE BY KRISH KUMAR & BHUMIKA RAJPUT */}
      <section id="creators" className="relative z-10 max-w-5xl mx-auto px-5 sm:px-8 py-20">
        <div
          ref={creatorsReveal.ref}
          className={`fm-reveal ${creatorsReveal.visible ? "fm-visible" : ""}`}
        >
          <div className="rounded-3xl border border-purple-500/30 bg-gradient-to-b from-[#0b0d22]/90 to-[#050714]/95 p-8 sm:p-12 text-center shadow-[0_25px_80px_rgba(124,58,237,0.18)] backdrop-blur-xl">
            <div className="text-[11px] font-bold uppercase tracking-[0.28em] text-purple-300">
              03 · Crafted With Precision
            </div>
            <h2 className="text-3xl sm:text-4xl font-black mt-2 tracking-tight">
              Made by{" "}
              <span className="bg-gradient-to-r from-purple-300 via-pink-300 to-amber-200 bg-clip-text text-transparent">
                Krish Kumar
              </span>{" "}
              &amp;{" "}
              <span className="bg-gradient-to-r from-sky-300 via-purple-300 to-pink-300 bg-clip-text text-transparent">
                Bhumika Rajput
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-indigo-200/70 max-w-lg mx-auto mt-2.5">
              Engineered for privacy, speed, and an unforgettable 3D Instagram analytics experience.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-9 max-w-2xl mx-auto">
              {/* Krish Kumar */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 flex items-center justify-between gap-4 hover:border-purple-400/40 transition">
                <div className="text-left">
                  <div className="text-base font-extrabold text-white">Krish Kumar</div>
                  <div className="text-xs text-indigo-200/65 mt-0.5">Creator &amp; Developer</div>
                </div>
                <a
                  href={KRISH_GITHUB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Krish Kumar GitHub"
                  title="Krish Kumar on GitHub"
                  className="w-11 h-11 rounded-xl border border-white/15 bg-white/[0.06] flex items-center justify-center text-white hover:bg-purple-500/25 hover:border-purple-400/60 hover:scale-105 transition"
                >
                  <GitHubGlyph className="w-5 h-5" />
                </a>
              </div>

              {/* Bhumika Rajput */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 flex items-center justify-between gap-4 hover:border-pink-400/40 transition">
                <div className="text-left">
                  <div className="text-base font-extrabold text-white">Bhumika Rajput</div>
                  <div className="text-xs text-indigo-200/65 mt-0.5">Co-Creator &amp; Developer</div>
                </div>
                <a
                  href={BHUMIKA_GITHUB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Bhumika Rajput GitHub"
                  title="Bhumika Rajput on GitHub"
                  className="w-11 h-11 rounded-xl border border-white/15 bg-white/[0.06] flex items-center justify-center text-white hover:bg-pink-500/25 hover:border-pink-400/60 hover:scale-105 transition"
                >
                  <GitHubGlyph className="w-5 h-5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LUXURY FOOTER WITH OFFICIAL INSTAGRAM ICON */}
      <footer className="relative z-10 border-t border-white/10 bg-[#03040b]/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/extension-icon.png"
              alt="FollowMatrix"
              className="w-7 h-7 rounded-lg object-cover"
            />
            <span className="text-xs text-indigo-200/65">
              FOLLOWMATRIX — No Instagram password ever leaves your browser
            </span>
          </div>

          <div className="flex items-center gap-4">
            <a
              href={INSTAGRAM_OFFICIAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="FollowMatrix Official Instagram"
              title="Follow us on Instagram"
              className="w-10 h-10 rounded-xl p-[1.5px] bg-gradient-to-br from-[#833ab4] via-[#fd1d1d] to-[#fcb045] shadow-[0_0_20px_rgba(225,48,108,0.4)] hover:scale-110 transition flex items-center justify-center"
            >
              <span className="w-full h-full rounded-[10px] bg-[#070917]/85 flex items-center justify-center text-white hover:bg-transparent transition">
                <InstagramGlyph className="w-5 h-5" />
              </span>
            </a>

            <Link
              href="/privacy"
              className="text-xs text-indigo-200/70 hover:text-white underline underline-offset-4 transition"
            >
              Privacy Policy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function InstagramGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" className={className}>
      <rect x="11" y="11" width="42" height="42" rx="13" strokeWidth="4.6" />
      <circle cx="32" cy="32" r="10.5" strokeWidth="4.6" />
      <circle cx="45" cy="19" r="2.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

function GitHubGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  );
}

function ChromeGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <circle cx="12" cy="12" r="9.5" />
      <circle cx="12" cy="12" r="3.6" />
      <path d="M12 8.4h8.2M8.9 13.8L4.8 6.7M15.1 13.8l-4.1 7.1" />
    </svg>
  );
}
