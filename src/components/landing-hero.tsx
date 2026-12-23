"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { AirportSearch } from "@/components/airport-search";
import { DateRangePicker } from "@/components/date-range-picker";
import { extractIata } from "@/lib/airports";
import { HERO_BLUR } from "@/lib/hero-blur";
import type { TripFormData, UserProfile } from "@/lib/types";

const DRAFT_KEY = "atlas:heroSearch";

const CABINS = [
  { value: "economy", label: "Economy" },
  { value: "premium_economy", label: "Premium" },
  { value: "business", label: "Business" },
  { value: "first", label: "First" },
];

// Cinematic dark-teal base + a single sunset-amber accent, scoped to the hero so
// it stays committed-dark regardless of the app's light/dark theme. The reusable
// field/button components all read these variables, so they adopt the palette.
const HERO_PALETTE = {
  "--bg": "#0a2027",
  "--bg-2": "#0e2a30",
  "--surface": "rgba(12,30,36,0.5)",
  "--surface-strong": "rgba(9,23,28,0.7)",
  "--border": "rgba(240,236,228,0.12)",
  "--border-strong": "rgba(240,236,228,0.22)",
  "--text": "#f4f0e8",
  "--text-muted": "#c6ccc8",
  "--text-dim": "#8b938f",
  "--accent": "#f2994a",
  "--accent-2": "#e07a34",
  "--accent-soft": "rgba(242,153,74,0.18)",
  "--accent-contrast": "#0a1a1f",
} as CSSProperties;

function nightsBetween(from: string, to: string): number {
  if (!from || !to) return 0;
  const d = Math.round((new Date(to).getTime() - new Date(from).getTime()) / 86_400_000);
  return d > 0 ? d : 0;
}

