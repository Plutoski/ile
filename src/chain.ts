import { withAttribution } from "@celo/attribution-tags";
import {
  TransactionNotFoundError, TransactionReceiptNotFoundError, createPublicClient, createWalletClient, custom, erc20Abi, http, keccak256,
  type Address, type Hash, type Hex, type LocalAccount, type PublicClient, type TransactionReceipt, type Transport,
} from "viem";
import { celo } from "viem/chains";
import { ATTRIBUTION_CODE, DEFAULT_RPC_URL, RECEIPT_RPC_URLS, USDT_FEE_ADAPTER } from "./config.js";
import { tokenFlows } from "./receipts.js";

/** What a mined transaction did, as far as the payment flow cares. */
export interface TxOutcome {
  ok: boolean;
  /** How much of the token asked about the agent received in this transaction. */
  received: bigint;
}

/** Called with the hash and nonce as soon as a transaction is broadcast, before waiting for it to be mined. */
export type OnSent = (hash: Hash, nonce: number) => Promise<void>;

/**
 * Everything the payment flow needs from the chain. Writes resolve only after a
 * successful receipt; `onSent` lets the caller record the hash first, so a lost
 * confirmation can never hide a transaction that went through.
 */
export interface ChainOps {
  agent: Address;
  decimals(token: Address): Promise<number>;
  balance(token: Address): Promise<bigint>;
  allowance(token: Address, spender: Address): Promise<bigint>;
  approve(token: Address, spender: Address, amount: bigint, onSent?: OnSent): Promise<Hash>;
  send(tx: { to: Address; data: Hex }, onSent?: OnSent): Promise<Hash>;
  /** `nonce` pins the transaction to a nonce, so it can only land in place of an earlier one sent with that nonce. */
  transfer(token: Address, to: Address, amount: bigint, onSent?: OnSent, nonce?: number): Promise<Hash>;
  /** True once a mined transaction from the agent has used this nonce. */
  nonceUsed(nonce: number): Promise<boolean>;
  /** How many transactions the agent has sent, counting broadcast ones not yet mined. */
  sentCount(): Promise<number>;
  /** The outcome of a transaction, or null if no node we reach has it yet. */
  receiptOf(hash: Hash, token: Address): Promise<TxOutcome | null>;
}

export interface ChainOptions {
  account: LocalAccount;
  rpcUrl?: string;
  /** Overrides the HTTP connection to rpcUrl. Tests pass a fake node here. */
  transport?: Transport;
  /** Pay gas in USD₮ (fee abstraction) instead of CELO. */
  gasInUsdt?: boolean;
}

/**
 * A transaction's receipt, read so that a node with gaps in its history cannot make a mined transaction look lost.
 * Some Celo nodes (forno's included) answer "no receipt" for older mined transactions, so each round asks every
 * node. The first node is the main one. Another node's receipt is used only if it says the transaction succeeded
 * and the main node's own block at that height contains the transaction; anything else is not trusted.
 * "Not on chain" needs three rounds in which every node answered that the transaction does not exist. A mined
 * transaction whose receipt cannot be read is an error, so callers stop instead of redoing it.
 */
export async function lookupReceipt(clients: PublicClient | PublicClient[], hash: Hash, waitMs = 1_500, tries = 4): Promise<TransactionReceipt | "pending" | null> {
  const [main, ...others] = Array.isArray(clients) ? clients : [clients];
  const nodes = [main!, ...others];
  let missing = 0, seenMined = false, seenPending = false;
  const trusted = async (node: PublicClient, r: TransactionReceipt) => {
    if (node === main) return true;
    if (r.status !== "success") return false;
    const block = await main!.getBlock({ blockNumber: r.blockNumber }).catch(() => null);
    return !!block && block.hash === r.blockHash && block.transactions.includes(hash);
  };
  for (let i = 1; i <= tries; i++) {
    let missingHere = 0;
    for (const node of nodes) {
      try {
        const r = await node.getTransactionReceipt({ hash });
        if (await trusted(node, r)) return r;
        seenMined = true; // a receipt exists, but this node's word alone is not enough
        continue;
      } catch (e) {
        if (!(e instanceof TransactionReceiptNotFoundError)) { if (nodes.length === 1) throw e; continue; }
      }
      const tx = await node.getTransaction({ hash }).catch((e: unknown) => {
        if (e instanceof TransactionNotFoundError) return null;
        if (nodes.length === 1) throw e;
        return undefined; // this node failed; it counts as no answer
      });
      if (tx === null) missingHere++;
      else if (tx?.blockNumber != null) seenMined = true;
      else if (tx) seenPending = true;
    }
    // Decided only after asking every node this round (a node that errored gives no answer).
    if (!seenMined && seenPending) return "pending";
    if (!seenMined && missingHere === nodes.length && ++missing >= 3) return null;
    if (i < tries) await new Promise((r) => setTimeout(r, waitMs));
  }
  throw new Error(seenMined
    ? `${hash} is on chain, but no node returned a receipt the main node confirms; nothing was redone, the next run checks again`
    : `${hash}: the nodes did not all answer; nothing was redone, the next run checks again`);
}

/** The main node plus the extra receipt nodes, for reads only. They answer fast or not at all. */
export function receiptReaders(main: PublicClient): PublicClient[] {
  return [main, ...RECEIPT_RPC_URLS.map((url) => createPublicClient({ chain: celo, transport: http(url, { retryCount: 1, timeout: 10_000 }) }) as PublicClient)];
}

export function makePublicClient(rpcUrl = DEFAULT_RPC_URL): PublicClient {
  return createPublicClient({ chain: celo, transport: http(rpcUrl, { retryCount: 3, timeout: 30_000 }) }) as PublicClient;
}

