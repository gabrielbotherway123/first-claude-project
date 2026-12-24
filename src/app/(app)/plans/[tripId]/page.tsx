"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      {trip && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-2xl px-5 py-4 mb-8 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm"
        >
          <span className="font-semibold">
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
        </motion.div>
      )}

      <div className="text-center mb-10 sm:mb-12">
        <h1 className="font-display text-[clamp(2.25rem,4vw,4.25rem)] tracking-tight leading-[1.02]">
          Choose your itinerary
        </h1>
        {trip?.airlineNote && (
          <p className="text-sm text-[var(--text-muted)] mt-3">{trip.airlineNote}</p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 sm:gap-5 mb-10">
        {plans.map((plan, i) => {
          const outbound = plan.flights.find((f) => !f.isReturn);
          const isSel = selected === plan.id;
          const hasBudget = Boolean(trip?.totalBudget);
          const overBudget = trip?.totalBudget ? plan.totalCost > trip.totalBudget : false;
          return (
            <motion.button
              key={plan.id}
              type="button"
              onClick={() => choosePlan(plan.id)}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              whileHover={{ y: -5 }}
              className={`group glass-strong rounded-[1.25rem] p-5 sm:p-6 text-left flex flex-col min-h-[clamp(15.5rem,25vh,20rem)] transition-all ${
                isSel
                  ? "ring-2 ring-[var(--accent)] bg-[var(--accent-soft)]"
                  : "ring-1 ring-transparent hover:ring-[var(--border-strong)]"
              }`}
            >
              {/* The plan's character is its name — lead with it, not a rank number. */}
              <h3 className="font-display text-[clamp(1.3rem,1.5vw,1.7rem)] leading-[1.05] mb-3 pr-1">
                {plan.label}
              </h3>
              {outbound && (
                <p className="text-[0.8rem] text-[var(--text-muted)] mb-1">
                  {outbound.airline} · {stripCode(outbound.departure.airport)}→{stripCode(outbound.arrival.airport)}
                  {outbound.layovers.length > 0 ? ` · ${outbound.layovers.length} stop` : " · non-stop"}
                </p>
              )}
              <p className="text-[0.8rem] text-[var(--text-dim)] truncate">
                {plan.hotel.stars}-star · {plan.hotel.name}
              </p>
              {hasBudget && (
                <p className={`text-xs font-medium mt-1.5 ${overBudget ? "text-[var(--danger)]" : "text-[var(--success)]"}`}>
                  {overBudget ? "Over budget" : "Within budget"}
                </p>
              )}

              <div className="mt-auto pt-4 border-t border-[var(--border)]">
                <p className="text-[clamp(1.6rem,2.1vw,2.3rem)] font-bold leading-none tracking-tight">
                  {cur} {plan.totalCost.toLocaleString()}
                </p>
                <div
                  className={`mt-3 inline-flex items-center gap-1.5 text-sm font-semibold transition-colors ${
                    isSel ? "text-[var(--accent)]" : "text-[var(--text-muted)] group-hover:text-[var(--accent)]"
                  }`}
                >
                  {isSel ? (
                    <>
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      Selected
                    </>
                  ) : (
                    "Select"
                  )}
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {selectedPlan && (
          <motion.div
            key={selectedPlan.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="glass-strong rounded-2xl p-6 sm:p-8 mb-8"
          >
            {/* One clear header: what it is, why, and the price. */}
            <div className="flex items-start justify-between gap-6 mb-6">
              <div className="min-w-0">
                <h2 className="font-display text-[clamp(1.6rem,2.4vw,2.4rem)] leading-[1.05]">{selectedPlan.label}</h2>
                <p className="text-[var(--text-muted)] mt-2 max-w-xl">{selectedPlan.justification}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs text-[var(--text-dim)]">Total</p>
                <p className="font-bold text-[clamp(1.6rem,2.4vw,2.4rem)] leading-none tracking-tight">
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
