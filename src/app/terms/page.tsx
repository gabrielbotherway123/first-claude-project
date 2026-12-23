import Link from "next/link";
import {
  TERMS_EFFECTIVE_DATE,
  TERMS_LAST_UPDATED,
  TERMS_VERSION,
  OPERATOR_NAME,
  GOVERNING_LAW,
  LEGAL_CONTACT_EMAIL,
  PRIVACY_CONTACT_EMAIL,
} from "@/lib/legal";

export const metadata = {
  title: "Terms of Service & Privacy Policy · MoveExec",
  description: "The Terms of Service and Privacy Policy governing use of MoveExec.",
};

type Block = { p: string } | { ul: string[] };
interface Section {
  id?: string;
  n?: string;
  title: string;
  blocks: Block[];
}

const TERMS: Section[] = [
  {
    n: "1",
    title: "Agreement to these terms",
    blocks: [
      {
        p: `These Terms of Service together with the Privacy Policy below (collectively, the "Terms") form a binding agreement between you and ${OPERATOR_NAME} ("MoveExec", "we", "us", "our") and govern your access to and use of the MoveExec website, applications and services (the "Service"). By creating an account, agreeing when prompted, or otherwise using the Service, you confirm that you have read, understood and accept these Terms. If you do not agree, you must not use the Service.`,
      },
      {
        p: `We may ask you to re-confirm your acceptance when we make material changes to these Terms. Your continued use after a change takes effect constitutes acceptance of the updated Terms.`,
      },
    ],
  },
  {
    n: "2",
    title: "Definitions",
    blocks: [
      {
        ul: [
          `"Supplier" means the airline, hotel, accommodation provider, ground-transport operator or other travel provider that actually supplies a travel product, and any technology or consolidator platform (including Duffel) through which such products are made available.`,
          `"Booking" means a reservation, order or purchase of a travel product arranged through the Service.`,
          `"Supplier Terms" means the fare rules, conditions of carriage, booking conditions, cancellation and refund policies and other terms imposed by a Supplier.`,
          `"Content" means all text, data, prices, images, software and other material made available through the Service.`,
        ],
      },
    ],
  },
  {
    n: "3",
    title: "Eligibility",
    blocks: [
      {
        p: `You must be at least 18 years old and able to form a legally binding contract to use the Service. By using the Service you represent that you meet these requirements, that the information you provide is accurate and complete, and that you are authorised to make a Booking for every traveller included in it.`,
      },
    ],
  },
  {
    n: "4",
    title: "Your account and security",
    blocks: [
      {
        p: `You are responsible for maintaining the confidentiality of your account credentials and for all activity that occurs under your account. You agree to notify us promptly of any unauthorised use. We are not liable for any loss arising from unauthorised use of your account that is not caused by our own failure.`,
      },
    ],
  },
  {
    id: "role",
    n: "5",
    title: "The nature of our service — we are an agent, not the Supplier",
    blocks: [
      {
        p: `MoveExec is a travel intermediary. We help you search for, compare and book travel products that are owned, operated and supplied by third-party Suppliers. We are not an airline, hotel, carrier or travel operator, and we do not own, operate or control any flight, accommodation or other travel product.`,
      },
      {
        p: `When you make a Booking, you enter into a separate contract directly with the relevant Supplier (or with the platform that provides the product, such as Duffel). That contract, and the applicable Supplier Terms, govern the travel product itself — including availability, performance, changes, cancellations and refunds. We act only to arrange and facilitate the Booking. Where we present prices or availability, we do so based on information provided by Suppliers, which may change at any time until a Booking is confirmed.`,
      },
    ],
  },
  {
    n: "6",
    title: "Prices, currency and payment",
    blocks: [
      {
        p: `Prices and availability are set by Suppliers and are not guaranteed until a Booking is confirmed and (where applicable) issued. Prices may change between the time you view them and the time you book, including at checkout.`,
      },
      {
        ul: [
          `Currency amounts shown in a currency you select may be indicative conversions for display only; the Supplier may charge in its own currency, and your bank's conversion rate and fees may differ.`,
          `Certain Bookings may operate in a test or sandbox mode, in which no ticket or reservation is actually issued and no money changes hands. Where this is the case the Service will indicate it.`,
          `You authorise us and/or the relevant Supplier or payment processor to charge the total price shown for a Booking, including taxes, fees and any applicable service charges. You are responsible for all charges incurred under your account.`,
        ],
      },
    ],
  },
  {
    n: "7",
    title: "Changes, cancellations and refunds",
    blocks: [
      {
        p: `All changes, cancellations and refunds are governed by the applicable Supplier Terms. Many fares and rates are non-refundable or carry change and cancellation penalties set by the Supplier. We do not control, and cannot guarantee, any refund, credit, change or waiver.`,
      },
      {
        p: `Where we assist with a change or cancellation, we do so only as an agent passing your request to the Supplier; any refund is subject to the Supplier approving and remitting it. Any service fees charged by MoveExec are non-refundable except where required by law.`,
      },
    ],
  },
  {
    id: "liability-disruption",
    n: "8",
    title: "Travel disruptions and Supplier performance — exclusion of liability",
    blocks: [
      {
        p: `To the fullest extent permitted by law, MoveExec is not responsible or liable for the acts, errors, omissions, representations, warranties, breaches or negligence of any Supplier, or for any loss, injury, damage, cost or inconvenience arising from them. In particular, and without limitation, we are not responsible for:`,
      },
      {
        ul: [
          `cancelled, delayed, rescheduled, diverted or overbooked flights, or missed connections;`,
          `schedule changes, denied boarding, downgrades, or changes to aircraft, routing or accommodation;`,
          `lost, delayed, damaged or stolen baggage or belongings;`,
          `property that is closed, overbooked, misrepresented, or does not meet your expectations;`,
          `personal injury, illness, death, or property loss or damage occurring in connection with a travel product;`,
          `strikes, weather, mechanical issues, government actions, pandemics, or any other event outside our reasonable control.`,
        ],
      },
      {
        p: `Any rights or remedies you have in respect of such matters (including statutory passenger-rights compensation such as under EU/UK Regulation 261/2004, where applicable) are against the Supplier, and must be pursued with the Supplier under the Supplier Terms and applicable law. We will, where reasonable, help you contact the relevant Supplier, but we assume no liability for the outcome.`,
      },
    ],
  },
  {
    n: "9",
    title: "Travel documents, passports, visas, health and insurance",
    blocks: [
      {
        p: `It is your sole responsibility to ensure that you and every traveller hold valid passports, visas, permits, and meet all entry, transit, health and vaccination requirements for your itinerary. Names on a Booking must exactly match travel documents. We are not liable for any refusal of carriage or entry, or any loss, arising from a failure to meet these requirements. We strongly recommend that you obtain appropriate travel insurance.`,
      },
    ],
  },
  {
    n: "10",
    title: "Acceptable use",
    blocks: [
      {
        p: `You agree not to use the Service unlawfully or in any way that could harm MoveExec, its Suppliers or other users. You must not: make speculative, false or fraudulent Bookings; use another person's payment or identity without authority; scrape, data-mine, reverse engineer, overload or interfere with the Service; resell access to the Service; or infringe any third party's rights. We may refuse, cancel or restrict access where we reasonably suspect a breach or fraud.`,
      },
    ],
  },
  {
    n: "11",
    title: "Intellectual property",
    blocks: [
      {
        p: `The Service and its Content (excluding Supplier content and your own data) are owned by or licensed to MoveExec and are protected by intellectual-property laws. We grant you a limited, non-exclusive, non-transferable, revocable licence to use the Service for your own personal, non-commercial travel-planning and booking purposes. All other rights are reserved.`,
      },
    ],
  },
  {
    n: "12",
    title: "Disclaimers",
    blocks: [
      {
        p: `Except as expressly stated and to the fullest extent permitted by law, the Service and all Content are provided on an "as is" and "as available" basis without warranties of any kind, whether express or implied, including as to availability, accuracy, completeness, fitness for a particular purpose, or non-infringement. We do not warrant that the Service will be uninterrupted or error-free, or that prices, availability or other information supplied by Suppliers are accurate or current.`,
      },
    ],
  },
  {
    id: "liability",
    n: "13",
    title: "Limitation of liability",
    blocks: [
      {
        p: `To the fullest extent permitted by law, MoveExec and its operators, officers, employees and contractors will not be liable for any indirect, incidental, special, consequential, exemplary or punitive damages, or for any loss of profits, revenue, data, goodwill, or travel enjoyment, arising out of or relating to your use of (or inability to use) the Service or any Booking, whether based in contract, tort (including negligence), statute or otherwise, even if advised of the possibility of such damages.`,
      },
      {
        p: `To the fullest extent permitted by law, our total aggregate liability arising out of or relating to the Service and any Booking is limited to the greater of (a) the service fees (if any) actually paid by you to MoveExec for the Booking giving rise to the claim, or (b) NZD $100.`,
      },
      {
        p: `Nothing in these Terms excludes or limits any liability that cannot lawfully be excluded or limited, including liability for death or personal injury caused by our negligence, for fraud, or under mandatory consumer-protection laws (see "Your consumer rights" below).`,
      },
    ],
  },
  {
    n: "14",
    title: "Indemnification",
    blocks: [
      {
        p: `You agree to indemnify and hold harmless MoveExec and its operators from and against any claims, liabilities, damages, losses and expenses (including reasonable legal fees) arising out of or connected with your breach of these Terms, your misuse of the Service, your violation of any law or third-party right, or inaccurate information you provide.`,
      },
    ],
  },
  {
    n: "15",
    title: "Force majeure",
    blocks: [
      {
        p: `We are not liable for any failure or delay in performing our obligations where the failure or delay results from events beyond our reasonable control, including natural disasters, epidemics or pandemics, war, terrorism, civil unrest, strikes, government action, failures of Suppliers or third-party platforms, or outages of networks, hosting or utilities.`,
      },
    ],
  },
  {
    n: "16",
    title: "Suspension and termination",
    blocks: [
      {
        p: `We may suspend, restrict or terminate your access to the Service at any time, with or without notice, where we reasonably believe you have breached these Terms, created risk or legal exposure, or where required by law. You may stop using the Service at any time. Provisions that by their nature should survive termination (including disclaimers, limitations of liability, indemnities and governing law) survive.`,
      },
    ],
  },
  {
    n: "17",
    title: "Changes to these terms",
    blocks: [
      {
        p: `We may update these Terms from time to time. When we make material changes we will update the "last updated" date and version, and may require you to agree again before continuing to use the Service. The version in force at the time of a Booking governs that Booking.`,
      },
    ],
  },
  {
    id: "law",
    n: "18",
    title: "Governing law and disputes",
    blocks: [
      {
        p: `These Terms and any dispute arising out of or in connection with them or the Service are governed by the laws of ${GOVERNING_LAW}, without regard to conflict-of-laws rules, and the courts of ${GOVERNING_LAW} have non-exclusive jurisdiction. Before commencing any formal proceedings, you agree to first contact us and attempt in good faith to resolve the dispute informally.`,
      },
      {
        p: `If you are a consumer resident elsewhere, you may also benefit from any mandatory protections of the law of your country of residence, and nothing here deprives you of those protections where they apply.`,
      },
    ],
  },
  {
    id: "consumer",
    n: "19",
    title: "Your consumer rights",
    blocks: [
      {
        p: `Nothing in these Terms excludes, restricts or modifies any consumer guarantee, right or remedy that applies to you under mandatory law and cannot lawfully be excluded, including (where applicable) the New Zealand Consumer Guarantees Act 1993 and Fair Trading Act 1986, the Australian Consumer Law, and consumer-protection laws in the UK, EU and other jurisdictions. Where our liability for a failure to meet a consumer guarantee can lawfully be limited, it is limited to re-supplying the relevant service or paying the cost of having it re-supplied.`,
      },
    ],
  },
  {
    n: "20",
    title: "General",
    blocks: [
      {
        p: `These Terms are the entire agreement between you and MoveExec regarding the Service and supersede any prior agreement. If any provision is found unenforceable, the remaining provisions continue in effect. Our failure to enforce a provision is not a waiver. You may not assign these Terms without our consent; we may assign them to a successor. Headings are for convenience only.`,
      },
    ],
  },
  {
    n: "21",
    title: "Contact",
    blocks: [
      {
        p: `Questions about these Terms can be sent to ${LEGAL_CONTACT_EMAIL}.`,
      },
    ],
  },
];

