"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Button, FloatingInput } from "@/components/ui";
import { Select } from "@/components/select";
import { AirportSearch } from "@/components/airport-search";
import { extractIata } from "@/lib/airports";
import { convertCurrency } from "@/lib/currency";
import type { FlightDetail, SavedPassenger } from "@/lib/types";

interface OfferView {
  offerId: string;
  expiresAt: string;
  totalAmount: number; // Duffel's real amount — used for the booking price check
  totalCurrency: string; // Duffel's real currency
  displayAmount: number; // converted to the traveller's selected currency (display)
  displayCurrency: string;
  airlineName: string;
  airlineCode: string;
  airlineLogo?: string;
  refundable: boolean;
  changeable: boolean;
  liveMode: boolean;
  passengerIds: string[];
  durationMinutes: number;
  flights: FlightDetail[];
}

interface PassengerForm {
  title: string;
  givenName: string;
  familyName: string;
  bornOn: string;
  gender: string;
  email: string;
  phoneNumber: string;
}

export interface FlightsPrefill {
  origin: string;
  destination: string;
  depart: string;
  return: string;
  adults: number;
  cabin: string;
  currency: string;
  autoSearch: boolean;
}

const CABIN_OPTIONS = [
  { value: "economy", label: "Economy" },
  { value: "premium_economy", label: "Premium Economy" },
  { value: "business", label: "Business" },
  { value: "first", label: "First" },
];

const TITLE_OPTIONS = [
  { value: "mr", label: "Mr" },
  { value: "mrs", label: "Mrs" },
  { value: "ms", label: "Ms" },
  { value: "miss", label: "Miss" },
];

const GENDER_OPTIONS = [
  { value: "m", label: "Male" },
  { value: "f", label: "Female" },
];

function stripCode(s: string) {
  return s.replace(/\s*\(.*\)/, "");
}

