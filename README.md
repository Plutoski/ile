# Ilé

![Ilé's live page: ₦11,500 delivered, five of five bills paid, with links to the swap, the delivery and the agent's identity](docs/screenshot.jpg)

Ilé is an agent that pays a Nigerian family's household bills in naira from US dollars held abroad. The name is Yoruba for home. It holds USD₮ on Celo, and on the day each bill is due it buys the exact naira amount as cNGN on Textile FX and sends it to the family member, inside spending limits the sender sets.

It is used by one real family: AJ in Calgary, paying bills for his sister Halimah, his brother Gbolahan and his cousin Eniola in Nigeria. **Anyone can run it for their own family:** [the setup page](https://ile-family.pages.dev/setup.html) builds your family's `household.json` from a form, checked by the agent's own rules, then walks you through forking this repository. [RUN-YOUR-OWN.md](RUN-YOUR-OWN.md) has every step in detail. It takes about 30 minutes, with no server and no code to write.

- Live page: https://ile-family.pages.dev
- Mirror: https://ile-docs.vercel.app
- Data as JSON: [ledger](https://ile-family.pages.dev/data/ledger.json), [household](https://ile-family.pages.dev/data/household.json), [identity](https://ile-family.pages.dev/data/identity.json). The agent copies these into the site after every run.
- Agent wallet: [`0x2E5b3E46Db5d842EF5be17867900C428E635eB51`](https://celoscan.io/address/0x2E5b3E46Db5d842EF5be17867900C428E635eB51)
- ERC-8004 identity: [agent #10136](https://celoscan.io/tx/0xcaf4f0c291eb4d8808fd4ef40cc7ec67df85441f0a8197374a9ef1198e2d3195) (the [registration](https://celoscan.io/tx/0xcaf4f0c291eb4d8808fd4ef40cc7ec67df85441f0a8197374a9ef1198e2d3195), and the [identity token](https://celoscan.io/nft/0x8004A169FB4a3325136EB29fA0ceB6D2e539a432/10136) owned by the agent wallet)
- Self Agent ID: [#237](https://celoscan.io/nft/0xaC3DF9ABf80d0F5c020C06B04Cced27763355944/237), a zero-knowledge proof that one real, verified person stands behind the agent wallet. Only "over 18" was disclosed.
- Attribution tag on every transaction: `celo_10e86a43fdc3`
- Built for Celo's Agents Open for Business hackathon, in the Stablecoin Corridors track with Textile FX

## For judges: five minutes

1. **See the first real payment.** This is Halimah's ₦3,000 electricity top-up. It was swapped at 23:57 on 25 November and delivered at 00:09 on 26 November, Lagos time:

   | Step | Transaction |
   |---|---|
   | Approve exactly 2.0832 USD₮ to Textile's reactor | [0x21f6…b436](https://celoscan.io/tx/0x21f6e836f0f9b3dc2304ea0953c6d94d103eb2ce2640607a782c77dcff64b436) |
   | Textile FX swap: 2.0832 USD₮ in, 3,000 cNGN out | [0x7e96…5802](https://celoscan.io/tx/0x7e9690d4476337911440f899f30ac7597cc632e002b7f603f412e1fab1a65802) |
   | Transfer 3,000 cNGN to Halimah | [0x8ac5…d966](https://celoscan.io/tx/0x8ac50e58fa1f5e907cd0e9ccdc4b9b37da68e884e2ae1944c32f7f9a69afd966) |

2. **See that it arrived.** Her reply, shared with her permission: *"I got my ₦3,000 for the light bill."* The screenshot, cropped to remove contact details, shows her MetaMask on Celo with 3,000 cNGN in the wallet the agent paid: [`docs/evidence/halimah-electricity-received.jpg`](docs/evidence/halimah-electricity-received.jpg).

   The second bill ran on its own on 29 November: ₦2,000 of mobile data for Gbolahan ([swap](https://celoscan.io/tx/0x796d692ab47f76591d1ea4139473f93ed627443187e30aaf17f47a7ced74ac60), [transfer](https://celoscan.io/tx/0x20293fdd5a7355e725e84a64030752387b62f3882a00c53c6e34df75d1405e0f)). His reply on Telegram, with the 2,000 cNGN in his wallet: *"Yo bro, I just got the data fee. Thank you so much"* ([`docs/evidence/gbolahan-data-received.jpg`](docs/evidence/gbolahan-data-received.jpg)).

   The third ran on its own on 1 December: ₦2,500 for Eniola's transport ([swap](https://celoscan.io/tx/0xc911f2bc962e99fa3a742258400a26f20834ecb028559a491ba08ed69c9eae80), [transfer](https://celoscan.io/tx/0xc56a6720bd441c0d9199a8b88851657a725635045446168944c407e41d11b03a)). Her reply, with the 2,500 cNGN in her wallet: *"I just got the money for transportation, thank you so much AJ"* ([`docs/evidence/eniola-transport-received.jpg`](docs/evidence/eniola-transport-received.jpg)).

   The fourth, ₦2,000 of household upkeep for Halimah on 3 December, was started by hand after GitHub skipped the scheduled runs that morning. The agent now runs every 15 minutes, so a skipped run costs minutes ([swap](https://celoscan.io/tx/0xc4ea79bde74cddaeecd6e0d3cf675d86a57975800641cd620b0cd7f21d2ace0d), [transfer](https://celoscan.io/tx/0x949cc4a225b950756ca098f14e7adada78ba015871367a5344c2af8a79b57181)). Her reply, with the 2,000 cNGN in her wallet: *"I just got the money for upkeep thank you so much"* ([`docs/evidence/halimah-upkeep-received.jpg`](docs/evidence/halimah-upkeep-received.jpg)).

   The fifth and last ran on its own at midnight on 5 December, Lagos time, the minute it fell due: ₦2,000 of airtime for Gbolahan ([swap](https://celoscan.io/tx/0x2b38c6af9f92421ff6ffaa74e28baa2528d256170208b95c0fe26a1dd23d244e), [transfer](https://celoscan.io/tx/0x75dc0a47d89573fa664939e03277c5dd41ad73f3582dbd48f55e8dbe5cd17b44)). His reply, with the 2,000 cNGN in his wallet: *"Hey bro, I got the money for airtime already"* ([`docs/evidence/gbolahan-airtime-received.jpg`](docs/evidence/gbolahan-airtime-received.jpg)).

3. **Check it yourself, with no keys.** This checks every transaction the ledger records against the chain, using public data only: who sent it, whether it carries the tag, what went in and out of the swap, and what reached the recipient. It checks what the ledger claims; it does not search the chain for transactions the ledger left out.

   ```bash
   git clone https://github.com/Plutoski/ile && cd ile
   npm ci && npm run verify
   ```

   CI runs the tests and this check on every push. The output from [run #42](https://github.com/Plutoski/ile/actions/runs/47581007486/job/145865195123), after the last bill on 5 December:

   ```text
   Test Files  16 passed (16)
        Tests  277 passed (277)

   ok   halimah-electricity  swap      0x7e9690…5802
   ok   halimah-electricity  transfer  0x8ac50e…d966
   ok   gbolahan-data        approve   0x69c3ef…3649
   ok   gbolahan-data        swap      0x796d69…ac60
   ok   gbolahan-data        transfer  0x20293f…5e0f
   ok   eniola-transport     approve   0xa23762…6b23
   ok   eniola-transport     swap      0xc911f2…ae80
   ok   eniola-transport     transfer  0xc56a67…b03a
   ok   halimah-upkeep       approve   0x50f1c6…2a23
   ok   halimah-upkeep       swap      0xc4ea79…ce0d
   ok   halimah-upkeep       transfer  0x949cc4…7181
   ok   gbolahan-airtime     approve   0x442b26…9ffb
   ok   gbolahan-airtime     swap      0x2b38c6…244e
   ok   gbolahan-airtime     transfer  0x75dc0a…7b44
   14/14 transactions verified onchain
   ```

   That is 14 transactions for 5 bills, not 15. The first bill's approve, [0x21f6…b436](https://celoscan.io/tx/0x21f6e836f0f9b3dc2304ea0953c6d94d103eb2ce2640607a782c77dcff64b436) in the table above, is not in the ledger. That run stopped after the swap, and the recovery command that finished the payment found the swap on chain and recorded it as `recovered-from-chain`, without the approve that came before it. See *Status, including what went wrong* below.

4. **Watch it run.** The agent runs on [GitHub Actions](https://github.com/Plutoski/ile/actions/workflows/agent.yml) every 15 minutes and commits its ledger back to [`data/ledger.json`](data/ledger.json). Every run's log is public.

### How Ilé meets the judging criteria

The Stablecoin Corridors track scores four things equally.

| Criterion | Evidence |
|---|---|
| Execution quality | All five bills paid on Celo mainnet, three of them by the agent on its own schedule with no one watching ([ledger](data/ledger.json), [run logs](https://github.com/Plutoski/ile/actions/workflows/agent.yml)). 277 tests, including a crash test that stops a payment at 30 points under four kinds of network trouble. `npm run verify` checks all 14 transactions the ledger records against the chain, with no keys; [the output](#for-judges-five-minutes) is above. |
| A clear value proposition | A family abroad sets each bill once, and the naira arrives on its due date at the market rate. Any family can set up its own Ilé from [a form on the site](https://ile-family.pages.dev/setup.html), which builds its rule file in the browser with the agent's own checks. All in, Textile's 0.02% fee plus gas for all three transactions, the last bill cost 0.50% of the dollars sent ([What it costs](#what-it-costs)). The World Bank puts the average cost of sending $200 to sub-Saharan Africa at 8.78% ([Remittance Prices Worldwide, Q1 2025](https://www.resbank.co.za/content/dam/sarb/what-we-do/payments-and-settlements/cross-border-payments-conference/documents/paper-cost-patterns-remittance.pdf)). |
| Early traction with tagged onchain activity | Every transaction carries `celo_10e86a43fdc3`: five Textile swaps and five cNGN transfers to three recipients, ₦11,500 in total, listed under [Payments](https://ile-family.pages.dev/#payments). |
| A named user who got a real job done | AJ, who funds the wallet, and three recipients outside the team: Halimah, Gbolahan and Eniola. Each confirmed their payment with a message and a wallet screenshot, under *See that it arrived* below. They sold the cNGN for naira peer to peer and paid the bills. |

### Words used here

- **cNGN:** a naira stablecoin on Celo. One cNGN is backed by one naira.
- **USD₮:** Tether's dollar stablecoin.
- **Textile FX:** the exchange that turns USD₮ into cNGN. The agent asks it for a price (an RFQ, request for quote) and accepts a firm quote.
- **Reactor:** Textile's swap contract. The agent approves only this contract to take its USD₮.
- **Attribution tag:** a code added to each transaction's data (ERC-8021) so the hackathon can count it.
- **ERC-8004 and Self Agent ID:** on-chain records of who the agent is and that a real person stands behind it.

### Track requirements

| Requirement | Where |
|---|---|
| A tagged Textile FX conversion on Celo mainnet, in a listed corridor, used in the product flow | USD₮ to cNGN swap [0x7e96…5802](https://celoscan.io/tx/0x7e9690d4476337911440f899f30ac7597cc632e002b7f603f412e1fab1a65802), bought to pay a bill. It calls Textile's reactor, [`0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3`](https://celoscan.io/address/0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3), which Celoscan shows without a name. Textile's own [address book](https://fx-docs.textilecredit.com/protocol/address-book) lists it as the LimitOrderReactor on Celo (chain 42220). Textile's API names this address in every firm quote, and the agent refuses a quote aimed at any other contract ([`src/payout.ts`](src/payout.ts)). |
| A local-stablecoin payment that reaches a recipient outside the team | 3,000 cNGN to Halimah, [0x8ac5…d966](https://celoscan.io/tx/0x8ac50e58fa1f5e907cd0e9ccdc4b9b37da68e884e2ae1944c32f7f9a69afd966) |
| An ERC-8004 identity, registered from the agent wallet | Agent #10136, [0xcaf4…3195](https://celoscan.io/tx/0xcaf4f0c291eb4d8808fd4ef40cc7ec67df85441f0a8197374a9ef1198e2d3195). The agent card is at [ile-family.pages.dev/agent.json](https://ile-family.pages.dev/agent.json), the address registered on chain, with a copy at [ile-docs.vercel.app/agent.json](https://ile-docs.vercel.app/agent.json) |
| Recommended: Self Agent ID | [#237](https://celoscan.io/nft/0xaC3DF9ABf80d0F5c020C06B04Cced27763355944/237), owned by the agent wallet itself. The agent's key signed the challenge in GitHub Actions ([`src/self.ts`](src/self.ts)); AJ scanned his passport in the Self app. The wallet sent no transaction for it. To check it, open the registry's [Read Contract tab](https://celoscan.io/address/0xaC3DF9ABf80d0F5c020C06B04Cced27763355944#readContract) and call `getAgentId` with `0x0000000000000000000000002e5b3e46db5d842ef5be17867900c428e635eb51`, the agent's address padded to 32 bytes. It returns 237. `npm run agent -- self-status` does the same check. |
| Attribution tag on every counted transaction | The tag is attached once, where the wallet client is built in [`src/chain.ts`](src/chain.ts). [`test/tagging.test.ts`](test/tagging.test.ts) proves approvals, swaps and transfers all carry it. |
| No arbitrage, self-trading or maker activity | The agent only ever takes quotes, to pay bills |
| Gas | Paid by the agent wallet itself, in USD₮ through Celo fee abstraction, when the `GAS_IN_USDT` setting is on. It was off for Eniola's payment on 1 December, so that one paid gas in CELO. No sponsored gas. |

## The job

Sending money home usually means paying a remittance fee, accepting the sender's rate, and then the family still has to pay each bill. Ilé turns that into a standing instruction: *pay Halimah's electricity on the 28th, Gbolahan's data on the 29th, Eniola's transport on the 1st*.

The household lives in one file, [`household.json`](household.json): who the recipients are, what each bill is for, the naira amount, the date, and the sender's limits. The schedule for this entry:

| Recipient | Bill | Amount | Due |
|---|---|---|---|
| Halimah, sister | Prepaid electricity top-up | ₦3,000 | 28 Nov. Paid 26 Nov, started by hand as the first live test |
| Gbolahan, brother | Mobile data | ₦2,000 | 29 Nov. Paid 29 Nov by the scheduled run, with no one involved |
| Eniola, cousin | Transport for the week | ₦2,500 | 1 Dec. Paid 1 Dec by the scheduled run |
| Halimah | Market and household upkeep | ₦2,000 | 3 Dec |
| Gbolahan | Airtime | ₦2,000 | 5 Dec |

## How one bill is paid

1. **Is it due?** A bill is due once its date has arrived in Nigerian time, which is UTC+1, and the bill has not been paid for that period.
2. **What is the rate?** The agent fetches the official USD/NGN rate from two free sources, [open.er-api.com](https://open.er-api.com/v6/latest/USD) and [fawazahmed0/currency-api](https://github.com/fawazahmed0/exchange-api). If they disagree by more than 5%, it trusts neither and waits.
3. **Firm quote.** The agent asks Textile FX for a firm quote that delivers exactly the bill's naira amount. It proves control of its wallet with an EIP-712 signature.
4. **Checks before any money moves.** The quote must be bound to the agent's wallet, point at Textile's reactor and nothing else, deliver the requested amount, stay under the per-bill and monthly caps, not be about to expire, and be no worse than the rate floor. If any check fails, the quote is cancelled, nothing moves, and the reason is written to the ledger.
5. **Approve exactly what is needed.** USD₮ rejects changing one non-zero allowance to another, so a leftover allowance is reset to zero first. The approval is never unlimited.
6. **Swap, then record.** The agent sends Textile's swap transaction and reads what it received from the swap's own receipt. The payment is saved as *bought* before anything else happens.
7. **Deliver.** It sends the cNGN to the recipient and marks the bill *paid*.

Each transaction's hash is saved the moment it is broadcast, before the agent waits for it to be mined. If a run stops at any point, the next run checks those hashes on chain before doing anything new. A swap that went through is only delivered, a swap that reverted is bought fresh, and a transfer that went through is marked paid without sending again. A recorded transaction with no receipt 30 minutes after it was sent is redone. A resent transfer reuses the first one's nonce, so if the first was only delayed, at most one of the two can land. As a last guard, the agent will not buy if its wallet already holds naira that no recorded payment explains.

The agent is plain code with fixed rules. There is no language model in it. It still acts on its own: it holds its own key, decides when each bill is due, gets and checks a price, pays, and finishes any payment a crash left half done. Fixed rules mean it cannot be talked into spending money a different way.

## Rules it cannot break

From [`household.json`](household.json), enforced in [`src/policy.ts`](src/policy.ts):

- At most **$3 per bill** and **$10 per month**, Textile's fee included.
- A rate no worse than **3% below the official rate**.
- Naira only goes to the **wallets listed** in the household file.
- The agent approves and calls **Textile's reactor and nothing else**, for the exact amount of each swap.
- It only runs with **its own key**: it refuses to start if the configured key belongs to any other wallet.

These rules live in the agent's code, not in a smart contract.

## Where the money sits

The family's dollars sit as USD₮ in the agent's own wallet on Celo, [`0x2E5b…eB51`](https://celoscan.io/address/0x2E5b3E46Db5d842EF5be17867900C428E635eB51). One private key can move them. AJ holds it, and the agent uses it from a GitHub Actions secret. AJ tops the wallet up when it runs low.

## How the family spends the naira

cNGN is a naira stablecoin, backed one to one by naira. In Nigeria it trades peer to peer for naira in a bank account. Each family member sells the cNGN on a P2P market and pays the bill from their own account. Ilé delivers the naira on the bill's date; the family member still makes the payment.

## What it costs

Two kinds of cost, shown separately, for the last bill (Gbolahan's ₦2,000 of airtime on 5 December, which took $1.38 of USD₮):

| Cost | USD₮ | Share of the $1.38 |
|---|---|---|
| Textile's fee, its published 2 basis points on Celo ([address book](https://fx-docs.textilecredit.com/protocol/address-book)) | 0.000275 | 0.02% |
| Gas for the approve, the swap and the transfer, paid in USD₮ ([approve](https://celoscan.io/tx/0x442b263970e3fd90dde7138b3e7a9af41f21d0e44c3c64d96e666e14a0e89ffb), [swap](https://celoscan.io/tx/0x2b38c6af9f92421ff6ffaa74e28baa2528d256170208b95c0fe26a1dd23d244e), [transfer](https://celoscan.io/tx/0x75dc0a47d89573fa664939e03277c5dd41ad73f3582dbd48f55e8dbe5cd17b44)) | 0.006619 | 0.48% |
| **All in** | **0.006894** | **0.50%** |

Every payment paid Textile the same 0.02%: 0.000275 to 0.000416 USD₮. The live page's "Textile's fee" figure is that fee alone; gas is extra. The World Bank puts the average cost of sending $200 to sub-Saharan Africa at 8.78% in early 2025 ([Remittance Prices Worldwide](https://remittanceprices.worldbank.org/), cited in [a paper by IIM Bangalore researchers for the South African Reserve Bank's cross-border payments conference](https://www.resbank.co.za/content/dam/sarb/what-we-do/payments-and-settlements/cross-border-payments-conference/documents/paper-cost-patterns-remittance.pdf)).

Textile paid ₦1,440 per dollar, about 6% more than the official ₦1,360 the two rate sources gave. Ilé gets the market rate; it does not beat it.

## Status, including what went wrong

**Working on mainnet**

- ERC-8004 registration, tagged.
- All five bills paid end to end, each confirmed by the person paid: ₦3,000 to Halimah on 26 November, ₦2,000 to Gbolahan on 29 November, ₦2,500 to Eniola on 1 December, ₦2,000 to Halimah on 3 December and ₦2,000 to Gbolahan on 5 December. The second, third and fifth ran on schedule with no one involved; the fourth was started by hand after GitHub skipped the scheduled runs.

**The first payout failed halfway, and was finished safely.** On the first live run the swap succeeded. The agent then checked its cNGN balance to see what arrived, and the public Celo node answered from a server one block behind, so it saw nothing new. The agent refused to record a payment it could not confirm and stopped. The 3,000 cNGN stayed in the agent's own wallet. That failure is still in the public log.

The fix has three parts:

- The agent now reads what a swap delivered from the swap's own receipt, not from a follow-up balance read.
- A new step adopts a completed swap after checking it on-chain. The swap must come from the agent, go to Textile, carry the tag, and deliver exactly the bill amount. The agent then records it as *bought* without buying again. Running `pay halimah-electricity:<swapHash>` did this and delivered the naira.
- A regression test in [`test/receipts.test.ts`](test/receipts.test.ts) reproduces the stale read.

**Hardened after an independent review on 27 November.** Two reviewers read the whole codebase before the remaining payments. They found ways a lost confirmation, a queued run or a failed ledger save could make the agent buy or pay twice. Each one is now fixed and covered by a test in [`test/payout.test.ts`](test/payout.test.ts) or [`test/tagging.test.ts`](test/tagging.test.ts):

- Transaction hashes are recorded the moment they go out, even if the node never answers, and a later run checks them on chain before acting (see *How one bill is paid*).
- Receipts from a confirmation are kept, not fetched again from a node that may be behind.
- Nonces count up within a run, so a lagging node cannot hand out one already used.
- Every run checks out the latest ledger. Saving it retries through network errors, and if someone else changed it meanwhile, the two copies are combined so neither loses a payment or a transfer.
- The ledger records how many transactions the wallet has sent. If the chain shows more, the ledger is out of date, and the agent refuses to buy until it is fixed.
- A crash test in [`test/stress/crash.test.ts`](test/stress/crash.test.ts) stops the agent at each of 30 points in a payment, under four kinds of network trouble, then runs it again. In all 120 cases the bill is bought once and paid once.

**Known limits**

- **Cashing out.** The family sells cNGN for naira peer to peer, then pays each bill from their bank account. They told AJ this; there is no screenshot of the sales. The exchanges we checked do not yet offer a direct cNGN-on-Celo withdrawal: Busha's developer docs list cNGN deposits and withdrawals as unsupported, and Quidax lists no Celo network for cNGN.
- **MiniPay.** MiniPay would not complete phone verification for the family's Nigerian numbers during setup, so the recipients use MetaMask on Celo.
- **The first payment has no stored reference rate.** The recovery step recorded it after the fact. Later payments store the official rate at quote time.
- **One household.** The agent works with any household file. This entry serves one family.

## Run it yourself

```bash
npm ci
npm test                    # 277 tests: rules, schedules, tagging, swaps, recovery, crashes
npm run agent -- status     # balances and what is due; needs AGENT_PRIVATE_KEY
npm run agent -- run --dry-run   # prices every unpaid bill on Textile; moves nothing
npm run agent -- run        # pays whatever is due
npm run agent -- pay <billId>
npm run verify              # checks the ledger against the chain; needs no key
```

`AGENT_PRIVATE_KEY` is the agent wallet's key. Set `GAS_IN_USDT=true` to pay gas in USD₮. To run it for another household, set `AGENT_ADDRESS` to that household's agent wallet; [RUN-YOUR-OWN.md](RUN-YOUR-OWN.md) walks through every step on GitHub.

## Repository map

| Path | What it is |
|---|---|
| [`household.json`](household.json) | Recipients, bills and limits |
| [`src/payout.ts`](src/payout.ts) | Paying one bill, step by step |
| [`src/policy.ts`](src/policy.ts) | The checks every quote must pass |
| [`src/textile.ts`](src/textile.ts) | Textile FX RFQ client and proof of wallet control |
| [`src/chain.ts`](src/chain.ts) | Celo wallet client with the attribution tag built in |
| [`src/receipts.ts`](src/receipts.ts) | Reading token movements from receipts |
| [`src/adopt.ts`](src/adopt.ts) | Recovering a swap the agent completed but could not record |
| [`src/verify.ts`](src/verify.ts) | Checking the ledger against the chain |
| [`src/render.ts`](src/render.ts) | Writing the figures into the page after each run, so it reads without JavaScript |
| [`data/ledger.json`](data/ledger.json) | Every payment and every refusal, committed by the agent |
| [`docs/`](docs/) | The public page and the ERC-8004 agent card |
| [`.github/workflows/agent.yml`](.github/workflows/agent.yml) | The scheduled agent |

## License

MIT