const PRIVACY: Section[] = [
  {
    n: "1",
    title: "Overview and who is responsible",
    blocks: [
      {
        p: `This Privacy Policy explains how ${OPERATOR_NAME} ("MoveExec", "we") collects, uses, shares and protects personal information when you use the Service. MoveExec is the controller of the personal information processed through the Service. It forms part of the Terms.`,
      },
    ],
  },
  {
    n: "2",
    title: "Information we collect",
    blocks: [
      {
        ul: [
          `Account information: your name, email address, password (stored only as a secure hash), and authentication identifiers (for example, if you sign in with Google).`,
          `Profile and preferences: phone number, home airports, preferred airlines and loyalty numbers, cabin and hotel preferences and standing requirements you choose to save.`,
          `Traveller and guest details: names, dates of birth, gender, contact details and similar information for you and anyone you book for, as required to complete a Booking.`,
          `Booking information: itineraries, orders, references and related records.`,
          `Payment information: handled by Suppliers and payment processors; we do not store full card numbers.`,
          `Communications: messages you send us and emails we send you.`,
          `Technical and usage data: device, browser, IP address, and interactions with the Service, including via cookies and similar technologies.`,
        ],
      },
    ],
  },
  {
    n: "3",
    title: "How we use your information",
    blocks: [
      {
        ul: [
          `to provide the Service and to arrange, process and confirm your Bookings with Suppliers;`,
          `to create and manage your account and remember your preferences;`,
          `to communicate with you about Bookings, support and important notices;`,
          `to operate, secure, debug and improve the Service and prevent fraud and abuse;`,
          `to comply with legal obligations and enforce our Terms.`,
        ],
      },
    ],
  },
  {
    n: "4",
    title: "Legal bases for processing",
    blocks: [
      {
        p: `Where data-protection law such as the UK/EU GDPR applies, we process personal information on the following bases: performance of a contract with you (to provide the Service and complete Bookings); your consent (where asked, for example certain communications); our legitimate interests (to operate, secure and improve the Service), balanced against your rights; and compliance with legal obligations.`,
      },
    ],
  },
  {
    n: "5",
    title: "How we share your information",
    blocks: [
      {
        p: `We share personal information only as needed to run the Service, and we do not sell your personal information. Recipients may include:`,
      },
      {
        ul: [
          `Suppliers and travel platforms (including airlines, hotels and Duffel) to fulfil and manage your Bookings;`,
          `payment processors to take payment where applicable;`,
          `service providers that host and run the Service on our behalf, such as cloud hosting and database providers (for example, Vercel and Turso) and email delivery providers (for example, Resend), under appropriate confidentiality and data-processing obligations;`,
          `authorities, regulators or others where required by law, to protect our rights, or to prevent fraud or harm;`,
          `a successor entity in connection with a merger, acquisition or sale of assets.`,
        ],
      },
    ],
  },
  {
    n: "6",
    title: "International data transfers",
    blocks: [
      {
        p: `MoveExec and our service providers may process personal information in countries other than your own, including where data-protection laws differ. Where required, we rely on appropriate safeguards (such as standard contractual clauses) for such transfers.`,
      },
    ],
  },
  {
    n: "7",
    title: "Data retention",
    blocks: [
      {
        p: `We keep personal information for as long as needed to provide the Service, maintain your account and Booking records, comply with legal, tax and accounting obligations, resolve disputes and enforce our agreements. When no longer needed, we delete or anonymise it.`,
      },
    ],
  },
  {
    n: "8",
    title: "Your privacy rights",
    blocks: [
      {
        p: `Subject to applicable law, you may have the right to access, correct, delete, restrict or object to the processing of your personal information, to data portability, and to withdraw consent where processing is based on consent. You can exercise many of these by updating your profile or contacting us.`,
      },
      {
        p: `Depending on where you live, specific regimes may apply — including the UK/EU GDPR, the New Zealand Privacy Act 2020, and US state laws such as the California Consumer Privacy Act/CPRA. If you are in the UK/EU, you also have the right to lodge a complaint with your local data-protection supervisory authority. We do not discriminate against you for exercising your rights.`,
      },
    ],
  },
  {
    n: "9",
    title: "Cookies and similar technologies",
    blocks: [
      {
        p: `We use cookies and similar technologies that are necessary to operate the Service (for example, to keep you signed in and keep the Service secure), and, where applicable, to understand usage and improve the Service. You can control cookies through your browser settings; disabling essential cookies may stop parts of the Service from working.`,
      },
    ],
  },
  {
    n: "10",
    title: "Security",
    blocks: [
      {
        p: `We use reasonable technical and organisational measures to protect personal information, including encryption in transit and hashing of passwords. No method of transmission or storage is completely secure, however, and we cannot guarantee absolute security.`,
      },
    ],
  },
  {
    n: "11",
    title: "Children",
    blocks: [
      {
        p: `The Service is intended for adults and is not directed to children. We do not knowingly collect personal information from children under 18 (or the age of digital consent in your jurisdiction) except as part of traveller details provided by a responsible adult making a Booking. If you believe a child has provided us information improperly, contact us and we will delete it.`,
      },
    ],
  },
  {
    n: "12",
    title: "Changes to this policy",
    blocks: [
      {
        p: `We may update this Privacy Policy from time to time. We will update the "last updated" date and, for material changes, seek your agreement where required.`,
      },
    ],
  },
  {
    n: "13",
    title: "Contact and complaints",
    blocks: [
      {
        p: `For privacy questions or to exercise your rights, contact ${PRIVACY_CONTACT_EMAIL}. If you are not satisfied with our response, you may contact the data-protection authority in your country.`,
      },
    ],
  },
];

