import { TransactionNotFoundError, TransactionReceiptNotFoundError, type Hash, type PublicClient } from "viem";
import { describe, expect, it } from "vitest";
import { lookupReceipt, receiptReaders } from "../src/chain.js";
import { RECEIPT_RPC_URLS } from "../src/config.js";

const HASH = `0x${"7e".repeat(32)}` as Hash;
const BLOCK = `0x${"b1".repeat(32)}` as Hash;
const ok = { status: "success", logs: [], transactionHash: HASH, blockNumber: 10n, blockHash: BLOCK } as const;
const reverted = { ...ok, status: "reverted" } as const;

type Tx = "mined" | "pending" | "missing" | "error";
type Rcpt = false | "error" | typeof ok | typeof reverted;

/** A node like forno: each call takes the next answer in its list, repeating the last. */
function node(receipts: Rcpt[], txs: Tx[], block: { hash: Hash; transactions: Hash[] } | null = { hash: BLOCK, transactions: [HASH] }) {
  let r = 0, t = 0;
  return {
    getTransactionReceipt: async () => {
      const a = receipts[Math.min(r++, receipts.length - 1)];
      if (a === "error") throw new Error("HTTP request failed: 429");
      if (a) return a;
      throw new TransactionReceiptNotFoundError({ hash: HASH });
    },
    getTransaction: async () => {
      const s = txs[Math.min(t++, txs.length - 1)];
      if (s === "error") throw new Error("HTTP request failed: 429");
      if (s === "missing") throw new TransactionNotFoundError({ hash: HASH });
      return { hash: HASH, blockNumber: s === "mined" ? 10n : null };
    },
    getBlock: async () => { if (!block) throw new Error("no block"); return block; },
  } as unknown as PublicClient;
}

describe("reading a receipt from nodes with gaps", () => {
  it("keeps asking when the transaction is mined but the node has no receipt yet", async () => {
    expect(await lookupReceipt(node([false, false, ok], ["mined"]), HASH, 0)).toBe(ok);
  });

  it("never calls a mined transaction lost: it throws, so nothing is redone", async () => {
    await expect(lookupReceipt(node([false], ["mined"]), HASH, 0)).rejects.toThrow(/on chain/);
  });

  it("says not on chain only after three rounds in which it was missing", async () => {
    expect(await lookupReceipt(node([false], ["missing"]), HASH, 0)).toBeNull();
    // Missing twice, then mined: never reported lost.
    expect(await lookupReceipt(node([false, false, false, ok], ["missing", "missing", "mined"]), HASH, 0)).toBe(ok);
  });

  it("asks the next node when the main one never has the receipt", async () => {
    expect(await lookupReceipt([node([false], ["mined"]), node([ok], ["mined"])], HASH, 0)).toBe(ok);
  });

  it("asks every node before calling a transaction pending", async () => {
    expect(await lookupReceipt([node([false], ["pending"]), node([ok], ["mined"])], HASH, 0)).toBe(ok);
    expect(await lookupReceipt([node([false], ["pending"]), node([false], ["pending"])], HASH, 0)).toBe("pending");
  });

  it("says not on chain only when every node says it is missing", async () => {
    expect(await lookupReceipt([node([false], ["missing"]), node([false], ["missing"])], HASH, 0)).toBeNull();
    await expect(lookupReceipt([node([false], ["missing"]), node([false], ["mined"])], HASH, 0)).rejects.toThrow();
  });

  it("does not count a node that failed to answer as saying missing", async () => {
    await expect(lookupReceipt([node([false], ["missing"]), node(["error"], ["error"])], HASH, 0)).rejects.toThrow(/did not all answer/);
    await expect(lookupReceipt([node([false], ["missing"]), node([false], ["error"])], HASH, 0)).rejects.toThrow(/did not all answer/);
  });

  it("does not trust another node's receipt unless the main node's block holds the transaction", async () => {
    const forked = { hash: `0x${"c2".repeat(32)}` as Hash, transactions: [HASH] };
    await expect(lookupReceipt([node([false], ["mined"], forked), node([ok], ["mined"])], HASH, 0)).rejects.toThrow(/on chain/);
    await expect(lookupReceipt([node([false], ["mined"], { hash: BLOCK, transactions: [] }), node([ok], ["mined"])], HASH, 0)).rejects.toThrow();
  });

  it("waits for the main node when only another node has the receipt and the main one lags", async () => {
    const lagging = node([false], ["pending"], null);
    await expect(lookupReceipt([lagging, node([ok], ["mined"])], HASH, 0)).rejects.toThrow(/on chain/);
    await expect(lookupReceipt([node([false], ["missing"], null), node([ok], ["mined"])], HASH, 0)).rejects.toThrow(/on chain/);
  });

  it("never calls a transaction pending or lost once any node has shown it mined", async () => {
    await expect(lookupReceipt([node([false], ["mined"]), node([false], ["pending"])], HASH, 0)).rejects.toThrow(/on chain/);
    await expect(lookupReceipt(node([false], ["mined", "missing"]), HASH, 0)).rejects.toThrow(/on chain/);
  });

  it("never acts on another node's word that a transaction reverted", async () => {
    await expect(lookupReceipt([node([false], ["mined"]), node([reverted], ["mined"])], HASH, 0)).rejects.toThrow(/on chain/);
  });

  it("trusts the main node's own receipt, reverted or not", async () => {
    expect(await lookupReceipt([node([reverted], ["mined"]), node([ok], ["mined"])], HASH, 0)).toBe(reverted);
  });
});

describe("which nodes are asked", () => {
  it("asks the main node first, then the extra receipt nodes", () => {
    const main = node([ok], ["mined"]);
    const readers = receiptReaders(main);
    expect(readers[0]).toBe(main);
    expect(readers).toHaveLength(1 + RECEIPT_RPC_URLS.length);
    expect(RECEIPT_RPC_URLS.length).toBeGreaterThan(0);
  });
});
