"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { AirportSearch } from "@/components/airport-search";
import { DateRangePicker } from "@/components/date-range-picker";
import { Button } from "@/components/ui";
import { extractIata } from "@/lib/airports";
import { HERO_BLUR } from "@/lib/hero-blur";
import type { UserProfile } from "@/lib/types";

// Session-scoped so an in-progress booking survives going back a step, but a new
// visit (and anything after a completed booking) starts from a clean slate.
const DRAFT_KEY = "mx:welcome";

// The page fills out below the hero with somewhere to go — the hubs execs live
// in. Tapping one drops it into the search and scrolls back up.
const DESTINATIONS = [
  { city: "London", iata: "LHR", country: "United Kingdom", note: "The standing HQ trip." },
  { city: "New York", iata: "JFK", country: "United States", note: "Red-eye out, in by nine." },
  { city: "Singapore", iata: "SIN", country: "Singapore", note: "The APAC hub, one stop from everywhere." },
  { city: "Dubai", iata: "DXB", country: "United Arab Emirates", note: "Halfway to the rest of the world." },
  { city: "Tokyo", iata: "HND", country: "Japan", note: "Close the deal in Marunouchi." },
  { city: "Sydney", iata: "SYD", country: "Australia", note: "The southern-hemisphere swing." },
];

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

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

  function pickDestination(d: (typeof DESTINATIONS)[number]) {
    setDestination(`${d.city} (${d.iata})`);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <motion.div animate={leaving ? { opacity: 0, y: -14 } : { opacity: 1 }} transition={{ duration: 0.4 }}>
      {/* ── Hero: a photograph, a question, and the boxed search ── */}
      <section className="relative min-h-[90vh] flex items-center -mt-16 pt-16 overflow-hidden">
        <div className="absolute inset-0 hero-drift" aria-hidden="true">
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
              "linear-gradient(105deg, rgba(5,15,18,0.86) 0%, rgba(6,18,22,0.6) 40%, rgba(8,22,26,0.2) 72%, rgba(8,22,26,0.05) 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{ background: "linear-gradient(to top, rgba(5,13,16,0.85) 0%, rgba(6,18,22,0.2) 38%, transparent 62%)" }}
        />

        <div className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-10 lg:px-16">
          <div className="max-w-3xl">
            <p className="text-white/65 text-[clamp(0.85rem,0.95vw,1rem)] tracking-tight mb-[clamp(0.6rem,1vw,0.9rem)]">
              {greeting()}{firstName ? `, ${firstName}` : ""}
            </p>
            <h1 className="font-display text-white leading-[0.92] text-[clamp(2.6rem,6vw,5rem)] mb-[clamp(1.5rem,3vw,2.25rem)]">
              Where to{firstName ? `, ${firstName}` : ""}?
            </h1>

            {/* Boxed selections — solid, readable, dropdowns open in their own panel. */}
            <div className="search-widget flex flex-col sm:flex-row gap-3 sm:items-stretch max-w-2xl">
              <div className="flex-1 min-w-0">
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
              <Button onClick={cont} className="shrink-0 sm:self-stretch px-8">
                Search
              </Button>
            </div>

            <div className="mt-4 h-5">
              <AnimatePresence>
                {error && (
                  <motion.p
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    className="text-[0.95rem] text-[#f3b0a0]"
                  >
                    {error}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* ── Below the fold: somewhere to go, so the page isn't just a question ── */}
      <section className="max-w-6xl mx-auto px-5 sm:px-10 lg:px-16 py-16 sm:py-24">
        <div className="flex items-baseline justify-between gap-4 pb-6 border-b border-[var(--border)]">
          <h2 className="font-display text-[clamp(1.6rem,2.4vw,2.4rem)] leading-tight">Where to next</h2>
          <p className="text-[var(--text-muted)] text-sm hidden sm:block">The hubs our travellers keep returning to.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">
          {DESTINATIONS.map((d) => (
            <button
              key={d.iata}
              type="button"
              onClick={() => pickDestination(d)}
              className="text-left border border-[var(--border)] rounded-lg p-5 hover:border-[var(--accent)] hover:bg-[var(--surface)] transition-colors group"
            >
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-display text-[1.5rem] leading-none">{d.city}</p>
                <span className="font-mono text-xs text-[var(--text-dim)] group-hover:text-[var(--accent)] transition-colors">{d.iata}</span>
              </div>
              <p className="text-sm text-[var(--text-dim)] mt-1.5">{d.country}</p>
              <p className="text-sm text-[var(--text-muted)] mt-4 leading-snug">{d.note}</p>
            </button>
          ))}
        </div>
      </section>
    </motion.div>
  );
}
