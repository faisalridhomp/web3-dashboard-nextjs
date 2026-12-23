import {
  BSC_RPC_URL,
  REVALIDATE_SECONDS,
  SOLANA_RPC_URL,
  getBscStats,
  getSolanaStats,
  type DataSource,
} from "@/lib/rpc";

/**
 * Server component: both chains are read on the server at request /
 * revalidation time. Nothing chain-related runs in the browser, and
 * there is no wallet to connect.
 */
// Next.js requires a literal here; keep in sync with REVALIDATE_SECONDS
// in lib/rpc.ts (used for the fetch-level cache and the footer copy).
export const revalidate = 30;

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

function SourceBadge({ source }: { source: DataSource }) {
  if (source === "live") {
    return <span className="badge badge-live">Live · public RPC</span>;
  }
  return (
    <span className="badge badge-sample">
      Sample data — RPC unavailable, values are illustrative only
    </span>
  );
}

export default async function HomePage() {
  const [bsc, solana] = await Promise.all([getBscStats(), getSolanaStats()]);
  const fetchedAt = new Date().toISOString();
  const epochProgress =
    solana.slotsInEpoch > 0
      ? Math.min(100, (solana.slotIndex / solana.slotsInEpoch) * 100)
      : 0;

  return (
    <main className="page">
      <header className="header">
        <p className="eyebrow">Wallet-free · read-only · no API key</p>
        <h1>Web3 Dashboard</h1>
        <p className="lede">
          Live headline statistics for BNB Smart Chain and Solana, fetched
          server-side from public JSON-RPC endpoints. No wallet connect, no
          signing, nothing to approve — just public chain state.
        </p>
      </header>

      <section className="grid" aria-label="Chain statistics">
        <article className="card">
          <div className="card-head">
            <h2>BNB Smart Chain</h2>
            <SourceBadge source={bsc.source} />
          </div>
          <dl className="stats">
            <div className="stat">
              <dt>Block number</dt>
              <dd>{formatNumber(bsc.blockNumber)}</dd>
              <p className="hint">eth_blockNumber</p>
            </div>
            <div className="stat">
              <dt>Gas price</dt>
              <dd>
                {bsc.gasPriceGwei.toLocaleString("en-US", {
                  maximumFractionDigits: 4,
                })}{" "}
                <span className="unit">gwei</span>
              </dd>
              <p className="hint">eth_gasPrice</p>
            </div>
          </dl>
          <p className="endpoint">{BSC_RPC_URL}</p>
        </article>

        <article className="card">
          <div className="card-head">
            <h2>Solana</h2>
            <SourceBadge source={solana.source} />
          </div>
          <dl className="stats">
            <div className="stat">
              <dt>Slot</dt>
              <dd>{formatNumber(solana.slot)}</dd>
              <p className="hint">getSlot</p>
            </div>
            <div className="stat">
              <dt>Epoch</dt>
              <dd>{formatNumber(solana.epoch)}</dd>
              <p className="hint">getEpochInfo</p>
            </div>
          </dl>
          <div className="epoch-progress">
            <div className="epoch-progress-labels">
              <span>
                Slot {formatNumber(solana.slotIndex)} of{" "}
                {formatNumber(solana.slotsInEpoch)} in epoch
              </span>
              <span>{epochProgress.toFixed(1)}%</span>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-valuenow={Math.round(epochProgress)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Epoch progress"
            >
              <div
                className="progress-fill"
                style={{ width: `${epochProgress}%` }}
              />
            </div>
          </div>
          <p className="endpoint">{SOLANA_RPC_URL}</p>
        </article>
      </section>

      <footer className="footer">
        <p>
          Rendered on the server at <time dateTime={fetchedAt}>{fetchedAt}</time>{" "}
          (UTC). Responses are cached and revalidated every{" "}
          {REVALIDATE_SECONDS} seconds, so figures can lag the chain by up to
          that long — this is a snapshot dashboard, not a real-time feed.
        </p>
        <p>
          If a public endpoint is down or rate-limits the request, that card
          falls back to clearly labelled sample data instead of failing.
        </p>
      </footer>
    </main>
  );
}
