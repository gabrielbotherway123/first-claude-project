import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui";
import { AutoCalendar } from "@/components/auto-calendar";
import { getDuffelETickets } from "@/lib/duffel";
import type { FlightDetail } from "@/lib/types";

export const metadata = { title: "Flight booked · MoveExec" };

const TITLE_LABELS: Record<string, string> = { mr: "Mr", mrs: "Mrs", ms: "Ms", miss: "Miss" };

type PaxRow = { title?: string; givenName?: string; familyName?: string };

function parseJsonArray<T>(raw: string): T[] {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? (v as T[]) : [];
  } catch {
    return [];
  }
}

/** Google Calendar "add event" template link built from the booked flight. */
function calendarUrl(order: {
  originCity: string;
  destinationCity: string;
  departureDate: string;
  returnDate: string | null;
  airlineName: string;
  bookingReference: string;
}): string {
  const start = order.departureDate.replace(/-/g, "");
  const endBase = order.returnDate || order.departureDate;
  const end = new Date(endBase);
  end.setDate(end.getDate() + 1); // Google end date is exclusive for all-day
  const endStr = end.toISOString().slice(0, 10).replace(/-/g, "");
  const qs = new URLSearchParams({
    action: "TEMPLATE",
    text: `Trip to ${order.destinationCity}`,
    dates: `${start}/${endStr}`,
    details:
      `MoveExec booking\nRoute: ${order.originCity} → ${order.destinationCity}\n` +
      `Airline: ${order.airlineName}\nReference: ${order.bookingReference || "pending"}`,
    location: order.destinationCity,
  });
  return `https://calendar.google.com/calendar/render?${qs.toString()}`;
}