function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, i) =>
        "p" in b ? (
          <p key={i} className="text-sm text-[var(--text-muted)] leading-relaxed mb-3">
            {b.p}
          </p>
        ) : (
          <ul key={i} className="list-disc pl-5 space-y-1.5 mb-3">
            {b.ul.map((li, j) => (
              <li key={j} className="text-sm text-[var(--text-muted)] leading-relaxed">
                {li}
              </li>
            ))}
          </ul>
        )
      )}
    </>
  );
}

function Sections({ sections }: { sections: Section[] }) {
  return (
    <div className="space-y-7">
      {sections.map((s) => (
        <section key={s.title} id={s.id} className="scroll-mt-24">
          <h3 className="font-semibold mb-2">
            {s.n ? <span className="text-[var(--accent)] mr-2">{s.n}.</span> : null}
            {s.title}
          </h3>
          <Blocks blocks={s.blocks} />
        </section>
      ))}
    </div>
  );
}

export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-10 sm:py-14">
      <div className="mb-8">
        <Link href="/" className="text-sm text-[var(--text-muted)] hover:text-[var(--text)]">
          ← Back to MoveExec
        </Link>
      </div>

      <header className="mb-10">
        <p className="text-xs tracking-[0.3em] uppercase text-[var(--accent)] mb-3">Legal</p>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
          Terms of Service &amp; Privacy Policy
        </h1>
        <p className="text-[var(--text-muted)] mt-3">
          Effective {TERMS_EFFECTIVE_DATE} · last updated {TERMS_LAST_UPDATED} · version {TERMS_VERSION}
        </p>
        <p className="text-sm text-[var(--text-muted)] mt-4 leading-relaxed">
          These Terms govern your use of MoveExec. Please read them carefully — they include important
          limitations on our liability and explain that MoveExec is a booking agent, not the airline or
          hotel. By using MoveExec you agree to them.
        </p>
      </header>

      <div className="glass-strong rounded-2xl p-6 sm:p-8 mb-8">
        <h2 className="text-xl font-semibold mb-6">Terms of Service</h2>
        <Sections sections={TERMS} />
      </div>

      <div id="privacy" className="glass-strong rounded-2xl p-6 sm:p-8 scroll-mt-24">
        <h2 className="text-xl font-semibold mb-6">Privacy Policy</h2>
        <Sections sections={PRIVACY} />
      </div>

      <p className="text-xs text-[var(--text-dim)] text-center mt-8">
        © {new Date().getFullYear()} {OPERATOR_NAME}. All rights reserved.
      </p>
    </div>
  );
}