function money(amount: number, currency: string) {
  return `${currency} ${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function splitName(full: string): { given: string; family: string } {
  const parts = full.trim().split(/\s+/);
  if (parts.length < 2) return { given: full.trim(), family: "" };
  return { given: parts.slice(0, -1).join(" "), family: parts[parts.length - 1] };
}

function emptyPassenger(): PassengerForm {
  return { title: "", givenName: "", familyName: "", bornOn: "", gender: "", email: "", phoneNumber: "" };
}

export function FlightBooking({
  configured,
  liveMode,
  prefill,
  hotel,
  contact,
  savedPassengers = [],
}: {
  configured: boolean;
  liveMode: boolean;
  prefill: FlightsPrefill;
  hotel?: { city: string; checkIn: string; checkOut: string; adults: number } | null;
  contact: { name: string; email: string; phone: string };
  savedPassengers?: SavedPassenger[];
}) {
  const router = useRouter();
  const self = savedPassengers.find((p) => p.isSelf) ?? null;

  const [step, setStep] = useState<"search" | "results" | "checkout">("search");
  const [origin, setOrigin] = useState(prefill.origin);
  const [destination, setDestination] = useState(prefill.destination);
  const [tripType, setTripType] = useState<"return" | "one_way">(prefill.return ? "return" : "one_way");
  const [departDate, setDepartDate] = useState(prefill.depart);
  const [returnDate, setReturnDate] = useState(prefill.return);
  const [adults, setAdults] = useState(String(prefill.adults || 1));
  const [cabin, setCabin] = useState(prefill.cabin || "economy");

  const [searching, setSearching] = useState(false);
  const [offers, setOffers] = useState<OfferView[]>([]);
  const [selected, setSelected] = useState<OfferView | null>(null);
  const [passengers, setPassengers] = useState<PassengerForm[]>([]);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const errorRef = useRef<HTMLDivElement>(null);

  const today = new Date().toISOString().slice(0, 10);

  async function runSearch() {
    const o = extractIata(origin) ?? (origin.trim().length === 3 ? origin.trim().toUpperCase() : null);
    const d = extractIata(destination) ?? (destination.trim().length === 3 ? destination.trim().toUpperCase() : null);
    if (!o || !d) {
      setError("Pick origin and destination airports from the suggestions.");
      return;
    }
    if (!departDate) {
      setError("Choose a departure date.");
      return;
    }
    if (tripType === "return" && !returnDate) {
      setError("Choose a return date (or switch to one-way).");
      return;
    }

    setError("");
    setNotice("");
    setSearching(true);
    setOffers([]);
    try {
      const res = await fetch("/api/flights/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          origin: o,
          destination: d,
          departureDate: departDate,
          returnDate: tripType === "return" ? returnDate : undefined,
          adults: parseInt(adults, 10),
          cabinClass: cabin,
          currency: prefill.currency || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Search failed");
      const found: OfferView[] = data.offers ?? [];
      setOffers(found);
      // Arriving from a chosen itinerary: skip the results list and drop straight
      // onto the pay screen for the best fare — one click from plan to booking.
      // Prefer the cheapest non-stop; fall back to the cheapest overall.
      if (prefill.autoSearch && found.length > 0) {
        const direct = found.filter((o) => o.flights.every((f) => f.layovers.length === 0));
        selectOffer(direct[0] ?? found[0]);
      } else {
        setStep("results");
        if (found.length === 0) {
          setNotice("No fares found for this route and date — try different dates or airports.");
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed");
    } finally {
      setSearching(false);
    }
  }

  const didAuto = useRef(false);
  useEffect(() => {
    if (prefill.autoSearch && !didAuto.current) {
      didAuto.current = true;
      runSearch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function selectOffer(offer: OfferView) {
    const count = offer.passengerIds.length;
    const { given, family } = splitName(contact.name);
    // Lead traveller fills from the saved "You" profile when it's set, so the
    // whole first passenger is prefilled; otherwise just the name from contact.
    const lead: PassengerForm = self
      ? {
          title: self.title,
          givenName: self.givenName,
          familyName: self.familyName,
          bornOn: self.bornOn,
          gender: self.gender,
          email: contact.email,
          phoneNumber: contact.phone,
        }
      : { ...emptyPassenger(), givenName: given, familyName: family, email: contact.email, phoneNumber: contact.phone };
    const forms = Array.from({ length: count }, (_, i) => (i === 0 ? lead : emptyPassenger()));
    setSelected(offer);
    setPassengers(forms);
    setError("");
    setNotice("");
    setStep("checkout");
  }

  function setPassenger(i: number, key: keyof PassengerForm, value: string) {
    setPassengers((prev) => prev.map((p, idx) => (idx === i ? { ...p, [key]: value } : p)));
  }

  // Fill a passenger slot from a saved traveller. Name/title/DOB/gender come from
  // the saved record; email & phone aren't stored, so a companion inherits the
  // lead's contact (the booking contact is shared) unless already filled.
  function applySaved(i: number, id: string) {
    const sp = savedPassengers.find((p) => p.id === id);
    if (!sp) return;
    setPassengers((prev) =>
      prev.map((p, idx) => {
        if (idx !== i) return p;
        const lead = prev[0];
        return {
          ...p,
          title: sp.title,
          givenName: sp.givenName,
          familyName: sp.familyName,
          bornOn: sp.bornOn,
          gender: sp.gender,
          email: p.email || (i > 0 ? lead.email : p.email),
          phoneNumber: p.phoneNumber || (i > 0 ? lead.phoneNumber : p.phoneNumber),
        };
      })
    );
  }

  function validatePassengers(): { message: string; focusId: string } | null {
    for (let i = 0; i < passengers.length; i++) {
      const p = passengers[i];
      const who = passengers.length > 1 ? `Passenger ${i + 1}: ` : "";
      if (!p.title) return { message: `${who}select a title.`, focusId: `pax-${i}` };
      if (!p.givenName.trim()) return { message: `${who}first name is required.`, focusId: `given-${i}` };
      if (!p.familyName.trim()) return { message: `${who}last name is required.`, focusId: `family-${i}` };
      if (!p.bornOn) return { message: `${who}date of birth is required.`, focusId: `dob-${i}` };
      if (p.bornOn >= today) return { message: `${who}date of birth must be in the past.`, focusId: `dob-${i}` };
      if (!p.gender) return { message: `${who}select a gender (as shown on the travel document).`, focusId: `pax-${i}` };
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)) return { message: `${who}enter a valid email.`, focusId: `email-${i}` };
      const phone = p.phoneNumber.replace(/[\s()-]/g, "");
      if (!/^\+[1-9]\d{6,14}$/.test(phone)) {
        return { message: `${who}phone must be international format, e.g. +447700900123.`, focusId: `phone-${i}` };
      }
    }
    return null;
  }

  // Bring a validation error into view and focus the offending field, so an error
  // can never land above where the traveller has scrolled.
  function revealError(message: string, focusId?: string) {
    setError(message);
    requestAnimationFrame(() => {
      const el = focusId ? document.getElementById(focusId) : null;
      (el ?? errorRef.current)?.scrollIntoView({ behavior: "smooth", block: "center" });
      if (el && typeof (el as HTMLElement).focus === "function") (el as HTMLElement).focus();
    });
  }

  async function book() {
    if (!selected) return;
    const invalid = validatePassengers();
    if (invalid) {
      revealError(invalid.message, invalid.focusId);
      return;
    }
    setError("");
    setNotice("");
    setBooking(true);
    try {
      const res = await fetch("/api/flights/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offerId: selected.offerId,
          expectedTotal: selected.totalAmount,
          expectedCurrency: selected.totalCurrency,
          cabinClass: cabin,
          passengers: passengers.map((p, i) => ({
            id: selected.passengerIds[i],
            title: p.title,
            gender: p.gender,
            givenName: p.givenName.trim(),
            familyName: p.familyName.trim(),
            bornOn: p.bornOn,
            email: p.email.trim(),
            phoneNumber: p.phoneNumber.replace(/[\s()-]/g, ""),
          })),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        // Booking confirmed — clear the in-progress trip so returning to the
        // start begins fresh; we don't assume they'll rebook the same thing.
        try {
          sessionStorage.removeItem("mx:welcome");
          sessionStorage.removeItem("mx:tripDraft");
        } catch {
          /* ignore */
        }
        // Combined "Book now": the same press books the hotel too, using the lead
        // traveller as the guest. Flight is already booked, so we never block on
        // the hotel — we pass its outcome to the confirmation page.
        if (hotel) {
          setNotice("Flight booked — securing your hotel…");
          let hotelParam = "hotel=failed";
          try {
            const lead = passengers[0];
            const hres = await fetch("/api/hotels/auto-book", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                city: hotel.city,
                checkIn: hotel.checkIn,
                checkOut: hotel.checkOut,
                adults: hotel.adults,
                email: lead.email.trim(),
                phoneNumber: lead.phoneNumber.replace(/[\s()-]/g, ""),
                guests: passengers.map((p) => ({ givenName: p.givenName.trim(), familyName: p.familyName.trim() })),
              }),
            });
            const hdata = await hres.json().catch(() => ({}));
            hotelParam = hres.ok
              ? `hotel=${hdata.orderId}`
              : hdata.code === "stays_not_enabled"
                ? "hotel=stays_disabled"
                : "hotel=failed";
          } catch {
            hotelParam = "hotel=failed";
          }
          router.push(`/flights/orders/${data.orderId}?${hotelParam}`);
          return;
        }
        router.push(`/flights/orders/${data.orderId}`);
        return;
      }
      if (data.code === "price_changed" && typeof data.newTotal === "number") {
        const newCur = data.newCurrency ?? selected.totalCurrency;
        const dispCur = prefill.currency || newCur;
        const dispAmt = convertCurrency(data.newTotal, newCur, dispCur);
        setSelected({ ...selected, totalAmount: data.newTotal, totalCurrency: newCur, displayAmount: dispAmt, displayCurrency: dispCur });
        setNotice(`The fare changed to ${money(dispAmt, dispCur)}. Review and press Book again to confirm.`);
      } else if (data.code === "offer_expired" || data.code === "offer_mismatch") {
        setError("This fare has expired — run the search again for fresh prices.");
      } else {
        setError(data.error ?? "Booking failed");
      }
      setBooking(false);
    } catch {
      setError("Booking failed — check your connection and try again.");
      setBooking(false);
    }
  }

  if (!configured) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold mb-3">Flights</h1>
        <p className="text-[var(--text-muted)]">
          Flight booking isn&apos;t configured yet — set <code className="font-mono text-sm">DUFFEL_ACCESS_TOKEN</code> to enable it.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="text-center mb-8">
        <h1 className="font-display text-[clamp(2rem,3vw,3rem)] tracking-tight">Book a flight</h1>
        {!liveMode && (
          <p className="inline-block mt-3 px-3 py-1 rounded-full text-xs glass text-[var(--text-muted)]">
            Test mode — bookings are real API orders but no tickets are issued and no money moves
          </p>
        )}
      </div>

      {(!prefill.autoSearch || (step === "results" && offers.length === 0 && !searching)) && (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass-strong rounded-2xl p-6 mb-6">
        <div className="flex gap-2 mb-5">
          {(["return", "one_way"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTripType(t)}
              className={`px-4 py-1.5 rounded-full text-sm transition-colors border ${
                tripType === t
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text)]"
                  : "border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--border-strong)]"
              }`}
            >
              {t === "return" ? "Return" : "One-way"}
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 gap-4 mb-4">
          <AirportSearch label="From" value={origin} onChange={setOrigin} />
          <AirportSearch label="To" value={destination} onChange={setDestination} />
        </div>

        <div className={`grid gap-4 mb-4 ${tripType === "return" ? "sm:grid-cols-2" : "sm:grid-cols-1"}`}>
          <FloatingInput label="Depart" type="date" min={today} value={departDate} onChange={(e) => setDepartDate(e.target.value)} />
          {tripType === "return" && (
            <FloatingInput
              label="Return"
              type="date"
              min={departDate || today}
              value={returnDate}
              onChange={(e) => setReturnDate(e.target.value)}
            />
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-4 mb-6">
          <Select
            label="Passengers"
            value={adults}
            onChange={setAdults}
            options={Array.from({ length: 9 }, (_, i) => ({
              value: String(i + 1),
              label: `${i + 1} adult${i > 0 ? "s" : ""}`,
            }))}
          />
          <Select label="Cabin" value={cabin} onChange={setCabin} options={CABIN_OPTIONS} />
        </div>

        <Button onClick={runSearch} loading={searching} className="w-full">
          {searching ? "Searching live fares…" : "Search flights"}
        </Button>
      </motion.div>
      )}

      {prefill.autoSearch && searching && (
        <div className="flex flex-col items-center justify-center py-16">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
            className="w-10 h-10 rounded-full border-2 border-[var(--border)] border-t-[var(--accent)] mb-4"
          />
          <p className="text-[var(--text-muted)]">Finding your fare…</p>
        </div>
      )}

      {error && (
        <div
          ref={errorRef}
          role="alert"
          className="sticky top-24 z-30 scroll-mt-24 rounded-xl bg-[var(--surface-solid)] border border-[var(--danger)]/50 px-4 py-3 text-sm text-[var(--danger)] mb-4 shadow-[0_12px_30px_-12px_rgba(0,0,0,0.5)] flex items-start gap-2"
        >
          <svg className="w-4 h-4 mt-0.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <circle cx="12" cy="12" r="9" />
            <path strokeLinecap="round" d="M12 8v5M12 16.5v.5" />
          </svg>
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/40 px-4 py-3 text-sm mb-4">{notice}</div>
      )}

      <AnimatePresence>
        {step === "results" && offers.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <p className="text-sm text-[var(--text-muted)] mb-3">
              {offers.length} fare{offers.length === 1 ? "" : "s"} · sorted by price
            </p>
            <div className="border-b border-[var(--border)] mb-8">
              {offers.map((offer, i) => (
                <motion.div
                  key={offer.offerId}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i * 0.04, 0.4) }}
                  className="border-t border-[var(--border)] py-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[var(--accent)] glass px-2 py-0.5 rounded-full">
                        {offer.airlineCode}
                      </span>
                      <span className="font-semibold text-sm">{offer.airlineName}</span>
                      {offer.refundable && <span className="text-xs text-[var(--success)]">Refundable</span>}
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold">{money(offer.displayAmount, offer.displayCurrency)}</p>
                      <p className="text-xs text-[var(--text-dim)]">total · {offer.passengerIds.length} pax</p>
                    </div>
                  </div>

                  <div className="space-y-2 mb-4">
                    {offer.flights.map((f, fi) => (
                      <div key={fi} className="flex items-center gap-3 text-sm">
                        <span className="text-xs text-[var(--text-dim)] uppercase w-16 shrink-0">
                          {f.isReturn ? "Return" : "Out"}
                        </span>
                        <span className="font-bold">{f.departure.airport}</span>
                        <span className="text-xs text-[var(--text-dim)]">{f.departure.time}</span>
                        <span className="flex-1 border-t border-dashed border-[var(--border-strong)]" />
                        <span className="text-xs text-[var(--text-dim)]">{f.duration}</span>
                        <span className="flex-1 border-t border-dashed border-[var(--border-strong)]" />
                        <span className="text-xs text-[var(--text-dim)]">{f.arrival.time}</span>
                        <span className="font-bold">{f.arrival.airport}</span>
                        <span className="text-xs text-[var(--accent)] w-14 text-right shrink-0">
                          {f.layovers.length > 0 ? `${f.layovers.length} stop` : ""}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-[var(--text-dim)]">
                      {offer.flights[0]?.airline} {offer.flights[0]?.flightNumber} · fare held until {offer.expiresAt.slice(11, 16)} UTC
                    </span>
                    <Button onClick={() => selectOffer(offer)} className="!px-5 !py-2">
                      Select
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {step === "checkout" && selected && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="glass-strong rounded-2xl p-6 mb-6">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <p className="text-xs uppercase tracking-wider text-[var(--accent)]">Selected fare</p>
                  <h2 className="text-xl font-semibold mt-1">
                    {stripCode(origin) || selected.flights[0]?.departure.airport} → {stripCode(destination) || selected.flights[0]?.arrival.airport}
                  </h2>
                  <p className="text-sm text-[var(--text-muted)] mt-1">
                    {selected.airlineName} · {CABIN_OPTIONS.find((c) => c.value === cabin)?.label}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs text-[var(--text-dim)] uppercase">Total</p>
                  <p className="text-2xl font-bold">{money(selected.displayAmount, selected.displayCurrency)}</p>
                </div>
              </div>
              <div className="space-y-2">
                {selected.flights.map((f, fi) => (
                  <div key={fi} className="glass rounded-xl p-3 text-sm flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="text-xs text-[var(--text-dim)] uppercase">{f.isReturn ? "Return" : "Outbound"}</span>
                    <span className="font-medium">
                      {f.airline} {f.flightNumber}
                    </span>
                    <span>
                      {f.departure.airport} {f.departure.time} → {f.arrival.airport} {f.arrival.time}
                    </span>
                    <span className="text-xs text-[var(--text-dim)]">
                      {f.departure.date} · {f.duration}{f.layovers.length > 0 ? ` · ${f.layovers.length} stop` : ""}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {passengers.map((p, i) => (
              <div key={i} id={`pax-${i}`} className="border-t border-[var(--border)] pt-6 pb-2 mb-2 scroll-mt-24">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <h3 className="font-display text-lg leading-tight">
                    {i === 0 ? "Lead traveller" : `Traveller ${i + 1}`}
                  </h3>
                  {savedPassengers.length > 0 && (
                    <label className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
                      <span className="hidden sm:inline">Fill from saved</span>
                      <select
                        aria-label={`Fill traveller ${i + 1} from a saved passenger`}
                        value=""
                        onChange={(e) => e.target.value && applySaved(i, e.target.value)}
                        className="rounded-lg bg-[var(--surface-solid)] border border-[var(--border-strong)] px-3 py-1.5 text-sm text-[var(--text)] cursor-pointer"
                      >
                        <option value="">Choose…</option>
                        {savedPassengers.map((sp) => (
                          <option key={sp.id} value={sp.id}>
                            {(TITLE_OPTIONS.find((t) => t.value === sp.title)?.label ?? "") +
                              " " +
                              sp.givenName +
                              " " +
                              sp.familyName +
                              (sp.isSelf ? " (you)" : "")}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
                <div className="grid sm:grid-cols-3 gap-4 mb-4">
                  <Select label="Title" value={p.title} onChange={(v) => setPassenger(i, "title", v)} options={TITLE_OPTIONS} placeholder="Title" />
                  <FloatingInput id={`given-${i}`} label="First name" value={p.givenName} onChange={(e) => setPassenger(i, "givenName", e.target.value)} />
                  <FloatingInput id={`family-${i}`} label="Last name" value={p.familyName} onChange={(e) => setPassenger(i, "familyName", e.target.value)} />
                </div>
                <div className="grid sm:grid-cols-2 gap-4 mb-4">
                  <FloatingInput id={`dob-${i}`} label="Date of birth" type="date" max={today} value={p.bornOn} onChange={(e) => setPassenger(i, "bornOn", e.target.value)} />
                  <Select label="Gender (travel document)" value={p.gender} onChange={(v) => setPassenger(i, "gender", v)} options={GENDER_OPTIONS} placeholder="Select" />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <FloatingInput id={`email-${i}`} label="Email" type="email" value={p.email} onChange={(e) => setPassenger(i, "email", e.target.value)} />
                  <FloatingInput id={`phone-${i}`} label="Phone (+44…)" type="tel" value={p.phoneNumber} onChange={(e) => setPassenger(i, "phoneNumber", e.target.value)} />
                </div>
              </div>
            ))}

            <div className="border-t border-[var(--border)] pt-6 mb-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-[var(--text-dim)] uppercase mb-1">Pay now</p>
                  <p className="text-2xl font-bold text-[var(--accent)]">{money(selected.displayAmount, selected.displayCurrency)}</p>
                  {!selected.liveMode && (
                    <p className="text-xs text-[var(--text-dim)] mt-1">Test booking — no money moves, no ticket is issued.</p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <Button variant="outline" onClick={() => { setStep("results"); setError(""); setNotice(""); }}>
                    ← Back to fares
                  </Button>
                  <Button onClick={book} loading={booking}>
                    {booking ? "Booking…" : "Book now"}
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