export default async function FlightOrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { orderId } = await params;
  const sp = await searchParams;
  const hotelParam = Array.isArray(sp.hotel) ? sp.hotel[0] : sp.hotel;
  const session = await auth();
  if (!session?.user?.id) redirect("/sign-in");

  const order = await prisma.flightOrder.findUnique({ where: { id: orderId } });

  if (!order || order.userId !== session.user.id) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-4">
        <p className="text-[var(--danger)]">Flight order not found.</p>
        <Link href="/">
          <Button variant="outline">← Plan a trip</Button>
        </Link>
      </div>
    );
  }

  // Tickets: real e-ticket numbers come from Duffel in live mode and appear
  // automatically once the airline issues them; test mode shows a clear
  // placeholder so the flow is complete end-to-end.
  const passengers = parseJsonArray<PaxRow>(order.passengers);
  const flights = parseJsonArray<FlightDetail>(order.flights);
  const outbound = flights.find((f) => !f.isReturn) ?? flights[0];
  const etickets = order.liveMode ? await getDuffelETickets(order.duffelOrderId) : [];

  // Resolve the hotel outcome passed from the combined "Book now".
  let hotelOrder: { id: string; accommodationName: string } | null = null;
  if (hotelParam && hotelParam !== "stays_disabled" && hotelParam !== "failed") {
    const h = await prisma.hotelOrder.findUnique({ where: { id: hotelParam } });
    if (h && h.userId === session.user.id) hotelOrder = { id: h.id, accommodationName: h.accommodationName };
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 fade-in-up">
      <div className="glass-strong rounded-2xl p-8 text-center mb-6">
        <div className="inline-flex items-center gap-2 text-[var(--success)] mb-3">
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <circle cx="12" cy="12" r="9" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.5 12.5l2.5 2.5 4.5-5" />
          </svg>
          <span className="text-sm font-medium">Booking confirmed</span>
        </div>
        <h1 className="font-display text-[clamp(1.9rem,2.6vw,2.8rem)] leading-tight mb-2">{order.originCity} → {order.destinationCity}</h1>
        <p className="text-[var(--text-muted)]">{order.airlineName} · {order.departureDate}</p>
        <div className="mt-5 inline-block glass rounded-xl px-6 py-3">
          <p className="text-xs text-[var(--text-dim)] uppercase tracking-wider mb-1">Booking reference</p>
          <p className="text-2xl font-bold font-mono tracking-widest text-[var(--accent)]">
            {order.bookingReference || "Pending"}
          </p>
          {!order.bookingReference && (
            <p className="text-xs text-[var(--text-dim)] mt-1">
              Not yet issued by the airline — check your confirmation email shortly.
            </p>
          )}
        </div>
        {!order.liveMode && (
          <p className="text-xs text-[var(--text-dim)] mt-4">
            Test-mode booking — a real order was created via the Duffel API, but no real ticket was issued and no money moved.
          </p>
        )}
        {/* Auto-adds the trip to Google Calendar (no button). */}
        <AutoCalendar orderId={order.id} url={calendarUrl(order)} />
      </div>

      {/* E-tickets — one boarding-pass-style stub per traveller. */}
      {passengers.length > 0 && (
        <div className="mb-6">
          <div className="flex items-end justify-between gap-3 mb-3">
            <h2 className="font-display text-[clamp(1.3rem,1.8vw,1.7rem)] leading-tight">
              {passengers.length > 1 ? "Your tickets" : "Your ticket"}
            </h2>
            <span className="text-xs text-[var(--text-dim)]">
              {order.liveMode ? "E-ticket" : "Test mode — sample ticket"}
            </span>
          </div>

          <div className="space-y-4">
            {passengers.map((pax, i) => {
              const name = `${TITLE_LABELS[pax.title ?? ""] ?? ""} ${pax.givenName ?? ""} ${pax.familyName ?? ""}`.trim();
              const ticket = order.liveMode ? etickets[i]?.ticketNumber ?? null : null;
              return (
                <div
                  key={i}
                  className="rounded-2xl overflow-hidden border border-[var(--border-strong)] bg-[var(--surface-solid)] grid grid-cols-1 sm:grid-cols-[1fr_auto]"
                >
                  {/* Main */}
                  <div className="p-5 sm:p-6">
                    <p className="text-xs uppercase tracking-[0.12em] text-[var(--text-dim)] mb-1">Passenger</p>
                    <p className="font-display text-lg leading-tight mb-4">{name || "Traveller"}</p>

                    <div className="flex items-center gap-4">
                      <div>
                        <p className="font-display text-2xl leading-none">{order.originCity.replace(/\s*\(.*\)/, "")}</p>
                        {outbound && <p className="text-xs text-[var(--text-dim)] mt-1">{outbound.departure.time}</p>}
                      </div>
                      <div className="flex-1 flex items-center gap-1 text-[var(--accent)]">
                        <span className="h-px flex-1 bg-[var(--border-strong)]" />
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2 16l20-6-9 11-2.5-6L2 16z" />
                        </svg>
                        <span className="h-px flex-1 bg-[var(--border-strong)]" />
                      </div>
                      <div className="text-right">
                        <p className="font-display text-2xl leading-none">{order.destinationCity.replace(/\s*\(.*\)/, "")}</p>
                        {outbound && <p className="text-xs text-[var(--text-dim)] mt-1">{outbound.arrival.time}</p>}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-x-6 gap-y-1 mt-4 text-xs text-[var(--text-muted)]">
                      <span>{order.airlineName}{outbound ? ` · ${outbound.airline} ${outbound.flightNumber}` : ""}</span>
                      <span>{order.departureDate}</span>
                      <span className="capitalize">{order.cabinClass.replace("_", " ")}</span>
                    </div>
                  </div>

                  {/* Stub — perforated edge */}
                  <div className="border-t sm:border-t-0 sm:border-l border-dashed border-[var(--border-strong)] p-5 sm:p-6 flex flex-col justify-center sm:min-w-[11rem] bg-[var(--accent-soft)]/30">
                    <p className="text-xs uppercase tracking-[0.12em] text-[var(--text-dim)] mb-1">E-ticket no.</p>
                    {ticket ? (
                      <p className="font-mono text-sm font-bold tracking-wide text-[var(--accent)] break-all">{ticket}</p>
                    ) : order.liveMode ? (
                      <p className="font-mono text-sm text-[var(--text-muted)]">Issuing…</p>
                    ) : (
                      <p className="font-mono text-sm text-[var(--text-dim)]">— pending —</p>
                    )}
                    <p className="text-xs text-[var(--text-dim)] mt-2">
                      Ref{" "}
                      <span className="font-mono text-[var(--text-muted)]">{order.bookingReference || "pending"}</span>
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-xs text-[var(--text-dim)] mt-3">
            {order.liveMode
              ? etickets.length === 0
                ? "Your e-ticket number is issued by the airline shortly after booking — it will appear here automatically. A copy is also emailed to the lead traveller."
                : "Present this e-ticket number with photo ID at check-in. A copy has been emailed to the lead traveller."
              : "This is a sample ticket. In test mode no real ticket is issued — on a live Duffel account the airline's e-ticket number drops in here automatically once issued."}
          </p>
        </div>
      )}

      {/* Hotel outcome from the combined booking. */}
      {hotelParam && (
        <div className="glass-strong rounded-2xl p-5 mb-6 text-center">
          {hotelOrder ? (
            <p className="text-sm">
              Hotel booked too —{" "}
              <Link href={`/hotels/orders/${hotelOrder.id}`} className="text-[var(--accent)] hover:underline">
                {hotelOrder.accommodationName}
              </Link>
            </p>
          ) : hotelParam === "stays_disabled" ? (
            <p className="text-sm text-[var(--text-muted)]">
              Your flight is booked. The hotel couldn&apos;t be booked because Duffel Stays isn&apos;t enabled on this account yet — activate it in your Duffel dashboard and hotels will book automatically.
            </p>
          ) : (
            <p className="text-sm text-[var(--text-muted)]">
              Your flight is booked. We couldn&apos;t secure a hotel automatically for this destination.
            </p>
          )}
        </div>
      )}

      <div className="text-center mt-8">
        <Link href="/trips">
          <Button variant="outline">My trips</Button>
        </Link>
      </div>
    </div>
  );
}
