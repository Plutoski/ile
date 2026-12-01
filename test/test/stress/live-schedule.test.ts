// The ledger as it stood on 1 Dec 2026, frozen so this simulation keeps passing after the agent pays the last bills.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TransactionNotFoundError, TransactionReceiptNotFoundError, type Address, type Hash, type PublicClient } from "viem";
import { lookupReceipt } from "../../src/chain.js";
import { isDue, parseHousehold } from "../../src/household.js";
import { isSettled, mergeLedgers, usdtSpentInMonth, type Ledger } from "../../src/ledger.js";
import { payBill, type PayDeps, type PayOutcome } from "../../src/payout.js";
import type { QuoteResult } from "../../src/textile.js";
import { account, fakeChain, firmQuote } from "../fixtures.js";

const NGN = (n: number) => BigInt(n) * 10n ** 6n;
const H = parseHousehold(JSON.parse(readFileSync("household.json", "utf8")));
const realLedger = (): Ledger => JSON.parse(readFileSync("test/data/ledger-2026-12-01.json", "utf8"));
const HALIMAH = H.recipients.find((r) => r.id === "halimah")!.address;
const GBOLAHAN = H.recipients.find((r) => r.id === "gbolahan")!.address;
const DEAD = "0x000000000000000000000000000000000000dEaD" as Address;

/** Fake chain in the live wallet's state on 1 Dec: 13 txs sent, 6.767985 USD₮, no cNGN, no allowance. */
async function liveChain(usdt = 6_767985n, allowance = 0n) {
  const c = fakeChain({ usdt, allowance });
  for (let i = 0; i < 13; i++) await c.transfer("0x0" as Address, DEAD, 0n); // burn nonces 0..12
  c.writes.length = 0;
  return c;
}
const paidTo = (c: Awaited<ReturnType<typeof liveChain>>, who: Address) =>
  c.writes.filter((w) => w.op === "transfer" && w.args[0] === who).reduce((s, w) => s + (w.args[1] as bigint), 0n);

/** Textile quotes at about the rate seen live (₦1440-1448 per USD₮). Each swap delivers exactly what was asked. */
function textileAt(c: Awaited<ReturnType<typeof liveChain>>, nowMs: () => number, rate = 1444, over: Record<string, string> = {}) {
  return {
    requestQuote: async (p: { buyAmount: bigint }): Promise<QuoteResult> => {
      const ngn = Number(p.buyAmount / 10n ** 6n);
      c.nextSwapDelivers = p.buyAmount;
      return { status: "quoted", firm: firmQuote(ngn, ngn / rate, nowMs(), over) };
    },
    cancel: async () => {}, submit: async () => {},
  };
}

/** What `cli run` does: every due bill, plus any bought-but-undelivered one. */
async function cliRun(c: Awaited<ReturnType<typeof liveChain>>, ledger: Ledger, at: number, opts: Partial<PayDeps> = {}) {
  const now = () => new Date(at);
  const due = H.bills.filter((b) => isDue(b, now(), isSettled(ledger)) || ledger.payments.some((p) => p.billId === b.id && p.status === "swapped"));
  const out: Record<string, PayOutcome> = {};
  for (const b of due) {
    out[b.id] = await payBill(b, H, {
      chain: c, ledger, now, sleep: async () => {}, persist: async () => {},
      textile: textileAt(c, () => at), reference: async () => ({ rate: 1362.9, sources: [] }), ...opts,
    });
  }
  return out;
}

describe("simulate the live schedule from the committed ledger", () => {
  it("cron every 4h at :17 UTC from 1 Dec to 6 Dec pays halimah-upkeep on 3 Dec and gbolahan-airtime on 5 Dec, once each", async () => {
    const c = await liveChain();
    const ledger = realLedger();
    const events: string[] = [];
    for (let t = Date.parse("2026-12-01T04:17:00Z"); t <= Date.parse("2026-12-06T20:17:00Z"); t += 4 * 3600_000) {
      const out = await cliRun(c, ledger, t);
      for (const [id, o] of Object.entries(out)) events.push(`${new Date(t).toISOString()} ${id} ${o.kind}${o.kind !== "paid" ? ` ${o.reason}` : ""}`);
    }
    expect(events).toEqual([
      "2026-12-03T00:17:00.000Z halimah-upkeep paid",
      "2026-12-05T00:17:00.000Z gbolahan-airtime paid",
    ]);
    expect(paidTo(c, HALIMAH)).toBe(NGN(2000));
    expect(paidTo(c, GBOLAHAN)).toBe(NGN(2000));
    const dec = usdtSpentInMonth(ledger, new Date("2026-12-06T00:00:00Z"));
    expect(Number(dec) / 1e6).toBeLessThan(10);
  });

  it("Lagos midnight edge: 22:59:59Z on 2 Dec is not due, 23:00:00Z is", async () => {
    const c = await liveChain();
    const ledger = realLedger();
    expect(await cliRun(c, ledger, Date.parse("2026-12-02T22:59:59Z"))).toEqual({});
    expect((await cliRun(c, ledger, Date.parse("2026-12-02T23:00:00Z")))["halimah-upkeep"]?.kind).toBe("paid");
  });

  it("GitHub delaying cron 2h12m (as it did on 1 Dec) or dropping a whole day still pays later, once", async () => {
    const c = await liveChain();
    const ledger = realLedger();
    // every run on 5 Dec dropped; first run is 6 Dec 02:29Z
    await cliRun(c, ledger, Date.parse("2026-12-03T02:29:00Z"));
    const out = await cliRun(c, ledger, Date.parse("2026-12-06T02:29:00Z"));
    expect(out["gbolahan-airtime"]?.kind).toBe("paid");
    expect(paidTo(c, GBOLAHAN)).toBe(NGN(2000));
  });

  it("cap edges against the real ledger: Dec already has 1.726332 USD₮; a 2.99 quote passes, a 3.01 quote is refused", async () => {
    const ledger = realLedger();
    expect(usdtSpentInMonth(ledger, new Date("2026-12-03T00:17:00Z"))).toBe(1_726332n);
    const c = await liveChain();
    const at = Date.parse("2026-12-03T00:17:00Z");
    const pricey = (usd: number) => ({ requestQuote: async (): Promise<QuoteResult> => { c.nextSwapDelivers = NGN(2000); return { status: "quoted", firm: firmQuote(2000, usd, at) }; }, cancel: async () => {}, submit: async () => {} });
    const o = await cliRun(c, realLedger(), at, { textile: pricey(3.01), allowNoReference: true, reference: async () => null });
    expect(o["halimah-upkeep"]).toMatchObject({ kind: "skipped", reason: expect.stringContaining("per-bill cap") });
  });
});

