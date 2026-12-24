"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FloatingInput, FloatingSelect, GlassCard, Button } from "@/components/ui";
import { savePassengerAction, deletePassengerAction } from "@/app/actions/passengers";
import type { SavedPassenger } from "@/lib/types";

const TITLES = [
  { value: "mr", label: "Mr" },
  { value: "mrs", label: "Mrs" },
  { value: "ms", label: "Ms" },
  { value: "miss", label: "Miss" },
];
const GENDERS = [
  { value: "m", label: "Male" },
  { value: "f", label: "Female" },
];

type Draft = {
  id?: string;
  title: string;
  givenName: string;
  familyName: string;
  bornOn: string;
  gender: string;
};

const EMPTY: Draft = { title: "mr", givenName: "", familyName: "", bornOn: "", gender: "m" };

function labelFor(p: SavedPassenger) {
  const t = TITLES.find((x) => x.value === p.title)?.label ?? "";
  return `${t} ${p.givenName} ${p.familyName}`.trim();
}

export function TravellersSection({
  initial,
  fallbackName,
}: {
  initial: SavedPassenger[];
  fallbackName?: string;
}) {
  const initialSelf = initial.find((p) => p.isSelf) ?? null;
  const [self, setSelf] = useState<SavedPassenger | null>(initialSelf);
  const [companions, setCompanions] = useState<SavedPassenger[]>(
    initial.filter((p) => !p.isSelf)
  );

  // Seed the "you" form from the saved self row, or from the profile name.
  const [nameFirst = "", nameRest = ""] = (fallbackName ?? "").split(/\s+/).length > 1
    ? [
        (fallbackName ?? "").split(/\s+/)[0],
        (fallbackName ?? "").split(/\s+/).slice(1).join(" "),
      ]
    : [fallbackName ?? "", ""];

  const [selfDraft, setSelfDraft] = useState<Draft>(
    initialSelf
      ? { ...initialSelf }
      : { ...EMPTY, givenName: nameFirst, familyName: nameRest }
  );

  return (
    <GlassCard strong className="p-6 space-y-5">
      <div>
        <h2 className="font-display text-[clamp(1.3rem,1.6vw,1.6rem)] leading-tight">Travellers</h2>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Saved once, filled in automatically when you book.
        </p>
      </div>

      {/* You */}
      <div className="rounded-2xl border border-[var(--border)] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold">You</span>
          {self && (
            <span className="text-xs text-[var(--success)] border border-[var(--success)]/30 rounded-full px-2 py-0.5">
              Auto-fills the lead traveller
            </span>
          )}
        </div>
        <PassengerFields draft={selfDraft} onChange={setSelfDraft} />
        <SaveRow
          onSaved={(p) => {
            setSelf(p);
            setSelfDraft({ ...p });
          }}
          build={() => ({ ...selfDraft, isSelf: true })}
          label="Save my details"
        />
      </div>

      {/* Companions */}
      <div className="space-y-3">
        <p className="text-sm font-semibold">Other travellers</p>
        {companions.length === 0 && (
          <p className="text-sm text-[var(--text-dim)]">
            Add family or colleagues so you can pick them when booking for more than one.
          </p>
        )}
        {companions.map((p) => (
          <CompanionRow
            key={p.id}
            passenger={p}
            onUpdated={(np) =>
              setCompanions((prev) => prev.map((x) => (x.id === np.id ? np : x)))
            }
            onRemoved={(id) => setCompanions((prev) => prev.filter((x) => x.id !== id))}
          />
        ))}
        <AddCompanion onAdded={(p) => setCompanions((prev) => [...prev, p])} />
      </div>
    </GlassCard>
  );
}