/** Node answers that mean this exact transaction, or one with its nonce, already reached the network. */
const ALREADY_SENT = /nonce (provided for the transaction \(\d+\) is lower than|too low)|already known|known transaction/i;

export function makeChain({ account, rpcUrl = DEFAULT_RPC_URL, transport, gasInUsdt = false }: ChainOptions) {
  const conn = transport ?? http(rpcUrl, { retryCount: 3, timeout: 30_000 });
  const publicClient = createPublicClient({ chain: celo, transport: conn, pollingInterval: transport ? 10 : undefined }) as PublicClient;
  const receiptWaitMs = transport ? 1 : 1_500;
  const readers = transport ? [publicClient] : receiptReaders(publicClient);

  // The wallet's connection reports each signed transaction's hash just before it goes out.
  // A node can accept a transaction and then fail to answer; the hash is on record either way.
  let beforeBroadcast: ((hash: Hash) => Promise<void>) | undefined;
  // The wallet client already retries; one layer is enough. http() keeps its own retryCount, so build it without retries.
  const node = (transport ?? http(rpcUrl, { retryCount: 0, timeout: 30_000 }))({ chain: celo, retryCount: 0 });
  const recording = custom({
    async request({ method, params }) {
      if (method === "eth_sendRawTransaction" && beforeBroadcast) {
        const report = beforeBroadcast;
        beforeBroadcast = undefined;
        await report(keccak256((params as [Hex])[0]));
      }
      return node.request({ method, params });
    },
  });
  // The attribution tag is attached here, once, so no call site can forget it.
  const wallet = createWalletClient({ account, chain: celo, transport: recording }).extend(withAttribution(ATTRIBUTION_CODE));
  const fee = gasInUsdt ? { feeCurrency: USDT_FEE_ADAPTER } : {};

  // forno is load-balanced and its nodes lag each other. Two consequences handled here:
  // the receipt from a confirmation is kept, never fetched again from a node that may not have it,
  // and nonces count up locally, never below what this run already used.
  const receipts = new Map<Hash, TransactionReceipt>();
  let nextNonce = 0;

  const confirm = async (hash: Hash): Promise<TransactionReceipt> => {
    const receipt = await publicClient.waitForTransactionReceipt({ hash, timeout: 120_000 });
    if (receipt.transactionHash.toLowerCase() !== hash.toLowerCase()) {
      throw new Error(`transaction ${hash} was replaced by ${receipt.transactionHash}`);
    }
    receipts.set(hash, receipt);
    if (receipt.status !== "success") throw new Error(`transaction reverted: ${hash}`);
    return receipt;
  };

  const write = async (broadcast: (nonce: number) => Promise<Hash>, onSent?: OnSent, pinned?: number): Promise<Hash> => {
    const nonce = pinned ?? Math.max(await publicClient.getTransactionCount({ address: account.address, blockTag: "pending" }), nextNonce);
    let reported: Hash | undefined;
    beforeBroadcast = async (hash) => { reported = hash; await onSent?.(hash, nonce); };
    let hash: Hash;
    try {
      hash = await broadcast(nonce);
    } catch (e) {
      // forno is load-balanced: a node can accept the transaction while the answer comes back as
      // "nonce too low" or "already known" (on 3 Dec Halimah's transfer landed and the run still failed).
      // The signed transaction's hash is on record, so let its receipt decide instead of failing the run.
      if (reported === undefined || !ALREADY_SENT.test(e instanceof Error ? e.message : String(e))) throw e;
      hash = reported;
    } finally {
      beforeBroadcast = undefined;
    }
    nextNonce = Math.max(nextNonce, nonce + 1);
    if (reported === undefined) await onSent?.(hash, nonce);
    else if (reported !== hash) throw new Error(`broadcast returned ${hash}, but the signed transaction hashes to ${reported}`);
    await confirm(hash);
    return hash;
  };

  const receiptOf = async (hash: Hash, token: Address): Promise<TxOutcome | null> => {
    const receipt = receipts.get(hash) ?? await lookupReceipt(readers, hash, receiptWaitMs);
    if (!receipt || receipt === "pending") return null; // not landed (yet)
    return { ok: receipt.status === "success", received: tokenFlows(receipt.logs, token, account.address).received };
  };

  const ops: ChainOps = {
    agent: account.address,
    decimals: (token) => publicClient.readContract({ address: token, abi: erc20Abi, functionName: "decimals" }),
    balance: (token) => publicClient.readContract({ address: token, abi: erc20Abi, functionName: "balanceOf", args: [account.address] }),
    allowance: (token, spender) =>
      publicClient.readContract({ address: token, abi: erc20Abi, functionName: "allowance", args: [account.address, spender] }),
    approve: (token, spender, amount, onSent) =>
      write((nonce) => wallet.writeContract({ address: token, abi: erc20Abi, functionName: "approve", args: [spender, amount], nonce, ...fee }), onSent),
    send: ({ to, data }, onSent) => write((nonce) => wallet.sendTransaction({ to, data, value: 0n, nonce, ...fee }), onSent),
    transfer: (token, to, amount, onSent, pinned) =>
      write((nonce) => wallet.writeContract({ address: token, abi: erc20Abi, functionName: "transfer", args: [to, amount], nonce, ...fee }), onSent, pinned),
    nonceUsed: async (nonce) => (await publicClient.getTransactionCount({ address: account.address, blockTag: "latest" })) > nonce,
    // "pending" counts transactions another run has broadcast but not yet mined, so the stale-ledger guard sees them.
    sentCount: () => publicClient.getTransactionCount({ address: account.address, blockTag: "pending" }),
    receiptOf,
  };
  return { ...ops, publicClient, wallet, fee, confirm };
}