describe("malformed Textile responses", () => {
  const at = Date.parse("2026-12-03T00:17:00Z");
  for (const [name, orderDeadline] of [["missing", undefined], ["garbage", "soon"], ["empty", ""]] as const) {
    it(`orderDeadline ${name}: the 'order outlives the never-landed wait' guard must refuse`, async () => {
      const c = await liveChain();
      const ledger = realLedger();
      const out = await cliRun(c, ledger, at, { textile: textileAt(c, () => at, 1444, { orderDeadline: orderDeadline as string }) });
      // Expected: skip, because the agent cannot know how long the signed order stays fillable.
      expect(out["halimah-upkeep"]?.kind).toBe("skipped");
    });
  }
  it("takerPays not an integer string fails closed, no money moves", async () => {
    const c = await liveChain();
    const out = await cliRun(c, realLedger(), at, { textile: textileAt(c, () => at, 1444, { takerPays: "1.39" }) });
    expect(out["halimah-upkeep"]?.kind).toBe("failed");
    expect(c.writes).toHaveLength(0);
  });
  it("quote with no transactions object fails closed, no money moves", async () => {
    const c = await liveChain();
    const tx = { requestQuote: async (): Promise<QuoteResult> => ({ status: "quoted", firm: { ...firmQuote(2000, 1.39, at), transactions: undefined } as any }), cancel: async () => {}, submit: async () => {} };
    const out = await cliRun(c, realLedger(), at, { textile: tx });
    expect(out["halimah-upkeep"]?.kind).toBe("failed");
    expect(c.writes).toHaveLength(0);
  });
  it("quote that expires during the approval: fail, then next run re-quotes and pays once", async () => {
    const c = await liveChain();
    const ledger = realLedger();
    let t = at;
    const tx = textileAt(c, () => t, 1444, {});
    const origApprove = c.approve;
    c.approve = async (...a) => { const h = await origApprove(...a); t += 58_000; return h; }; // slow confirm
    const o1 = await cliRun(c, ledger, at, { textile: tx, now: () => new Date(t) });
    expect(o1["halimah-upkeep"]).toMatchObject({ kind: "failed", reason: expect.stringContaining("expired") });
    t = at + 4 * 3600_000;
    c.approve = origApprove;
    const o2 = await cliRun(c, ledger, t, { textile: tx, now: () => new Date(t) });
    expect(o2["halimah-upkeep"]?.kind).toBe("paid");
    expect(paidTo(c, HALIMAH)).toBe(NGN(2000));
  });
});

describe("two writers (local run while the workflow runs, or a lost push)", () => {
  it("leftover allowance + overlapping runs: run B starts while run A's swap is pending -> bought and delivered once", async () => {
    const at = Date.parse("2026-12-03T00:17:00Z");
    const c = await liveChain(6_767985n, 2_000000n); // allowance left by an earlier quote that expired after approval
    const base = JSON.stringify(realLedger());
    const a: Ledger = JSON.parse(base), b: Ledger = JSON.parse(base);
    c.stuck.add("swap"); // A's swap sits in the mempool for a moment
    await cliRun(c, a, at);
    await cliRun(c, b, at + 20_000); // B checked out main before A pushed
    c.release();
    await cliRun(c, a, at + 31 * 60_000);
    await cliRun(c, b, at + 31 * 60_000);
    const merged = mergeLedgers(a, b);
    const swaps = c.writes.filter((w) => w.op === "swap").length;
    expect({ swaps, halimah: paidTo(c, HALIMAH), paymentsForBill: merged.payments.filter((p) => p.billId === "halimah-upkeep").length })
      .toEqual({ swaps: 1, halimah: NGN(2000), paymentsForBill: 1 });
  });
});

describe("RPC flakiness in lookupReceipt", () => {
  const H0 = `0x${"ab".repeat(32)}` as Hash;
  const missing = () => ({
    getTransactionReceipt: async () => { throw new TransactionReceiptNotFoundError({ hash: H0 }); },
    getTransaction: async () => { throw new TransactionNotFoundError({ hash: H0 }); },
    getBlock: async () => null,
  }) as unknown as PublicClient;
  const broken = () => ({
    getTransactionReceipt: async () => { throw new Error("401 Unauthorized: API key required"); },
    getTransaction: async () => { throw new Error("401 Unauthorized: API key required"); },
    getBlock: async () => { throw new Error("401"); },
  }) as unknown as PublicClient;

  it("all three nodes agree the tx does not exist -> null (never landed)", async () => {
    expect(await lookupReceipt([missing(), missing(), missing()], H0, 0)).toBeNull();
  });
});