function PassengerFields({
  draft,
  onChange,
}: {
  draft: Draft;
  onChange: (d: Draft) => void;
}) {
  const set = (patch: Partial<Draft>) => onChange({ ...draft, ...patch });
  return (
    <div className="grid sm:grid-cols-2 gap-3">
      <FloatingSelect
        label="Title"
        value={draft.title}
        onChange={(e) => set({ title: e.target.value })}
      >
        {TITLES.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </FloatingSelect>
      <FloatingSelect
        label="Gender"
        value={draft.gender}
        onChange={(e) => set({ gender: e.target.value })}
      >
        {GENDERS.map((g) => (
          <option key={g.value} value={g.value}>
            {g.label}
          </option>
        ))}
      </FloatingSelect>
      <FloatingInput
        label="Given name"
        value={draft.givenName}
        onChange={(e) => set({ givenName: e.target.value })}
      />
      <FloatingInput
        label="Family name"
        value={draft.familyName}
        onChange={(e) => set({ familyName: e.target.value })}
      />
      <FloatingInput
        label="Date of birth"
        type="date"
        className="sm:col-span-2"
        value={draft.bornOn}
        onChange={(e) => set({ bornOn: e.target.value })}
      />
    </div>
  );
}

function SaveRow({
  build,
  onSaved,
  label,
}: {
  build: () => Parameters<typeof savePassengerAction>[0];
  onSaved: (p: SavedPassenger) => void;
  label: string;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  function submit() {
    setError(null);
    setOk(false);
    start(async () => {
      const res = await savePassengerAction(build());
      if (res.ok && res.passenger) {
        onSaved(res.passenger);
        setOk(true);
        setTimeout(() => setOk(false), 2500);
      } else {
        setError(res.error ?? "Couldn't save.");
      }
    });
  }

  return (
    <div className="flex items-center gap-3">
      <Button variant="outline" onClick={submit} loading={pending}>
        {label}
      </Button>
      <AnimatePresence>
        {ok && (
          <motion.span
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            className="text-sm text-[var(--success)]"
          >
            Saved
          </motion.span>
        )}
      </AnimatePresence>
      {error && <span className="text-sm text-[var(--danger)]">{error}</span>}
    </div>
  );
}

function CompanionRow({
  passenger,
  onUpdated,
  onRemoved,
}: {
  passenger: SavedPassenger;
  onUpdated: (p: SavedPassenger) => void;
  onRemoved: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Draft>({ ...passenger });
  const [removing, startRemove] = useTransition();

  if (editing) {
    return (
      <div className="rounded-2xl border border-[var(--border)] p-5 space-y-4">
        <PassengerFields draft={draft} onChange={setDraft} />
        <div className="flex items-center gap-3">
          <SaveRow
            label="Save"
            build={() => ({ ...draft, id: passenger.id })}
            onSaved={(p) => {
              onUpdated(p);
              setEditing(false);
            }}
          />
          <button
            type="button"
            onClick={() => {
              setDraft({ ...passenger });
              setEditing(false);
            }}
            className="text-sm text-[var(--text-muted)] hover:text-[var(--text)]"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-[var(--border)] px-5 py-3.5">
      <div className="min-w-0 flex-1">
        <p className="font-medium truncate">{labelFor(passenger)}</p>
        <p className="text-sm text-[var(--text-dim)]">Born {passenger.bornOn}</p>
      </div>
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="text-sm text-[var(--accent)] hover:underline"
      >
        Edit
      </button>
      <button
        type="button"
        disabled={removing}
        onClick={() =>
          startRemove(async () => {
            const res = await deletePassengerAction(passenger.id);
            if (res.ok) onRemoved(passenger.id);
          })
        }
        className="text-sm text-[var(--text-dim)] hover:text-[var(--danger)] disabled:opacity-50"
      >
        Remove
      </button>
    </div>
  );
}

function AddCompanion({ onAdded }: { onAdded: (p: SavedPassenger) => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>({ ...EMPTY });

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-sm text-[var(--accent)] hover:underline"
      >
        + Add traveller
      </button>
    );
  }

  return (
    <div className="rounded-2xl border border-[var(--border)] p-5 space-y-4">
      <PassengerFields draft={draft} onChange={setDraft} />
      <div className="flex items-center gap-3">
        <SaveRow
          label="Add traveller"
          build={() => ({ ...draft })}
          onSaved={(p) => {
            onAdded(p);
            setDraft({ ...EMPTY });
            setOpen(false);
          }}
        />
        <button
          type="button"
          onClick={() => {
            setDraft({ ...EMPTY });
            setOpen(false);
          }}
          className="text-sm text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
