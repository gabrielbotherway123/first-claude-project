import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui";

export const metadata = { title: "My Trips · MoveExec" };

export default async function TripsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/sign-in");

  const [trips, flightOrders, hotelOrders] = await Promise.all([
    prisma.trip.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      include: { booking: { include: { plan: true } } },
    }),
    prisma.flightOrder.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.hotelOrder.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
      <div className="flex items-end justify-between gap-4 mb-10">
        <h1 className="font-display text-[clamp(2rem,3vw,3rem)] leading-[1.02]">Your trips</h1>
        <Link href="/">
          <Button>New trip</Button>
        </Link>
      </div>

      {trips.length === 0 ? (
        <div className="glass-strong rounded-2xl p-12 text-center fade-in-up">
          <h2 className="text-xl font-semibold mb-2">No trips yet</h2>
          <p className="text-[var(--text-muted)] mb-6">Plan your first journey to get started.</p>
          <Link href="/">
            <Button>Plan a trip</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {trips.map((trip, i) => {
            let destinations: string[] = [];
            try {
              const parsed = JSON.parse(trip.destinations);
              if (Array.isArray(parsed)) destinations = parsed;
            } catch {
              // fall through with an empty list rather than 500ing the page
            }
            const booked = Boolean(trip.booking);
            const href = booked ? `/booking/${trip.booking!.id}` : `/plans/${trip.id}`;
            return (
              <Link key={trip.id} href={href}>
                <div
                  className="glass-strong rounded-2xl p-5 flex items-center gap-5 hover:border-[var(--accent)] transition-colors fade-in-up"
                  style={{ animationDelay: `${i * 0.05}s` }}
                >
                  <div className="w-11 h-11 rounded-xl border border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2 16l20-6-9 11-2.5-6L2 16z" />
                    </svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold truncate">
                      {trip.originCity.replace(/\s*\(.*\)/, "")} →{" "}
                      {destinations.map((d) => d.replace(/\s*\(.*\)/, "")).join(" → ")}
                    </p>
                    <p className="text-sm text-[var(--text-dim)]">
                      {trip.departureDate} – {trip.returnDate} · {trip.numberOfNights} nights ·{" "}
                      {trip.numberOfTravellers} {trip.numberOfTravellers === 1 ? "traveller" : "travellers"}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    {booked ? (
                      <>
                        <span className="inline-block px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--success)]/15 text-[var(--success)] mb-1">
                          Booked
                        </span>
                        <p className="text-sm text-[var(--text-muted)]">
                          {trip.currency} {trip.booking!.plan.totalCost.toLocaleString()}
                        </p>
                        <p className="text-xs text-[var(--text-dim)] font-mono">
                          {trip.booking!.reference}
                        </p>
                      </>
                    ) : (
                      <span className="inline-block px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--accent-soft)] text-[var(--accent)]">
                        Review options
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {flightOrders.length > 0 && (
        <div className="mt-10">
          <div className="flex items-end justify-between mb-5">
            <div>
              <h2 className="text-xl font-semibold tracking-tight">Flight bookings</h2>
              <p className="text-[var(--text-muted)] mt-1 text-sm">
                Flights booked directly through MoveExec.
              </p>
            </div>
            <Link href="/flights">
              <Button variant="outline">+ Book a flight</Button>
            </Link>
          </div>
          <div className="space-y-3">
            {flightOrders.map((order, i) => (
              <Link key={order.id} href={`/flights/orders/${order.id}`}>
                <div
                  className="glass-strong rounded-2xl p-5 flex items-center gap-5 hover:border-[var(--accent)] transition-colors fade-in-up"
                  style={{ animationDelay: `${i * 0.05}s` }}
                >
                  <div className="w-11 h-11 rounded-xl border border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2 16l20-6-9 11-2.5-6L2 16z" />
                    </svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold truncate">
                      {order.originCity} → {order.destinationCity}
                    </p>
                    <p className="text-sm text-[var(--text-dim)]">
                      {order.departureDate}
                      {order.returnDate ? ` – ${order.returnDate}` : " · one-way"} · {order.airlineName}
                      {order.liveMode ? "" : " · test"}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-block px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--success)]/15 text-[var(--success)] mb-1 capitalize">
                      {order.status}
                    </span>
                    <p className="text-sm text-[var(--text-muted)]">
                      {order.currency} {order.totalAmount.toLocaleString()}
                    </p>
                    <p className="text-xs text-[var(--text-dim)] font-mono">{order.bookingReference || "Pending"}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {hotelOrders.length > 0 && (
        <div className="mt-10">
          <div className="flex items-end justify-between mb-5">
            <div>
              <h2 className="text-xl font-semibold tracking-tight">Hotel bookings</h2>
              <p className="text-[var(--text-muted)] mt-1 text-sm">
                Stays booked directly through MoveExec.
              </p>
            </div>
          </div>
          <div className="space-y-3">
            {hotelOrders.map((order, i) => (
              <Link key={order.id} href={`/hotels/orders/${order.id}`}>
                <div
                  className="glass-strong rounded-2xl p-5 flex items-center gap-5 hover:border-[var(--accent)] transition-colors fade-in-up"
                  style={{ animationDelay: `${i * 0.05}s` }}
                >
                  <div className="w-11 h-11 rounded-xl border border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 18v-6a2 2 0 012-2h14a2 2 0 012 2v6M3 18h18M3 18v2m18-2v2M7 10V8a2 2 0 012-2h6a2 2 0 012 2v2" />
                    </svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold truncate">{order.accommodationName}</p>
                    <p className="text-sm text-[var(--text-dim)]">
                      {order.city} · {order.checkInDate} – {order.checkOutDate}
                      {order.liveMode ? "" : " · test"}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-block px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--success)]/15 text-[var(--success)] mb-1 capitalize">
                      {order.status}
                    </span>
                    <p className="text-sm text-[var(--text-muted)]">
                      {order.currency} {order.totalAmount.toLocaleString()}
                    </p>
                    <p className="text-xs text-[var(--text-dim)] font-mono">{order.bookingReference || "Pending"}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
