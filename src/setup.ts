// The "Set up Ilé for your family" page: turns what a family types into a household.json the agent accepts.
// Runs in the browser (bundled into docs/setup.js) and in tests. It sends nothing anywhere.
import { getAddress, isAddress } from "viem";
import { parseHousehold, type Bill, type Household, type Schedule } from "./household.js";

/** household.json as written to disk: like Ilé's own, without the optional `active` flag. */
export type HouseholdFile = Omit<Household, "bills"> & { bills: Omit<Bill, "active">[] };

export interface PersonInput { name: string; relation: string; wallet: string }
export interface BillInput { label: string; person: number; naira: string; when: Schedule }
export interface SetupInput {
  family: string;
  sender: string;
  people: PersonInput[];
  bills: BillInput[];
  maxPerBillUsd: string;
  maxPerMonthUsd: string;
}

/** A message tied to one field, such as "people.1.wallet", so the page can show it under that field. */
export interface Note { field: string; message: string }

export interface SetupResult {
  /** Set only when there are no problems and the agent's own parser accepts the file. */
  household: HouseholdFile | null;
  /** Must be fixed before the file can be built. */
  problems: Note[];
  /** Worth knowing, but the file is still valid (dollar amounts move with the rate). */
  warnings: Note[];
}

/** The rate margin the agent allows below the official rate; the page does not ask for it. */
const SPREAD_PCT = 3;

/** "Mum's shop" → "mum-s-shop": the lowercase id the agent requires. */
export function slug(text: string, fallback: string): string {
  const s = text.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 36).replace(/-+$/, "");
  return /^[a-z0-9]/.test(s) ? s : fallback;
}

function unique(id: string, taken: Set<string>): string {
  let out = id;
  for (let n = 2; taken.has(out); n++) out = `${id}-${n}`;
  taken.add(out);
  return out;
}

/** "₦5,000", "5000", "5 000" → 5000. Anything else, including fractions of a naira, → undefined. */
export function parseNaira(text: string): number | undefined {
  const t = text.replace(/[₦,\s]/g, "").replace(/^ngn/i, "");
  if (!/^\d+$/.test(t)) return undefined;
  const n = Number(t);
  return n > 0 && Number.isSafeInteger(n) ? n : undefined;
}

/** "$3", "3.50" → 3.5. */
export function parseDollars(text: string): number | undefined {
  const t = text.replace(/[$,\s]/g, "").replace(/^usd₮?/i, "");
  if (!/^\d+(\.\d{1,6})?$/.test(t)) return undefined;
  const n = Number(t);
  return n > 0 ? n : undefined;
}

