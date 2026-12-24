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
    setSelected(id);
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

  const selectedPlan = plans.find((p) => p.id === selected);
  const cur = trip?.currency ?? "GBP";

  return (
    <div className="max-w-4xl mx-auto px-5 sm:px-8 py-10 sm:py-12">
      {trip && (
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm pb-5 border-b border-[var(--border)]">
          <span className="font-medium">
            {stripCode(trip.originCity)} → {trip.destinations.map(stripCode).join(" → ")}
          </span>
          <span className="text-[var(--text-dim)]">·</span>
          <span className="text-[var(--text-muted)]">{trip.departureDate} – {trip.returnDate}</span>
          <span className="text-[var(--text-dim)]">·</span>
          <span className="text-[var(--text-muted)]">{trip.numberOfTravellers} pax · {trip.cabinClass}</span>
          {trip.totalBudget ? (
            <span className="ml-auto text-[var(--accent)] font-medium">
              Budget {cur} {trip.totalBudget.toLocaleString()}
            </span>
          ) : null}
        </div>
      )}

      <h1 className="font-display text-[clamp(2rem,3vw,3.1rem)] tracking-tight leading-[1.0] mt-10 mb-1.5">
        Choose your itinerary
      </h1>
      <p className="text-[var(--text-muted)] mb-8">
        {trip?.airlineNote || "Five ways to make the trip — pick the one that fits."}
      </p>

      {/* A departures board, not five cards: aligned columns, big times, hairline
          rules between rows. Amber marks only the row you pick. */}
      <div className="mb-14">
        <div className="hidden sm:grid grid-cols-[8.5rem_1fr_auto_6.5rem] gap-x-8 pl-5 pb-2.5 border-b border-[var(--border-strong)] text-[0.62rem] uppercase tracking-[0.18em] text-[var(--text-dim)]">
          <span>Depart</span>
          <span>Itinerary</span>
          <span className="text-right">Per person</span>
          <span />
        </div>
        {plans.map((plan, pi) => {
          const outbound = plan.flights.find((f) => !f.isReturn);
          const isSel = selected === plan.id;
          const hasBudget = Boolean(trip?.totalBudget);
          const overBudget = trip?.totalBudget ? plan.totalCost > trip.totalBudget : false;
          const stops = outbound ? (outbound.layovers.length > 0 ? `${outbound.layovers.length} stop` : "non-stop") : "";
          return (
            <motion.button
              key={plan.id}
              type="button"
              onClick={() => choosePlan(plan.id)}
              {...(rm
                ? {}
                : {
                    initial: { opacity: 0, y: 12 },
                    animate: { opacity: 1, y: 0 },
                    transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1], delay: pi * 0.06 },
                  })}
              className={`group w-full grid grid-cols-[auto_1fr_auto] sm:grid-cols-[8.5rem_1fr_auto_6.5rem] items-center gap-x-5 sm:gap-x-8 py-6 pl-4 sm:pl-5 text-left border-t border-[var(--border)] border-l-2 transition-colors ${
                isSel
                  ? "border-l-[var(--accent)] bg-[var(--accent-soft)]"
                  : "border-l-transparent hover:bg-[var(--surface)]"
              }`}
            >
              {/* Time — the board's heartbeat */}
              <div className="tabular-nums shrink-0">
                {outbound ? (
                  <>
                    <div className="font-display text-[clamp(1.5rem,2.1vw,2.1rem)] leading-none tracking-tight">{outbound.departure.time}</div>
                    <div className="text-xs text-[var(--text-dim)] mt-1.5">{outbound.arrival.time} arr</div>
                  </>
                ) : (
                  <div className="text-[var(--text-dim)]">—</div>
                )}
              </div>

              {/* Route + what makes this option the one */}
              <div className="min-w-0">
                <h3 className="font-display text-[clamp(1.15rem,1.4vw,1.5rem)] leading-tight truncate">{plan.label}</h3>
                {outbound && (
                  <p className="text-sm text-[var(--text-muted)] mt-1 font-mono tracking-tight truncate">
                    {stripCode(outbound.departure.airport)} → {stripCode(outbound.arrival.airport)}
                    <span className="text-[var(--text-dim)]"> · {outbound.airline} · {stops}</span>
                  </p>
                )}
                <p className="text-xs text-[var(--text-dim)] mt-1 truncate">{plan.hotel.stars}-star · {plan.hotel.name}</p>
              </div>

              {/* Price */}
              <div className="text-right tabular-nums shrink-0">
                <div className="font-display text-[clamp(1.3rem,1.7vw,2rem)] leading-none">
                  {cur} {plan.totalCost.toLocaleString()}
                </div>
                {hasBudget && (
                  <div className={`text-xs font-medium mt-1.5 ${overBudget ? "text-[var(--danger)]" : "text-[var(--success)]"}`}>
                    {overBudget ? "Over budget" : "Within budget"}
                  </div>
                )}
              </div>

              {/* Action — the row is tappable; this is the signpost */}
              <div className="hidden sm:flex justify-end">
                <span className={`inline-flex items-center gap-1.5 text-sm font-semibold ${isSel ? "text-[var(--accent)]" : "text-[var(--text-muted)] group-hover:text-[var(--text)]"} transition-colors`}>
                  {isSel && (
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                  {isSel ? "Selected" : "Select"}
                </span>
              </div>
            </motion.button>
          );
        })}
        <div className="border-t border-[var(--border)]" />
      </div>

      <AnimatePresence mode="wait">
        {selectedPlan && (
          <motion.div
            key={selectedPlan.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="mb-12"
          >
            {/* One clear header: what it is, why, and the price. */}
            <div className="flex items-start justify-between gap-6 mb-6">
              <div className="min-w-0">
                <h2 className="font-display text-[clamp(1.45rem,1.9vw,2rem)] leading-[1.05]">{selectedPlan.label}</h2>
                <p className="text-[var(--text-muted)] mt-2 max-w-xl">{selectedPlan.justification}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs text-[var(--text-dim)]">Total</p>
                <p className="font-bold text-[clamp(1.45rem,1.9vw,2rem)] leading-none tracking-tight">
                  {cur} {selectedPlan.totalCost.toLocaleString()}
                </p>
                {selectedPlan.pricesFetchedAt && (
                  <p className="text-xs text-[var(--text-dim)] mt-1.5">Updated {fetchedLabel(selectedPlan.pricesFetchedAt)}</p>
                )}
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-x-10 gap-y-6">
              {/* Flights — one quiet line per leg, no dashed-line clutter. */}
              <section>
                <div className="flex items-baseline justify-between pb-2 mb-3 border-b border-[var(--border)]">
                  <h3 className="font-medium">Flights</h3>
                  <span className="text-sm text-[var(--text-muted)]">{cur} {selectedPlan.flightCost.toLocaleString()}</span>
                </div>
                <div className="space-y-3">
                  {selectedPlan.flights.map((f, fi) => (
                    <div key={fi}>
                      <div className="flex items-center justify-between text-xs text-[var(--text-dim)]">
                        <span>{f.isReturn ? "Return" : "Outbound"}</span>
                        <span>{f.departure.date}</span>
                      </div>
                      <p className="mt-0.5 text-[0.95rem]">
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

              {/* Hotel — name, rating, where, nightly rate. The essentials. */}
              <section>
                <div className="flex items-baseline justify-between pb-2 mb-3 border-b border-[var(--border)]">
                  <h3 className="font-medium">Hotel</h3>
                  <span className="text-sm text-[var(--text-muted)]">{cur} {selectedPlan.hotelCost.toLocaleString()}</span>
                </div>
                <p className="font-semibold text-[0.95rem]">{selectedPlan.hotel.name}</p>
                <p className="text-sm text-[var(--text-muted)] mt-0.5">
                  {selectedPlan.hotel.stars}-star
                  {selectedPlan.hotel.rating ? ` · ${selectedPlan.hotel.rating.toFixed(1)}/10` : ""} · {selectedPlan.hotel.location}
                </p>
                <p className="text-sm text-[var(--text-muted)] mt-1">
                  {trip?.numberOfNights} nights · {cur} {selectedPlan.hotel.nightlyRate.toLocaleString()}/night
                </p>
                <p className="text-xs text-[var(--success)] mt-1.5">{selectedPlan.hotel.cancellationPolicy}</p>
                {selectedPlan.hotel.amenities.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {selectedPlan.hotel.amenities.slice(0, 5).map((a) => (
                      <span key={a} className="px-2 py-0.5 rounded-full text-xs glass text-[var(--text-muted)]">{a}</span>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* Transfer — a single line. */}
            {selectedPlan.transfer && (
              <div className="flex items-center justify-between gap-4 mt-6 pt-4 border-t border-[var(--border)] text-sm">
                <span className="text-[var(--text-muted)] min-w-0">
                  <span className="text-[var(--text-dim)]">Airport transfer</span> · {selectedPlan.transfer.provider} · {stripCode(selectedPlan.transfer.from)} → {stripCode(selectedPlan.transfer.to)}
                </span>
                <span className="text-[var(--text-muted)] shrink-0">{cur} {selectedPlan.transferCost.toLocaleString()}</span>
              </div>
            )}

            {/* One action — books flight + hotel together through Duffel. */}
            {trip && config.flightsConfigured && (
              <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
                <p className="text-sm text-[var(--text-dim)] max-w-sm">
                  Confirm your details once — we book flight and hotel together and add the trip to your calendar.
                </p>
                <Button onClick={() => router.push(bookNowUrl(trip))} className="!px-8 !py-4 text-base">
                  Book now — flights &amp; hotel
                </Button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center justify-between gap-4">
        <button onClick={() => router.push("/plan")} className="text-sm text-[var(--text-muted)] hover:text-[var(--text)] transition-colors">
          ← Modify requirements
        </button>
        <p className="text-xs text-[var(--text-dim)]">Prices are estimates and may change at checkout.</p>
      </div>
    </div>
  );
}
