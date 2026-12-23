"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { AirportSearch } from "@/components/airport-search";
import { DateRangePicker } from "@/components/date-range-picker";
import { extractIata } from "@/lib/airports";
import { HERO_BLUR } from "@/lib/hero-blur";
import type { UserProfile } from "@/lib/types";

// Welcome remembers only what it asks for; the rest of the trip is remembered
// separately on the details screen. (Internal key — left untouched.)
const DRAFT_KEY = "atlas:heroSearch";

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

/**
 * SCREEN 1 — the welcome. The Tokyo-at-dusk scene, the mark, and only two quiet
 * inputs: where they're going and how long. One amber action, embedded in the
 * photo, continues to the details screen (which already holds everything else).
 */
export function LandingHero({ profile }: { profile: UserProfile }) {
  const router = useRouter();

  const [destination, setDestination] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [error, setError] = useState("");
  const [leaving, setLeaving] = useState(false);

  const hydrated = useRef(false);
  const firstName = profile.name?.trim().split(" ")[0] || "";

  // Restore the traveller's previous where/when.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s.destination) setDestination(s.destination);
        if (s.from) setFrom(s.from);
        if (s.to) setTo(s.to);
      }
    } catch {
      /* ignore */
    }
    hydrated.current = true;
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ destination, from, to }));
    } catch {
      /* ignore */
    }
  }, [destination, from, to]);

  function cont() {
    if (!extractIata(destination)) return setError("Choose a destination from the suggestions.");
    if (!from || !to) return setError("Choose your dates.");
    setError("");
    setLeaving(true);
    const params = new URLSearchParams({ dest: destination, from, to });
    // A beat so the transition feels deliberate, then on to the details.
    setTimeout(() => router.push(`/plan?${params.toString()}`), 420);
  }

  return (
    <div className="relative">
      {/* ── Full-bleed cinematic photograph + gradient + vignette ── */}
      <div className="fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div className="absolute inset-0 hero-drift">
          <Image
            src="/hero-tokyo.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            placeholder="blur"
            blurDataURL={HERO_BLUR}
            className="object-cover object-center"
          />
        </div>
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to top, rgba(6,18,22,0.97) 0%, rgba(7,20,24,0.8) 26%, rgba(9,24,29,0.36) 56%, rgba(9,24,29,0.05) 100%)",
          }}
        />
        {/* A touch more weight at lower-left, where the words sit. */}
        <div
          className="absolute inset-0"
          style={{ background: "radial-gradient(120% 90% at 12% 100%, rgba(4,13,16,0.6) 0%, transparent 55%)" }}
        />
      </div>

      {/* ── Welcome: lower-left, asymmetric — arriving somewhere, not a form ── */}
      <section className="relative z-10 -mt-[4.75rem] min-h-[100svh] flex flex-col justify-end items-start px-5 sm:px-10 lg:px-20 pb-[11vh] sm:pb-[15vh] pt-28">
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={leaving ? { opacity: 0, y: -14 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: leaving ? 0 : 0.15 }}
          className="w-full max-w-2xl"
        >
          <p className="text-[0.7rem] sm:text-xs uppercase tracking-[0.3em] text-white/55 mb-4 sm:mb-5">
            {greeting()}{firstName ? `, ${firstName}` : ""}
          </p>
          <h1 className="font-display text-white text-[2.9rem] leading-[0.98] sm:text-6xl lg:text-7xl mb-7 sm:mb-9">
            Where to?
          </h1>

          {/* Two inputs + one embedded action. */}
          <div className="hero-search rounded-2xl p-1.5 flex flex-col sm:flex-row sm:items-center bg-[rgba(7,19,23,0.52)] backdrop-blur-2xl border border-white/12 shadow-[0_24px_70px_-30px_rgba(0,0,0,0.9)]">
            <div className="flex-1 min-w-0">
              <AirportSearch label="Where to" value={destination} onChange={setDestination} />
            </div>
            <div className="flex-1 min-w-0 border-t sm:border-t-0 sm:border-l border-white/10">
              <DateRangePicker
                from={from}
                to={to}
                onChange={(f, t) => {
                  setFrom(f);
                  setTo(t);
                }}
              />
            </div>
            <button
              type="button"
              onClick={cont}
              aria-label="Continue"
              className="hero-cta shrink-0 m-1.5 sm:m-1 rounded-xl text-[var(--accent-contrast)] h-12 sm:h-[3.1rem] px-6 flex items-center justify-center gap-2 font-semibold"
            >
              <span>Continue</span>
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
          </div>

          <AnimatePresence>
            {error && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-sm text-[#f3b0a0] mt-4"
              >
                {error}
              </motion.p>
            )}
          </AnimatePresence>
        </motion.div>
      </section>
    </div>
  );
}
