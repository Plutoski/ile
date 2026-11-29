import { TransactionNotFoundError, TransactionReceiptNotFoundError, type Hash, type PublicClient } from "viem";
import { describe, expect, it } from "vitest";
import { lookupReceipt } from "../src/chain.js";

const HASH = `0x${"7e".repeat(32)}` as Hash;
const RECEIPT = { status: "success", logs: [], transactionHash: HASH } as const;

/** A load-balanced node like forno: each answer comes from the next backend in the list. */
function node(receipts: boolean[], txs: ("mined" | "pending" | "missing")[]) {
  let r = 0, t = 0;
  return {
    getTransactionReceipt: async () => {
      if (receipts[Math.min(r++, receipts.length - 1)]) return RECEIPT;
      throw new TransactionReceiptNotFoundError({ hash: HASH });
    },
    getTransaction: async () => {
      const s = txs[Math.min(t++, txs.length - 1)];
      if (s === "missing") throw new TransactionNotFoundError({ hash: HASH });
      return { hash: HASH, blockNumber: s === "mined" ? 1n : null };
    },
  } as unknown as PublicClient;
}

describe("reading a receipt from nodes with gaps", () => {
  it("keeps asking when the transaction is mined but one node has no receipt", async () => {
    expect(await lookupReceipt(node([false, false, true], ["mined"]), HASH, 0)).toBe(RECEIPT);
  });

  it("never calls a mined transaction lost: it throws, so nothing is redone", async () => {
    await expect(lookupReceipt(node([false], ["mined"]), HASH, 0)).rejects.toThrow(/on chain, but no node returned its receipt/);
  });

  it("says not on chain only when the transaction is missing three times", async () => {
    expect(await lookupReceipt(node([false], ["missing"]), HASH, 0)).toBeNull();
    await expect(lookupReceipt(node([false], ["missing", "mined", "missing", "missing", "mined", "missing"]), HASH, 0)).rejects.toThrow();
  });

  it("asks the next node when one never has the receipt", async () => {
    expect(await lookupReceipt([node([false], ["mined"]), node([true], ["mined"])], HASH, 0)).toBe(RECEIPT);
  });

  it("says not on chain only when every node misses the transaction", async () => {
    expect(await lookupReceipt([node([false], ["missing"]), node([false], ["missing"])], HASH, 0)).toBeNull();
    await expect(lookupReceipt([node([false], ["missing"]), node([false], ["mined"])], HASH, 0)).rejects.toThrow();
  });

  it("reports a transaction still waiting in the mempool as pending", async () => {
    expect(await lookupReceipt(node([false], ["pending"]), HASH, 0)).toBe("pending");
  });
});
