"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "motion/react";
import { AirportSearch } from "@/components/airport-search";
import { DateRangePicker } from "@/components/date-range-picker";
import { extractIata } from "@/lib/airports";
import { HERO_BLUR } from "@/lib/hero-blur";
import type { UserProfile } from "@/lib/types";

// Session-scoped so an in-progress booking survives going back a step, but a new
// visit (and anything after a completed booking) starts from a clean slate.
const DRAFT_KEY = "mx:welcome";

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

// The page fills out below the hero with somewhere to go — the hubs execs live
// in, as a timetable of rows. Tapping one drops it into the search.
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
  const rm = useReducedMotion();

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

  const stagger: Variants = {
    hidden: {},
    show: { transition: { staggerChildren: rm ? 0 : 0.09, delayChildren: rm ? 0 : 0.12 } },
  };
  const rise: Variants = rm
    ? { hidden: { opacity: 1 }, show: { opacity: 1 } }
    : { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } } };

  return (
    <motion.div animate={leaving ? { opacity: 0, y: -14 } : { opacity: 1 }} transition={{ duration: 0.4 }}>
      {/* ── The scene is the structure: photograph, an amber route line, type on top ── */}
      <section className="relative min-h-[92vh] flex items-center -mt-16 pt-16 overflow-hidden">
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
              "linear-gradient(100deg, rgba(5,13,16,0.9) 0%, rgba(6,16,20,0.62) 38%, rgba(8,20,24,0.22) 72%, rgba(8,20,24,0.05) 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{ background: "linear-gradient(to top, rgba(5,12,15,0.88) 0%, rgba(6,16,20,0.2) 40%, transparent 64%)" }}
        />

        {/* A faint amber arc — the trip drawn across the world. Decorative only. */}
        <svg
          className="route-arc absolute inset-0 w-full h-full pointer-events-none z-[1]"
          viewBox="0 0 1200 600"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M90 500 C 360 380, 720 320, 1120 140"
            stroke="var(--accent)"
            strokeWidth="1.6"
            strokeOpacity="0.5"
            strokeDasharray={1250}
            strokeDashoffset={1250}
          />
          <circle cx="90" cy="500" r="4.5" fill="var(--accent)" fillOpacity="0.85" />
          <circle cx="1120" cy="140" r="4.5" fill="var(--accent)" fillOpacity="0.85" />
          <circle cx="1120" cy="140" r="11" fill="none" stroke="var(--accent)" strokeOpacity="0.4" />
        </svg>

        <div className="grain absolute inset-0 pointer-events-none z-[1]" aria-hidden="true" />

        <motion.div
          variants={stagger}
          initial="hidden"
          animate="show"
          className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-10 lg:px-16"
        >
          <div className="max-w-3xl">
            <motion.p variants={rise} className="text-white/65 text-[clamp(0.85rem,0.95vw,1rem)] mb-[clamp(0.9rem,1.6vw,1.4rem)]">
              {greeting()}{firstName ? `, ${firstName}` : ""}
            </motion.p>
            <motion.h1
              variants={rise}
              className="font-display text-white leading-[0.9] tracking-[-0.02em] text-[clamp(3.4rem,9vw,7.5rem)]"
            >
              Where to?
            </motion.h1>

            {/* Selections: big type on a thin underline — no boxes. */}
            <motion.div
              variants={rise}
              className="hero-field mt-[clamp(2rem,4vw,3.25rem)] flex flex-col sm:flex-row sm:items-end gap-x-14 gap-y-9 text-[clamp(1.5rem,3.4vw,2.5rem)]"
            >
              <div className="flex-1 min-w-0">
                <AirportSearch label="Destination" placeholder="a city" value={destination} onChange={setDestination} />
              </div>
              <div className="flex-1 min-w-0 sm:max-w-[16rem]">
                <DateRangePicker
                  from={from}
                  to={to}
                  placeholder="when?"
                  onChange={(f, t) => {
                    setFrom(f);
                    setTo(t);
                  }}
                />
              </div>
            </motion.div>

            <motion.div variants={rise} className="mt-[clamp(2rem,4vw,3rem)]">
              <button
                onClick={cont}
                className="hero-go font-display text-[clamp(1.5rem,2.8vw,2.1rem)] leading-none text-white hover:text-[var(--accent)] focus-visible:text-[var(--accent)] transition-colors outline-none pb-1"
              >
                Find flights
              </button>
              <div className="mt-3 h-5">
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
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* ── A timetable of hubs — hairline rows, no cards ── */}
      <section className="max-w-6xl mx-auto px-5 sm:px-10 lg:px-16 py-20 sm:py-28">
        <div className="flex items-baseline justify-between gap-4 pb-6 border-b border-[var(--border-strong)]">
          <h2 className="font-display text-[clamp(1.6rem,2.6vw,2.6rem)] leading-tight tracking-[-0.01em]">Where to next</h2>
          <p className="text-[var(--text-muted)] text-sm hidden sm:block">Hubs our travellers keep returning to.</p>
        </div>
        <div>
          {DESTINATIONS.map((d, i) => (
            <motion.button
              key={d.iata}
              type="button"
              onClick={() => pickDestination(d)}
              {...(rm
                ? {}
                : {
                    initial: { opacity: 0, y: 14 },
                    whileInView: { opacity: 1, y: 0 },
                    viewport: { once: true, margin: "-8%" },
                    transition: { duration: 0.5, ease: EASE, delay: (i % 6) * 0.05 },
                  })}
              className="group w-full grid grid-cols-[1fr_auto] sm:grid-cols-[14rem_1fr_auto] items-baseline gap-x-8 gap-y-1 py-5 sm:py-6 text-left border-t border-[var(--border)] transition-colors"
            >
              <span className="font-display text-[clamp(1.5rem,2vw,1.95rem)] leading-none text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
                {d.city}
              </span>
              <span className="hidden sm:block text-[var(--text-muted)] text-sm">{d.note}</span>
              <span className="justify-self-end font-mono text-xs tracking-[0.12em] text-[var(--text-dim)] group-hover:text-[var(--accent)] transition-colors">
                {d.country.toUpperCase()} · {d.iata}
              </span>
            </motion.button>
          ))}
        </div>
      </section>
    </motion.div>
  );
}