export function LandingHero({ profile }: { profile: UserProfile }) {
  const router = useRouter();

  const [origin, setOrigin] = useState(profile.defaultAirports[0] ?? "");
  const [destination, setDestination] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [adults, setAdults] = useState(1);
  const [cabin, setCabin] = useState("economy");
  const [guestsOpen, setGuestsOpen] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const guestsRef = useRef<HTMLDivElement>(null);
  const hydrated = useRef(false);

  // Restore the traveller's previous selections.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s.origin) setOrigin(s.origin);
        if (s.destination) setDestination(s.destination);
        if (s.from) setFrom(s.from);
        if (s.to) setTo(s.to);
        if (s.adults) setAdults(s.adults);
        if (s.cabin) setCabin(s.cabin);
      }
    } catch {
      /* ignore */
    }
    hydrated.current = true;
  }, []);

  // Remember selections for near-instant repeat bookings.
  useEffect(() => {
    if (!hydrated.current) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ origin, destination, from, to, adults, cabin }));
    } catch {
      /* ignore */
    }
  }, [origin, destination, from, to, adults, cabin]);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (guestsRef.current && !guestsRef.current.contains(e.target as Node)) setGuestsOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  async function search() {
    const o = extractIata(origin);
    const d = extractIata(destination);
    if (!o || !d) return setError("Choose airports from the suggestions.");
    if (o === d) return setError("Origin and destination must differ.");
    if (!from || !to) return setError("Choose your dates.");

    setError("");
    setLoading(true);

    // Everything the itinerary needs; the traveller's own details and defaults
    // are drawn from their profile so the hero stays a single, quiet search.
    const payload: TripFormData = {
      fullName: profile.name,
      email: profile.email,
      phone: profile.phone,
      originCity: origin,
      destinations: [destination],
      departureDate: from,
      returnDate: to,
      numberOfNights: nightsBetween(from, to),
      totalBudget: undefined,
      currency: "NZD",
      numberOfTravellers: adults,
      numberOfChildren: 0,
      cabinClass: cabin as TripFormData["cabinClass"],
      directOnly: true,
      hotelStarRating: profile.defaultHotelStars ?? 5,
      locationPreference: (profile.defaultLocationPreference || "city_centre") as TripFormData["locationPreference"],
      amenities: profile.defaultAmenities ?? [],
      preferredAirline: "",
      airlineRewards: "",
      tripPurpose: "Business",
      customPurpose: "",
      specialRequirements: profile.standingRequirements,
      loyaltyNumbers: "",
    };

    try {
      const res = await fetch("/api/trips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not build itineraries.");
      await new Promise((r) => setTimeout(r, 650)); // let the transition feel deliberate
      router.push(`/plans/${data.tripId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setLoading(false);
    }
  }

  const guestLabel = `${adults} ${adults === 1 ? "traveller" : "travellers"} · ${
    CABINS.find((c) => c.value === cabin)?.label
  }`;

  return (
    <div style={HERO_PALETTE} className="relative">
      {/* ── Full-bleed cinematic photograph + dark gradient + vignette ── */}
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
              "linear-gradient(to top, rgba(7,21,25,0.97) 0%, rgba(8,24,28,0.74) 30%, rgba(10,28,34,0.32) 58%, rgba(10,28,34,0.06) 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{ background: "radial-gradient(135% 95% at 50% 42%, transparent 52%, rgba(4,14,17,0.55) 100%)" }}
        />
      </div>

      {/* ── The search: the only interface on the hero ── */}
      <section className="relative z-10 -mt-[4.75rem] min-h-[100svh] flex flex-col justify-center sm:justify-end items-center px-4 pb-10 sm:pb-[22vh] pt-28">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
          className="w-full max-w-3xl"
        >
          <div className="hero-search glass-strong rounded-[1.5rem] p-1.5 sm:p-1.5 flex flex-col sm:flex-row sm:items-center">
            <div className="flex-1 min-w-0 sm:border-r border-[var(--border)]">
              <AirportSearch label="From" value={origin} onChange={setOrigin} />
            </div>
            <div className="flex-1 min-w-0 border-t sm:border-t-0 sm:border-r border-[var(--border)]">
              <AirportSearch label="To" value={destination} onChange={setDestination} />
            </div>
            <div className="flex-[1.15] min-w-0 border-t sm:border-t-0 sm:border-r border-[var(--border)]">
              <DateRangePicker
                from={from}
                to={to}
                onChange={(f, t) => {
                  setFrom(f);
                  setTo(t);
                }}
              />
            </div>

            {/* Travellers & cabin, tucked away behind one quiet control. */}
            <div className="relative border-t sm:border-t-0" ref={guestsRef}>
              <button
                type="button"
                onClick={() => setGuestsOpen((o) => !o)}
                className="w-full text-left px-4 py-[0.9rem] sm:py-0 sm:px-4 sm:h-[3.6rem] flex flex-col justify-center"
              >
                <span className="block text-[0.62rem] uppercase tracking-[0.06em] font-semibold text-[var(--accent)]">
                  Travellers
                </span>
                <span className="block text-sm text-[var(--text)] whitespace-nowrap">{guestLabel}</span>
              </button>

              <AnimatePresence>
                {guestsOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 sm:right-auto sm:left-0 bottom-full mb-3 w-64 glass-strong rounded-2xl p-4 z-50"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-sm text-[var(--text-muted)]">Travellers</span>
                      <div className="flex items-center gap-3">
                        <Stepper onClick={() => setAdults((n) => Math.max(1, n - 1))} disabled={adults <= 1}>
                          −
                        </Stepper>
                        <span className="w-5 text-center text-sm font-semibold">{adults}</span>
                        <Stepper onClick={() => setAdults((n) => Math.min(9, n + 1))} disabled={adults >= 9}>
                          +
                        </Stepper>
                      </div>
                    </div>
                    <span className="block text-sm text-[var(--text-muted)] mb-2">Cabin</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {CABINS.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          onClick={() => setCabin(c.value)}
                          className={`px-3 py-1.5 rounded-lg text-sm border transition-all ${
                            cabin === c.value
                              ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text)]"
                              : "border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--border-strong)]"
                          }`}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* The one loud element. */}
            <button
              type="button"
              onClick={search}
              aria-label="Search flights"
              className="shrink-0 m-1.5 sm:m-1 rounded-xl accent-gradient text-[var(--accent-contrast)] h-12 sm:h-[3.1rem] px-6 sm:px-5 flex items-center justify-center gap-2 font-semibold shadow-lg hover:brightness-110 active:brightness-95 transition-all"
            >
              <span className="sm:hidden">Search</span>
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
                className="text-center text-sm text-[#f3b0a0] mt-4"
              >
                {error}
              </motion.p>
            )}
          </AnimatePresence>
        </motion.div>
      </section>

      {/* ── Quiet full-screen transition while itineraries build ── */}
      <AnimatePresence>
        {loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="fixed inset-0 z-50 flex items-center justify-center"
            style={{ background: "rgba(5,16,19,0.9)", backdropFilter: "blur(6px)" }}
          >
            <motion.div
              animate={{ scale: [1, 1.25, 1], opacity: [0.5, 0.15, 0.5] }}
              transition={{ repeat: Infinity, duration: 2.6, ease: "easeInOut" }}
              className="absolute w-24 h-24 rounded-full"
              style={{ background: "radial-gradient(circle, #f2994a 0%, transparent 70%)" }}
            />
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: "#f2994a" }} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Stepper({
  children,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="w-7 h-7 rounded-full border border-[var(--border-strong)] text-[var(--text)] flex items-center justify-center text-lg leading-none disabled:opacity-35 hover:border-[var(--accent)] transition-colors"
    >
      {children}
    </button>
  );
}
