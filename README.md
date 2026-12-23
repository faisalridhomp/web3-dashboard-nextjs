# Web3 Dashboard (Next.js)

A small, wallet-free dashboard showing headline on-chain statistics for
**BNB Smart Chain (BSC)** and **Solana**. Built with Next.js (App Router),
React, and TypeScript, with plain CSS — no Tailwind, no wallet connect, no
API key, no account.

## What it shows

| Chain  | Statistic    | JSON-RPC method  | Public endpoint                          |
| ------ | ------------ | ---------------- | ---------------------------------------- |
| BSC    | Block number | `eth_blockNumber` | `https://bsc-dataseed.binance.org`       |
| BSC    | Gas price    | `eth_gasPrice`    | `https://bsc-dataseed.binance.org`       |
| Solana | Slot         | `getSlot`         | `https://api.mainnet-beta.solana.com`    |
| Solana | Epoch (+ progress within the epoch) | `getEpochInfo` | `https://api.mainnet-beta.solana.com` |

## How it works

- The home page is a **React server component**. Both chains are read on
  the server (`lib/rpc.ts`); nothing chain-related runs in the browser.
- Responses are cached with Next.js ISR: `revalidate = 30` seconds. A page
  view therefore shows a snapshot that can lag the chain by up to ~30
  seconds. This is deliberate — it keeps load on the public endpoints low.
- Each RPC call has an 8-second timeout and its result is validated
  (hex quantity for BSC, non-negative numbers for Solana) before use.
- **Fallback:** if an endpoint is unreachable, times out, rate-limits, or
  returns something unexpected, that chain's card falls back to built-in
  **sample data** and is labelled as such in the UI ("Sample data — RPC
  unavailable, values are illustrative only"). Sample values are never
  presented as live measurements, and one chain failing does not take
  down the other card or the page.

## Run it

Requires Node.js >= 18.18.

```bash
npm install
npm run dev     # development server, http://localhost:3000
```

Production:

```bash
npm run build   # production build
npm run start   # serve the production build
```

Type-check only:

```bash
npm run typecheck
```

No environment variables are needed. There are no secrets in this repo and
none are required to run it.

## Project layout

```
app/
  layout.tsx    Root layout + metadata
  page.tsx      Server component: fetches both chains, renders the cards
  globals.css   Plain-CSS dark theme (no CSS framework)
lib/
  rpc.ts        Public JSON-RPC reads, validation, sample-data fallback
```

## Limitations (honest list)

- **Snapshot, not real-time.** No WebSocket subscriptions or polling in
  the browser; figures refresh at most every 30 seconds via ISR, and only
  when someone requests the page.
- **Public endpoints are best-effort.** `bsc-dataseed.binance.org` and
  `api.mainnet-beta.solana.com` are free public RPCs with rate limits and
  no uptime guarantee. Under heavy traffic they may throttle, in which
  case the affected card shows labelled sample data. For production use,
  point `BSC_RPC_URL` / `SOLANA_RPC_URL` in `lib/rpc.ts` at your own node
  or a paid provider.
- **Headline stats only.** No balances, token prices, transaction lookup,
  or historical charts — by design, since all of that would need either a
  wallet address from the visitor or an indexed data provider.
- **Single page.** One route (`/`), no API routes, no database, no auth.
- Gas price is the node's `eth_gasPrice` suggestion converted to gwei; it
  is not a fee-market prediction and BSC fees can differ per transaction.

## License

MIT — see [LICENSE](LICENSE).
