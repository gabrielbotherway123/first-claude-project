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

// Session-scoped so an in-progress booking survives going back a step, but a new
// visit (and anything after a completed booking) starts from a clean slate.
const DRAFT_KEY = "mx:welcome";

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

/**
 * SCREEN 1 — the welcome. A full-viewport cinematic scene asking only two things:
 * where they're going and how long. One amber action, embedded in the photo,
 * continues to the details screen.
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

  // Restore an in-progress selection (session only).
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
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
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ destination, from, to }));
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
              "linear-gradient(to top, rgba(6,18,22,0.96) 0%, rgba(7,20,24,0.72) 32%, rgba(9,24,29,0.3) 62%, rgba(9,24,29,0.08) 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{ background: "radial-gradient(130% 95% at 10% 100%, rgba(4,13,16,0.6) 0%, transparent 56%)" }}
        />
      </div>

      {/* ── Welcome — fills the viewport top-to-bottom ── */}
      <section className="relative z-10 -mt-[4.75rem] min-h-[100svh] flex flex-col px-5 sm:px-10 lg:px-16 pt-[4.75rem] pb-[6vh]">
        {/* Upper zone: the giant headline grows to fill the space the nav left. */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={leaving ? { opacity: 0, y: -16 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1], delay: leaving ? 0 : 0.1 }}
          className="flex-1 flex flex-col justify-center"
        >
          <p className="text-[clamp(0.7rem,0.9vw,0.95rem)] uppercase tracking-[0.32em] text-white/55 mb-[clamp(0.75rem,1.6vw,1.6rem)]">
            {greeting()}{firstName ? `, ${firstName}` : ""}
          </p>
          <h1 className="font-display text-white leading-[0.9] text-[clamp(3.25rem,11vw,11rem)] max-w-[14ch]">
            Where to?
          </h1>
        </motion.div>

        {/* Lower zone: the two inputs + one embedded action. */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={leaving ? { opacity: 0, y: -10 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1], delay: leaving ? 0 : 0.28 }}
          className="w-full max-w-3xl"
        >
          <div className="hero-search rounded-[1.4rem] p-2 flex flex-col sm:flex-row sm:items-center bg-[rgba(7,19,23,0.52)] backdrop-blur-2xl border border-white/12 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)]">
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
              className="hero-cta shrink-0 m-2 sm:m-1.5 rounded-xl text-[#1b1206] h-[3.4rem] px-7 flex items-center justify-center gap-2 font-semibold text-[1.02rem]"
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
