"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui";
import { TravelPlan } from "@/lib/types";

interface TripData {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  originCity: string;
  destinations: string[];
  departureDate: string;
  returnDate: string;
  numberOfNights: number;
  currency: string;
  totalBudget?: number | null;
  numberOfTravellers: number;
  numberOfChildren: number;
  cabinClass: string;
  preferredAirline?: string | null;
  airlineNote?: string | null;
}

interface FlightsConfig {
  flightsConfigured: boolean;
  flightsLiveMode: boolean;
  hotelsConfigured: boolean;
}

interface PlanWithId extends TravelPlan {
  id: string;
}

/** "Book now": one press books the flight AND the hotel through MoveExec/Duffel.
 *  Pre-loads the route + destination so there's no search step — the traveller
 *  just confirms their details and pays once. */
function bookNowUrl(trip: TripData): string {
  const qs = new URLSearchParams({
    origin: trip.originCity,
    destination: trip.destinations[0] ?? "",
    depart: trip.departureDate,
    adults: String(trip.numberOfTravellers),
    cabin: trip.cabinClass,
    currency: trip.currency,
    autoSearch: "true",
    // Hotel leg — booked in the same press right after the flight.
    hotelCity: stripCode(trip.destinations[0] ?? ""),
    checkIn: trip.departureDate,
    checkOut: trip.returnDate || trip.departureDate,
  });
  if (trip.returnDate) qs.set("return", trip.returnDate);
  return `/flights?${qs.toString()}`;
}

function stripCode(s: string) {
  return s.replace(/\s*\(.*\)/, "");
}

/** Collapse the messy stored origin ("Christchurch Christchurch Airport (CHC)")
 *  down to a clean city name for the header. */
function niceCity(s: string) {
  const base = s.replace(/\s*\(.*\)/, "").trim();
  const words = base.split(/\s+/).filter((w, i, a) => w.toLowerCase() !== a[i - 1]?.toLowerCase());
  return words.join(" ").replace(/\s+(International\s+)?Airport$/i, "") || base;
}

