# Run Ilé for your own family

Ilé runs for one household: the one in `household.json`. This guide sets up a copy for yours. It takes about 30 minutes, needs no server and no coding, and runs for free on GitHub.

When you finish, an agent with its own wallet pays each of your family's bills in naira (cNGN) on its date, within limits you set, and you get a public page that shows every payment.

## What you need

- A GitHub account.
- A crypto wallet you can add a new account to, such as MetaMask.
- USD₮ on the Celo network: one month of bills, plus about $0.01 of gas per bill. Ilé spends about $1.39 for each ₦2,000.
- For each family member: a Celo wallet address that can hold cNGN, for example from MetaMask or MiniPay.

## 1. Copy the repository

1. Open [github.com/Plutoski/ile](https://github.com/Plutoski/ile).
2. Select **Fork**, then **Create fork**.

Your copy has Ilé's code and Ilé's own records. Step 4 removes the records.

## 2. Make a wallet only for the agent

The agent signs its own transactions, so it needs its own wallet. Do not use a wallet that holds anything else.

1. In MetaMask, open the account list and select **Add account**. Name it, for example, "Family bills agent".
2. Copy the new account's address. It starts with `0x`.
3. Open the account's details and select **Show private key**. Copy the key. You use it once, in step 3, and nowhere else.
4. Send the USD₮ for your bills to the new address, on the **Celo** network.

## 3. Give your copy the wallet

In your fork on GitHub, open **Settings**, then **Secrets and variables**, then **Actions**.

1. On the **Secrets** tab, select **New repository secret**. Name it `AGENT_PRIVATE_KEY` and paste the key from step 2. GitHub hides it, even from you, after you save it.
2. On the **Variables** tab, add these variables:

   | Name | Value | What it does |
   |---|---|---|
   | `AGENT_ADDRESS` | The address from step 2 | The agent refuses to run if the key belongs to any other wallet. |
   | `GAS_IN_USDT` | `true` | Pays gas in USD₮, so the wallet needs no CELO. |
   | `ATTRIBUTION_CODE` | Optional | Your own ERC-8021 code, if you have one. Without it, transactions carry Ilé's code. |

## 4. Describe your household

1. In your fork, open `household.json` and select the pencil icon to edit it.
2. Change it to your family. `household.example.json` shows every field. A bill can be `monthly` on a day of the month, or `once` on a date:

   ```json
   {
     "name": "The Okafor household, Enugu",
     "sender": "Chidi (Toronto)",
     "recipients": [
       { "id": "mum", "name": "Mum", "relation": "mother", "address": "0x…" }
     ],
     "bills": [
       { "id": "electricity", "label": "Prepaid electricity top-up", "recipientId": "mum", "amountNgn": 5000, "schedule": { "kind": "monthly", "day": 1 } }
     ],
     "policy": { "maxUsdtPerPayout": 5, "maxUsdtPerMonth": 20, "maxSpreadPct": 3 }
   }
   ```

   - `amountNgn` is the naira the person receives.
   - `maxUsdtPerPayout` and `maxUsdtPerMonth` cap what the agent can spend, in dollars, fee included.
   - `maxSpreadPct` is how far below the official exchange rate the agent may go. If a quote is worse, it pays nothing that day.

3. Commit the change.
4. Delete Ilé's records, so your agent starts with an empty ledger: `data/ledger.json`, `data/identity.json`, `docs/data/ledger.json` and `docs/data/identity.json`. Open each file, select the three-dot menu, then **Delete file**.
5. In `docs/index.html`, delete the section that starts with `<section id="family"`, which holds AJ's family's messages. Then search the file for `AJ` and put your own name in its place. The figures on the page fill themselves in after your agent's first run.

## 5. Turn it on

GitHub turns off scheduled workflows in a fork until you turn them on.

1. Open the **Actions** tab and select **I understand my workflows, go ahead and enable them**.
2. Select **agent** on the left, then **Run workflow**. Choose **dry-run** and run it.

   The dry run asks Textile FX for a real price for each unpaid bill and checks it against your limits. It sends nothing. Every bill should say `would pay at`. A bill that says `REFUSE` gives the reason.
3. That's all. From now on, the agent runs every four hours and pays each bill on its date, Lagos time. Each run writes what it did to `data/ledger.json`.

## 6. Optional: your public page and identity

- **Page:** open **Settings**, then **Pages**. Under **Branch**, choose `main` and `/docs`, then save. Your page appears at `https://<your-username>.github.io/ile/` and shows every payment, with links to Celo.
- **ERC-8004 identity:** edit `docs/agent.json` with your agent's name and page address. Then run the **agent** workflow with **register**, and put the address of your `agent.json` in **arg**.
- **Self Agent ID:** run **self-link**, open the link in the run's log, and scan its QR code with the Self app within 15 minutes. Then run **self-status**.

## Good to know

- **Naira arrives as cNGN.** It is a naira stablecoin on Celo, one cNGN to one naira. Your family receives it in their wallet; it is not paid to the electricity company or the network directly.
- **The key lives in one place.** It is only in your repository's secret. The workflow passes it to the agent, and GitHub masks it in every log.
- **Topping up:** send more USD₮ to the agent's address at any time.
- **Stopping:** open **Actions**, select **agent**, then the three-dot menu, then **Disable workflow**. The money stays in the agent's wallet, and you can move it out with the key.