export function buildHousehold(input: SetupInput, nairaPerDollar?: number): SetupResult {
  const problems: Note[] = [];
  const warnings: Note[] = [];
  const need = (field: string, message: string) => problems.push({ field, message });

  if (!input.family.trim()) need("family", "Give your household a name, such as \"The Okafor household, Enugu\".");
  if (!input.sender.trim()) need("sender", "Say who is sending, such as \"Chidi (Toronto)\".");

  const ids = new Set<string>();
  const recipients = input.people.map((p, i) => {
    const wallet = p.wallet.trim();
    if (!p.name.trim()) need(`people.${i}.name`, "Add this person's name.");
    if (!wallet) need(`people.${i}.wallet`, "Add this person's Celo wallet address.");
    else if (!/^0x[0-9a-fA-F]{40}$/.test(wallet)) need(`people.${i}.wallet`, "This isn't a full wallet address. It starts with 0x and has 40 more letters and digits.");
    else if (!isAddress(wallet)) need(`people.${i}.wallet`, "This address has a typo: its capital letters don't match. Copy it again from the wallet.");
    return {
      id: unique(slug(p.name, `person-${i + 1}`), ids),
      name: p.name.trim(),
      relation: p.relation.trim(),
      address: isAddress(wallet) ? getAddress(wallet) : (wallet as `0x${string}`), // only kept when valid: problems stop the build
    };
  });
  if (recipients.length === 0) need("people", "Add at least one person.");

  const perBill = parseDollars(input.maxPerBillUsd);
  const perMonth = parseDollars(input.maxPerMonthUsd);
  if (perBill === undefined) need("maxPerBillUsd", "Enter a dollar amount, such as 3.");
  if (perMonth === undefined) need("maxPerMonthUsd", "Enter a dollar amount, such as 20.");
  if (perBill !== undefined && perMonth !== undefined && perBill > perMonth) {
    need("maxPerBillUsd", "One bill can't be allowed more than the whole month.");
  }

  const billIds = new Set<string>();
  const bills = input.bills.map((b, i) => {
    const amount = parseNaira(b.naira);
    const who = recipients[b.person];
    if (!b.label.trim()) need(`bills.${i}.label`, "Say what this bill is for.");
    if (!who) need(`bills.${i}.person`, "Choose who receives this bill.");
    if (amount === undefined) need(`bills.${i}.naira`, "Enter whole naira, such as 5,000.");
    if (b.when.kind === "monthly" && !(Number.isInteger(b.when.day) && b.when.day >= 1 && b.when.day <= 31)) {
      need(`bills.${i}.when`, "Choose a day of the month from 1 to 31.");
    }
    if (b.when.kind === "once") {
      const d = b.when.date;
      const real = /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;
      if (!real) need(`bills.${i}.when`, "Choose a real date.");
    }
    if (amount !== undefined && nairaPerDollar && perBill !== undefined && amount / nairaPerDollar > perBill) {
      warnings.push({ field: `bills.${i}.naira`, message: `About $${(amount / nairaPerDollar).toFixed(2)} at today's rate, over your $${perBill} limit. The agent would refuse it.` });
    }
    return {
      id: unique(slug(`${who?.id ?? "bill"}-${b.label}`, `bill-${i + 1}`), billIds),
      label: b.label.trim(),
      category: "other",
      recipientId: who?.id ?? "",
      amountNgn: amount ?? 0,
      schedule: b.when,
      active: true,
    };
  });
  if (bills.length === 0) need("bills", "Add at least one bill.");

  if (nairaPerDollar && perMonth !== undefined) {
    const monthly = bills.filter((b) => b.schedule.kind === "monthly").reduce((n, b) => n + b.amountNgn, 0);
    if (monthly / nairaPerDollar > perMonth) {
      warnings.push({ field: "maxPerMonthUsd", message: `Your monthly bills come to about $${(monthly / nairaPerDollar).toFixed(2)}, over this limit. The agent would stop paying once it is reached.` });
    }
  }

  if (problems.length) return { household: null, problems, warnings };

  const draft: HouseholdFile = {
    name: input.family.trim(),
    sender: input.sender.trim(),
    recipients,
    bills: bills.map(({ active: _active, ...b }) => b),
    policy: { maxUsdtPerPayout: perBill!, maxUsdtPerMonth: perMonth!, maxSpreadPct: SPREAD_PCT },
  };
  try {
    parseHousehold(JSON.parse(JSON.stringify(draft))); // the agent's own check, on the exact bytes it will read
    return { household: draft, problems, warnings };
  } catch (e) {
    // Every rule the agent checks is checked above; this only fires if the two drift apart.
    return { household: null, problems: [{ field: "file", message: (e as Error).message }], warnings };
  }
}

/** The file to download, formatted like Ilé's own household.json. */
export function householdJson(h: HouseholdFile): string {
  return `${JSON.stringify(h, null, 2)}\n`;
}

/** Naira sent by monthly bills in a month, and the one-off bills, for the summary card. */
export function summarize(h: HouseholdFile): { monthlyNgn: number; once: { label: string; amountNgn: number; date: string }[] } {
  let monthlyNgn = 0;
  const once: { label: string; amountNgn: number; date: string }[] = [];
  for (const b of h.bills) {
    if (b.schedule.kind === "monthly") monthlyNgn += b.amountNgn;
    else once.push({ label: b.label, amountNgn: b.amountNgn, date: b.schedule.date });
  }
  return { monthlyNgn, once };
}