function fetchedLabel(iso?: string) {
  if (!iso) return null;
  const then = new Date(iso).getTime();
  const mins = Math.max(0, Math.round((Date.now() - then) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Date(iso).toLocaleDateString();
}

export default function PlansPage({ params }: { params: Promise<{ tripId: string }> }) {
  const { tripId } = use(params);
  const router = useRouter();
  const rm = useReducedMotion();
  const [trip, setTrip] = useState<TripData | null>(null);
  const [plans, setPlans] = useState<PlanWithId[]>([]);
  const [config, setConfig] = useState<FlightsConfig>({ flightsConfigured: false, flightsLiveMode: false, hotelsConfigured: false });
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/trips?tripId=${tripId}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) throw new Error(data.error);
        setTrip(data.trip);
        setPlans(data.plans);
        if (data.config) setConfig(data.config);
      })
      .catch(() => setError("Failed to load itineraries"))
      .finally(() => setLoading(false));
  }, [tripId]);

  function choosePlan(id: string) {
    setSelected((cur) => (cur === id ? null : id));
  }

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
          className="w-12 h-12 rounded-full border-2 border-[var(--border)] border-t-[var(--accent)] mb-4"
        />
        <p className="text-[var(--text-muted)]">Loading your itineraries…</p>
      </div>
    );
  }

  if (error && !plans.length) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-4">
        <p className="text-[var(--danger)]">{error}</p>
        <Button variant="outline" onClick={() => router.push("/")}>← Start over</Button>
      </div>
    );
  }

  const cur = trip?.currency ?? "GBP";
  const cheapest = plans.length ? Math.min(...plans.map((p) => p.totalCost)) : 0;

  return (
    <div className="max-w-4xl mx-auto px-5 sm:px-8 py-10 sm:py-14">
      {/* Trip line */}
      {trip && (
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
          <span className="font-medium">
            {niceCity(trip.originCity)} <span className="text-[var(--text-dim)]">→</span> {trip.destinations.map(niceCity).join(" → ")}
          </span>
          <span className="text-[var(--text-dim)]">·</span>
          <span className="text-[var(--text-muted)]">{trip.departureDate} – {trip.returnDate}</span>
          <span className="text-[var(--text-dim)]">·</span>
          <span className="text-[var(--text-muted)]">{trip.numberOfTravellers} {trip.numberOfTravellers === 1 ? "traveller" : "travellers"} · {trip.cabinClass}</span>
          {trip.totalBudget ? (
            <span className="ml-auto text-[var(--text-muted)]">
              Budget <span className="text-[var(--accent)] font-medium">{cur} {trip.totalBudget.toLocaleString()}</span>
            </span>
          ) : null}
        </div>
      )}

      <h1 className="font-display text-[clamp(2.2rem,3.4vw,3.4rem)] tracking-[-0.015em] leading-[0.98] mt-9 mb-2">
        Choose your itinerary
      </h1>
      <p className="text-[var(--text-muted)] mb-10 max-w-xl">
        {trip?.airlineNote || "Every option books in one press — flight and hotel together. Pick the one that fits."}
      </p>

      {/* Comparison list. Each option leads with its strategy, what it gets you,
          and the price. The chosen one opens in place. Amber marks the pick. */}
      <div className="border-y border-[var(--border-strong)] mb-12">
        {plans.map((plan, pi) => {
          const outbound = plan.flights.find((f) => !f.isReturn);
          const isSel = selected === plan.id;
          const overBudget = trip?.totalBudget ? plan.totalCost > trip.totalBudget : false;
          const isCheapest = plans.length > 1 && plan.totalCost === cheapest;
          const stops = outbound ? (outbound.layovers.length > 0 ? `${outbound.layovers.length} stop` : "non-stop") : "";
          return (
            <motion.div
              key={plan.id}
              {...(rm
                ? {}
                : {
                    initial: { opacity: 0, y: 14 },
                    animate: { opacity: 1, y: 0 },
                    transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1], delay: pi * 0.07 },
                  })}
              className={`border-t border-[var(--border)] first:border-t-0 border-l-2 transition-colors ${
                isSel ? "border-l-[var(--accent)] bg-[var(--accent-soft)]" : "border-l-transparent"
              }`}
            >
              <button
                type="button"
                onClick={() => choosePlan(plan.id)}
                aria-expanded={isSel}
                className={`group w-full text-left px-4 sm:px-6 py-7 transition-colors ${isSel ? "" : "hover:bg-[var(--surface)]"}`}
              >
                <div className="flex items-start justify-between gap-5 sm:gap-8">
                  <div className="min-w-0">
                    <div className="flex items-center gap-3 flex-wrap">
                      <h3 className="font-display text-[clamp(1.35rem,1.9vw,1.95rem)] leading-none tracking-tight">{plan.label}</h3>
                      {isCheapest && (
                        <span className="text-xs font-medium text-[var(--accent)] bg-[var(--accent-soft)] rounded-full px-2.5 py-0.5">Lowest total</span>
                      )}
                    </div>
                    <p className="text-sm sm:text-[0.95rem] text-[var(--text-muted)] mt-2.5 max-w-lg leading-relaxed">{plan.justification}</p>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 mt-4 text-sm">
                      <span className="inline-flex items-center gap-1.5 text-[var(--text)]">
                        <span className="text-[var(--accent)]">★</span>
                        {plan.hotel.stars}-star · {plan.hotel.name}
                        {plan.hotel.rating ? <span className="text-[var(--text-muted)]"> · {plan.hotel.rating.toFixed(1)}/10</span> : null}
                      </span>
                      {outbound && (
                        <span className="font-mono text-xs text-[var(--text-dim)]">
                          {stripCode(outbound.departure.airport)}→{stripCode(outbound.arrival.airport)} · {outbound.airline} · {stops}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-display text-[clamp(1.6rem,2.2vw,2.5rem)] leading-none tracking-tight">
                      {cur} {plan.totalCost.toLocaleString()}
                    </div>
                    <div className="text-[0.68rem] uppercase tracking-[0.14em] text-[var(--text-dim)] mt-1.5">Total</div>
                    {trip?.totalBudget ? (
                      <div className={`text-xs font-medium mt-2 ${overBudget ? "text-[var(--danger)]" : "text-[var(--success)]"}`}>
                        {overBudget ? "Over budget" : "Within budget"}
                      </div>
                    ) : null}
                    <div className={`mt-3.5 inline-flex items-center gap-1.5 text-sm font-semibold ${isSel ? "text-[var(--accent)]" : "text-[var(--text-muted)] group-hover:text-[var(--text)]"} transition-colors`}>
                      {isSel && (
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                      {isSel ? "Selected" : "Select"}
                    </div>
                  </div>
                </div>
              </button>

              {/* The chosen option opens in place: the full breakdown + one action. */}
              <AnimatePresence initial={false}>
                {isSel && (
                  <motion.div
                    key="detail"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="px-4 sm:px-6 pb-8"
                  >
                    <div className="grid md:grid-cols-2 gap-x-10 gap-y-6 pt-2 border-t border-[color-mix(in_srgb,var(--accent)_28%,transparent)]">
                      {/* Flights */}
                      <section>
                        <div className="flex items-baseline justify-between pb-2 mb-3 border-b border-[var(--border)]">
                          <h4 className="font-medium">Flights</h4>
                          <span className="text-sm text-[var(--text-muted)]">{cur} {plan.flightCost.toLocaleString()}</span>
                        </div>
                        <div className="space-y-3">
                          {plan.flights.map((f, fi) => (
                            <div key={fi}>
                              <div className="flex items-center justify-between text-xs text-[var(--text-dim)]">
                                <span>{f.isReturn ? "Return" : "Outbound"}</span>
                                <span>{f.departure.date}</span>
                              </div>
                              <p className="mt-0.5 text-[0.95rem] tabular-nums">
                                <span className="font-semibold">{stripCode(f.departure.airport)} {f.departure.time}</span>
                                <span className="text-[var(--text-dim)]"> → </span>
                                <span className="font-semibold">{stripCode(f.arrival.airport)} {f.arrival.time}</span>
                              </p>
                              <p className="text-xs text-[var(--text-muted)]">
                                {f.airline} {f.flightNumber} · {f.duration}
                                {f.layovers.length > 0 ? ` · ${f.layovers.length} stop` : " · non-stop"}
                              </p>
                            </div>
                          ))}
                        </div>
                      </section>

                      {/* Hotel */}
                      <section>
                        <div className="flex items-baseline justify-between pb-2 mb-3 border-b border-[var(--border)]">
                          <h4 className="font-medium">Hotel</h4>
                          <span className="text-sm text-[var(--text-muted)]">{cur} {plan.hotelCost.toLocaleString()}</span>
                        </div>
                        <p className="font-semibold text-[0.95rem]">{plan.hotel.name}</p>
                        <p className="text-sm text-[var(--text-muted)] mt-0.5">
                          {plan.hotel.stars}-star
                          {plan.hotel.rating ? ` · ${plan.hotel.rating.toFixed(1)}/10` : ""} · {plan.hotel.location}
                        </p>
                        <p className="text-sm text-[var(--text-muted)] mt-1 tabular-nums">
                          {trip?.numberOfNights} nights · {cur} {plan.hotel.nightlyRate.toLocaleString()}/night
                        </p>
                        <p className="text-xs text-[var(--success)] mt-1.5">{plan.hotel.cancellationPolicy}</p>
                        {plan.hotel.amenities.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-3">
                            {plan.hotel.amenities.slice(0, 5).map((a) => (
                              <span key={a} className="px-2 py-0.5 rounded-full text-xs glass text-[var(--text-muted)]">{a}</span>
                            ))}
                          </div>
                        )}
                      </section>
                    </div>

                    {plan.transfer && (
                      <div className="flex items-center justify-between gap-4 mt-6 pt-4 border-t border-[var(--border)] text-sm">
                        <span className="text-[var(--text-muted)] min-w-0">
                          <span className="text-[var(--text-dim)]">Airport transfer</span> · {plan.transfer.provider} · {stripCode(plan.transfer.from)} → {stripCode(plan.transfer.to)}
                        </span>
                        <span className="text-[var(--text-muted)] shrink-0">{cur} {plan.transferCost.toLocaleString()}</span>
                      </div>
                    )}

                    {trip && config.flightsConfigured && (
                      <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
                        <p className="text-sm text-[var(--text-dim)] max-w-sm">
                          Confirm your details once — we book flight and hotel together and add the trip to your calendar.
                          {plan.pricesFetchedAt ? <span className="block mt-0.5">Prices updated {fetchedLabel(plan.pricesFetchedAt)}.</span> : null}
                        </p>
                        <Button onClick={() => router.push(bookNowUrl(trip))} className="!px-8 !py-4 text-base">
                          Book now — flights &amp; hotel
                        </Button>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-4">
        <button onClick={() => router.push("/plan")} className="text-sm text-[var(--text-muted)] hover:text-[var(--text)] transition-colors">
          ← Modify requirements
        </button>
        <p className="text-xs text-[var(--text-dim)]">Prices are estimates and may change at checkout.</p>
      </div>
    </div>
  );
}
