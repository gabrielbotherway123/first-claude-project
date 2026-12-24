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
 * SCREEN 1 — the welcome. The question and its two answers are written straight
 * onto a full-bleed photograph as one continuous block: no cards, no boxes. The
 * fields sit mid-screen so the airport list and calendar open into clear space.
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
    if (!extractIata(destination)) return setError("Pick a destination from the list.");
    if (!from || !to) return setError("Choose your dates.");
    setError("");
    setLeaving(true);
    const params = new URLSearchParams({ dest: destination, from, to });
    setTimeout(() => router.push(`/plan?${params.toString()}`), 420);
  }

  return (
    <div className="relative">
      {/* ── Full-bleed cinematic photograph + legibility scrim ── */}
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
        {/* Darken left + bottom where the text lives, leave the skyline breathing. */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(105deg, rgba(5,15,18,0.86) 0%, rgba(6,18,22,0.6) 38%, rgba(8,22,26,0.18) 70%, rgba(8,22,26,0.05) 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to top, rgba(5,15,18,0.8) 0%, rgba(6,18,22,0.2) 34%, transparent 60%)",
          }}
        />
      </div>

      {/* ── Welcome — editorial content column + a precise search instrument ── */}
      <section className="relative z-10 -mt-16 min-h-[100svh] flex flex-col justify-center px-5 sm:px-10 lg:px-16 pt-16 pb-[6vh]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={leaving ? { opacity: 0, y: -12 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1], delay: leaving ? 0 : 0.08 }}
          className="w-full max-w-3xl"
        >
          <p className="text-white/65 text-[clamp(0.85rem,0.95vw,1rem)] tracking-tight mb-[clamp(0.6rem,1vw,0.9rem)]">
            {greeting()}{firstName ? `, ${firstName}` : ""}
          </p>
          <h1 className="font-display text-white leading-[0.9] text-[clamp(2.6rem,6vw,5.5rem)] mb-[clamp(0.9rem,1.6vw,1.4rem)]">
            Where to?
          </h1>
          <p className="text-white/55 text-[clamp(0.95rem,1.1vw,1.2rem)] max-w-md mb-[clamp(1.75rem,3.5vw,2.75rem)]">
            Flights, stays and transfers — arranged in one move.
          </p>

          {/* One integrated search bar, fused into the scene — not a floating card.
              Labelled cells share a single dark surface, divided by hairlines. */}
          <div className="hero-panel w-full max-w-3xl bg-[rgba(12,15,21,0.9)] backdrop-blur-xl border border-white/15 rounded-lg shadow-[0_26px_64px_-26px_rgba(0,0,0,0.7)] flex flex-col sm:flex-row sm:items-stretch">
            <div className="flex-1 min-w-0 border-b sm:border-b-0 sm:border-r border-white/10">
              <AirportSearch
                label="Destination"
                placeholder="City or airport"
                value={destination}
                onChange={setDestination}
              />
            </div>
            <div className="flex-1 min-w-0">
              <DateRangePicker
                from={from}
                to={to}
                placeholder="Add dates"
                onChange={(f, t) => {
                  setFrom(f);
                  setTo(t);
                }}
              />
            </div>
            <button
              type="button"
              onClick={cont}
              className="hero-cta shrink-0 flex items-center justify-center gap-2 px-8 py-4 sm:py-0 font-semibold text-[0.95rem] rounded-b-lg sm:rounded-b-none sm:rounded-r-[0.4rem]"
            >
              Search
            </button>
          </div>

          <div className="mt-4 h-5">
            <AnimatePresence>
              {error && (
                <motion.p
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  className="text-[0.9rem] text-[#f0a090]"
                >
                  {error}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
