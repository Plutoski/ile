import { describe, expect, it } from "vitest";
import { parseHousehold } from "../src/household.js";
import { buildHousehold, householdJson, parseNaira, slug, summarize, type SetupInput } from "../src/setup.js";

const MUM = "0x8a1F3c2B9e4D5a6F7b8C9d0E1f2A3b4C5d6Ec0E2".toLowerCase(); // any 40 hex digits, lowercase skips the checksum
const TOLU = "0x5d2e0000000000000000000000000000000a7a91";

const okafor = (): SetupInput => ({
  family: "The Okafor household, Enugu",
  sender: "Chidi (Toronto)",
  people: [
    { name: "Mum", relation: "mother", wallet: MUM },
    { name: "Tolu", relation: "brother", wallet: ` ${TOLU} ` },
  ],
  bills: [
    { label: "Electricity token", person: 0, naira: "₦5,000", when: { kind: "monthly", day: 1 } },
    { label: "School fees", person: 1, naira: "2500", when: { kind: "once", date: "2027-01-15" } },
  ],
  maxPerBillUsd: "$3",
  maxPerMonthUsd: "20",
});

const fieldsOf = (notes: { field: string }[]) => notes.map((n) => n.field);

describe("the family setup page", () => {
  it("builds a file the agent itself accepts", () => {
    const { household, problems } = buildHousehold(okafor(), 1440);
    expect(problems).toEqual([]);
    const file = householdJson(household!);
    const parsed = parseHousehold(JSON.parse(file));
    expect(parsed.recipients.map((r) => r.id)).toEqual(["mum", "tolu"]);
    expect(parsed.bills.map((b) => [b.id, b.recipientId, b.amountNgn])).toEqual([
      ["mum-electricity-token", "mum", 5000],
      ["tolu-school-fees", "tolu", 2500],
    ]);
    expect(parsed.policy).toEqual({ maxUsdtPerPayout: 3, maxUsdtPerMonth: 20, maxSpreadPct: 3 });
  });

  it("writes the same shape as Ilé's own household.json, without the internal active flag", () => {
    const file = JSON.parse(householdJson(buildHousehold(okafor()).household!));
    expect(Object.keys(file)).toEqual(["name", "sender", "recipients", "bills", "policy"]);
    expect(file.bills[0]).not.toHaveProperty("active");
  });

  it("turns names into the lowercase ids the agent needs, even when two people share a name", () => {
    const input = okafor();
    input.people = [
      { name: "Mama Ngozi", relation: "", wallet: MUM },
      { name: "Mama Ngozi", relation: "", wallet: TOLU },
      { name: "Ọ̀rẹ́", relation: "", wallet: TOLU },
      { name: "!!!", relation: "", wallet: TOLU },
    ];
    input.bills = [{ label: "Rent", person: 0, naira: "1000", when: { kind: "monthly", day: 5 } }];
    const ids = buildHousehold(input).household!.recipients.map((r) => r.id);
    expect(ids).toEqual(["mama-ngozi", "mama-ngozi-2", "ore", "person-4"]);
  });

  it("points at the exact field a family got wrong, in plain words", () => {
    const input = okafor();
    input.people[1]!.wallet = "0x5d2e91";
    input.bills[0]!.naira = "5000.50";
    input.bills[1]!.when = { kind: "once", date: "2027-02-30" };
    const { household, problems } = buildHousehold(input);
    expect(household).toBeNull();
    expect(fieldsOf(problems)).toEqual(["people.1.wallet", "bills.0.naira", "bills.1.when"]);
    expect(problems[0]!.message).toMatch(/isn't a full wallet address/);
  });

  it("catches an address whose capital letters were mistyped", () => {
    const input = okafor();
    input.people[0]!.wallet = "0x456CE57362fBCF46138356f101AaB2e419F69812"; // a real address with one letter's case flipped
    expect(fieldsOf(buildHousehold(input).problems)).toEqual(["people.0.wallet"]);
  });

  it("refuses a per-bill limit above the monthly limit, like the agent does", () => {
    const input = okafor();
    input.maxPerBillUsd = "30";
    expect(fieldsOf(buildHousehold(input).problems)).toEqual(["maxPerBillUsd"]);
  });

  it("warns, without blocking, when a bill would cost more than its limit at today's rate", () => {
    const input = okafor();
    input.bills[0]!.naira = "6000"; // about $4.17 at ₦1,440
    const { household, warnings } = buildHousehold(input, 1440);
    expect(household).not.toBeNull();
    expect(fieldsOf(warnings)).toEqual(["bills.0.naira"]);
    expect(warnings[0]!.message).toMatch(/\$4\.17/);
  });

  it("gives no dollar warnings when the rate could not be fetched", () => {
    const input = okafor();
    input.bills[0]!.naira = "600000";
    expect(buildHousehold(input).warnings).toEqual([]);
  });

  it("needs at least one person and one bill", () => {
    const input = okafor();
    input.people = [];
    input.bills = [];
    expect(fieldsOf(buildHousehold(input).problems)).toEqual(["people", "bills"]);
  });

  it("reads naira the way people type it", () => {
    expect(["₦5,000", "5000", "5 000", "NGN 5000"].map(parseNaira)).toEqual([5000, 5000, 5000, 5000]);
    expect(["0", "-5", "5k", "5000.5", ""].map(parseNaira)).toEqual([undefined, undefined, undefined, undefined, undefined]);
  });

  it("sums the monthly bills and lists the one-off ones for the summary", () => {
    expect(summarize(buildHousehold(okafor()).household!)).toEqual({
      monthlyNgn: 5000,
      once: [{ label: "School fees", amountNgn: 2500, date: "2027-01-15" }],
    });
  });

  it("keeps ids within the agent's 40-character limit", () => {
    expect(slug("a".repeat(80), "x").length).toBeLessThanOrEqual(36);
  });
});

describe("docs/setup.js", () => {
  it("is built from the current src/setup.ts and src/household.ts", async () => {
    const { readFileSync } = await import("node:fs");
    // @ts-expect-error: a plain .mjs build script, no types
    const { buildSetup } = await import("../scripts/build-setup.mjs");
    expect(readFileSync("docs/setup.js", "utf8"), "run npm run build:setup").toBe(buildSetup());
  });
});
