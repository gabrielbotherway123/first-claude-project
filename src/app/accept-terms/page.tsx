import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/user";
import { acceptTermsAction } from "@/app/actions/terms";
import { TERMS_VERSION, TERMS_LAST_UPDATED } from "@/lib/legal";
import { Button } from "@/components/ui";

export const metadata = { title: "Agree to continue · MoveExec" };

const SUMMARY = [
  {
    heading: "MoveExec is a booking agent, not the airline or hotel",
    body: "We help you find and book travel supplied by third parties (airlines, hotels and their technology providers). Your booking is a contract between you and that supplier, under their fare rules and conditions.",
  },
  {
    heading: "We are not responsible for cancellations, delays or disruptions",
    body: "Cancelled or delayed flights, schedule changes, denied boarding, overbooking, lost baggage, or any supplier service failure are the responsibility of the supplier — not MoveExec. Our liability is limited to the fullest extent permitted by law.",
  },
  {
    heading: "Prices, availability and payment",
    body: "Fares and rates are set by suppliers, can change until a booking is confirmed, and may differ at checkout. Some bookings run in test mode where no ticket is issued and no money moves.",
  },
  {
    heading: "Your responsibilities",
    body: "You confirm you are 18+ and that the traveller details, passports, visas and health requirements you provide are accurate and your responsibility.",
  },
  {
    heading: "Your privacy",
    body: "We handle your personal data under our Privacy Policy and share booking details with the suppliers needed to fulfil your trip. You have rights over your data, including access and deletion.",
  },
];

export default async function AcceptTermsPage() {
  // getCurrentProfile redirects to /sign-in when there is no session.
  const profile = await getCurrentProfile();
  if (profile.acceptedTermsVersion === TERMS_VERSION) redirect("/");

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="max-w-2xl w-full">
        <div className="text-center mb-8">
          <span className="inline-flex w-12 h-12 rounded-2xl accent-gradient items-center justify-center text-[var(--accent-contrast)] font-bold text-xl mb-5">
            M
          </span>
          <h1 className="text-3xl font-semibold tracking-tight">Before you continue</h1>
          <p className="text-[var(--text-muted)] mt-2 max-w-md mx-auto">
            Please review and agree to the MoveExec Terms of Service and Privacy Policy to use the service.
          </p>
        </div>

        <div className="glass-strong rounded-2xl p-6 sm:p-7 space-y-5 mb-6">
          {SUMMARY.map((s) => (
            <div key={s.heading}>
              <h2 className="font-semibold text-sm">{s.heading}</h2>
              <p className="text-sm text-[var(--text-muted)] mt-1 leading-relaxed">{s.body}</p>
            </div>
          ))}
          <p className="text-xs text-[var(--text-dim)] pt-2 border-t border-[var(--border)]">
            This is a summary. It does not replace the full terms — read them in full before agreeing.{" "}
            <Link href="/terms" target="_blank" className="text-[var(--accent)] hover:underline">
              Read the full Terms of Service &amp; Privacy Policy →
            </Link>
          </p>
        </div>

        <form action={acceptTermsAction} className="glass-strong rounded-2xl p-6 sm:p-7">
          <label className="flex items-start gap-3 cursor-pointer mb-5">
            <input
              type="checkbox"
              name="agree"
              required
              className="mt-0.5 w-5 h-5 shrink-0 rounded border-[var(--border-strong)] accent-[var(--accent)]"
            />
            <span className="text-sm text-[var(--text-muted)] leading-relaxed">
              I have read, understood and agree to the{" "}
              <Link href="/terms" target="_blank" className="text-[var(--accent)] hover:underline">
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link href="/terms#privacy" target="_blank" className="text-[var(--accent)] hover:underline">
                Privacy Policy
              </Link>
              . I understand MoveExec is a booking agent and is not liable for supplier cancellations, delays or disruptions.
            </span>
          </label>
          <Button type="submit" className="w-full">
            Agree &amp; continue
          </Button>
          <p className="text-center text-xs text-[var(--text-dim)] mt-3">
            Version {TERMS_VERSION} · last updated {TERMS_LAST_UPDATED}
          </p>
        </form>
      </div>
    </div>
  );
}
