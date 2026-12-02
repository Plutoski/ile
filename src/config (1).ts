import { codeFromRepo } from "@celo/attribution-tags";
import { getAddress, type Address } from "viem";

/**
 * Fixed onchain facts for Celo mainnet. Every address here is checked
 * against the official sources listed next to it; the agent refuses to
 * approve or call anything that is not in this file.
 */
export const CHAIN_ID = 42220;

/** A repository variable, if it is set and not empty. Lets someone run Ilé for their own family from a fork. */
const fromEnv = (key: string): string | undefined => process.env[key]?.trim() || undefined;

/**
 * The agent wallet. The agent refuses to start if its key belongs to any other address.
 * Ilé's own wallet unless a fork sets the AGENT_ADDRESS repository variable to its own.
 */
const ILE_AGENT: Address = "0x2E5b3E46Db5d842EF5be17867900C428E635eB51";
// Lowercased first, so an address typed or pasted in any case is accepted.
export const AGENT_ADDRESS: Address = getAddress((fromEnv("AGENT_ADDRESS") ?? ILE_AGENT).toLowerCase());

/**
 * The ERC-8021 attribution code added to every transaction. Ilé uses its Loops House code. A fork running its own
 * wallet gets a code made from its own repository name (or sets ATTRIBUTION_CODE), so its activity is never
 * counted as Ilé's.
 */
export const ATTRIBUTION_CODE = fromEnv("ATTRIBUTION_CODE")?.toLowerCase() ?? forkCode() ?? "celo_10e86a43fdc3";
function forkCode(): string | undefined {
  if (AGENT_ADDRESS === ILE_AGENT) return undefined; // Ilé itself, even if the variable names its own wallet
  const repo = fromEnv("GITHUB_REPOSITORY");
  if (!repo) throw new Error("AGENT_ADDRESS is set, so this is a fork: set ATTRIBUTION_CODE too (GitHub Actions makes one from the repository name)");
  return codeFromRepo(repo);
}
if (!/^[a-z0-9_]{1,32}$/.test(ATTRIBUTION_CODE)) throw new Error(`ATTRIBUTION_CODE "${ATTRIBUTION_CODE}" must be letters, digits and underscores only, at most 32, like celo_10e86a43fdc3`);

export const TOKENS = {
  // fx-docs.textilecredit.com/protocol/address-book, loops.house event page
  USDT: "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e",
  CNGN: "0xF6829D7393dAe24509eb1E52eE8e572e2E271a4f",
} as const satisfies Record<string, Address>;

/** USD₮ has 6 decimals on Celo. */
export const USDT_DECIMALS = 6;

export const TEXTILE = {
  apiBase: "https://api.textilecredit.com/v2",
  // The only contract the agent will ever approve to pull USD₮.
  reactor: "0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3",
  // Server may block up to ~70s while makers answer; docs ask for 75s.
  requestTimeoutMs: 75_000,
  // Never broadcast a swap this close to (or past) the quote's expiresAt.
  expirySafetyMs: 4_000,
} as const;

export const ERC8004 = {
  // docs.celo.org/build-on-celo/build-with-ai/8004
  identityRegistry: "0x8004A169FB4a3325136EB29fA0ceB6D2e539a432",
  reputationRegistry: "0x8004BAa17C55a88189AE136b182e5fdA19dE9b63",
} as const satisfies Record<string, Address>;

/** Fee-abstraction adapter: pays gas in USD₮ instead of CELO (docs.celo.org fee currencies). */
export const USDT_FEE_ADAPTER: Address = "0x0E2A3e05bc9A16F5292A6170456A710cb89C6f72";

export const DEFAULT_RPC_URL = "https://forno.celo.org";

/**
 * Extra public nodes asked for receipts when the main one has none. Some Celo nodes, forno's included, are missing
 * receipts for older blocks (measured 29 Nov 2026: forno answered 3 of 9 lookups, ankr 9 of 9). Reads only.
 */
export const RECEIPT_RPC_URLS = ["https://rpc.ankr.com/celo", "https://celo.drpc.org"];

export const EXPLORER_TX = (hash: string) => `https://celoscan.io/tx/${hash}`;

/**
 * A recorded transaction with no receipt this long after it was sent never landed:
 * forno nodes lag by seconds, so a mined transaction is visible everywhere well before this.
 */
export const NEVER_LANDED_MS = 30 * 60_000;
