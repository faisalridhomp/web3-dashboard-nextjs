/**
 * Server-side reads from public JSON-RPC endpoints.
 *
 * No wallet, no API key, no signing: these are plain read-only calls
 * (eth_blockNumber / eth_gasPrice on BSC, getSlot / getEpochInfo on
 * Solana) made from a Next.js server component. Responses are cached
 * with ISR (`next: { revalidate }`) so the public endpoints are not
 * hammered on every page view.
 *
 * If an endpoint is unreachable or returns something unexpected, the
 * caller gets clearly-labelled sample data instead of an error page.
 * The `source` field says which one happened — the UI must show it.
 */

export const BSC_RPC_URL = "https://bsc-dataseed.binance.org";
export const SOLANA_RPC_URL = "https://api.mainnet-beta.solana.com";

/** Seconds a fetched response may be reused before revalidation. */
export const REVALIDATE_SECONDS = 30;

const RPC_TIMEOUT_MS = 8_000;

export type DataSource = "live" | "sample";

export interface BscStats {
  source: DataSource;
  /** Latest block number. */
  blockNumber: number;
  /** Current gas price, in gwei. */
  gasPriceGwei: number;
}

export interface SolanaStats {
  source: DataSource;
  /** Current slot (absolute). */
  slot: number;
  /** Current epoch. */
  epoch: number;
  /** Slot index within the current epoch. */
  slotIndex: number;
  /** Total slots in the current epoch. */
  slotsInEpoch: number;
}

/**
 * Fallback values, used ONLY when the live RPC call fails. They are
 * illustrative, not measurements — the UI labels them "sample data".
 */
const BSC_SAMPLE: Omit<BscStats, "source"> = {
  blockNumber: 45_000_000,
  gasPriceGwei: 3,
};

const SOLANA_SAMPLE: Omit<SolanaStats, "source"> = {
  slot: 300_000_000,
  epoch: 700,
  slotIndex: 216_000,
  slotsInEpoch: 432_000,
};

interface JsonRpcResponse<T> {
  jsonrpc: string;
  id: number;
  result?: T;
  error?: { code: number; message: string };
}

async function jsonRpc<T>(
  url: string,
  method: string,
  params: unknown[] = [],
): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    signal: AbortSignal.timeout(RPC_TIMEOUT_MS),
    next: { revalidate: REVALIDATE_SECONDS },
  });

  if (!response.ok) {
    throw new Error(`${method}: HTTP ${response.status}`);
  }

  const payload = (await response.json()) as JsonRpcResponse<T>;
  if (payload.error) {
    throw new Error(`${method}: ${payload.error.message}`);
  }
  if (payload.result === undefined) {
    throw new Error(`${method}: missing result`);
  }
  return payload.result;
}

function parseHexQuantity(value: unknown, field: string): bigint {
  if (typeof value !== "string" || !/^0x[0-9a-fA-F]+$/.test(value)) {
    throw new Error(`${field}: expected hex quantity, got ${String(value)}`);
  }
  return BigInt(value);
}

function parseNonNegativeInt(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new Error(`${field}: expected non-negative number, got ${String(value)}`);
  }
  return value;
}

export async function getBscStats(): Promise<BscStats> {
  try {
    const [blockHex, gasHex] = await Promise.all([
      jsonRpc<string>(BSC_RPC_URL, "eth_blockNumber"),
      jsonRpc<string>(BSC_RPC_URL, "eth_gasPrice"),
    ]);

    const blockNumber = parseHexQuantity(blockHex, "eth_blockNumber");
    const gasPriceWei = parseHexQuantity(gasHex, "eth_gasPrice");

    return {
      source: "live",
      blockNumber: Number(blockNumber),
      // 1 gwei = 1e9 wei. Keep 4 decimal places for display.
      gasPriceGwei: Math.round(Number(gasPriceWei) / 1e5) / 1e4,
    };
  } catch {
    return { source: "sample", ...BSC_SAMPLE };
  }
}

interface SolanaEpochInfo {
  epoch: number;
  slotIndex: number;
  slotsInEpoch: number;
  absoluteSlot: number;
}

export async function getSolanaStats(): Promise<SolanaStats> {
  try {
    const [slot, epochInfo] = await Promise.all([
      jsonRpc<number>(SOLANA_RPC_URL, "getSlot"),
      jsonRpc<SolanaEpochInfo>(SOLANA_RPC_URL, "getEpochInfo"),
    ]);

    return {
      source: "live",
      slot: parseNonNegativeInt(slot, "getSlot"),
      epoch: parseNonNegativeInt(epochInfo?.epoch, "getEpochInfo.epoch"),
      slotIndex: parseNonNegativeInt(
        epochInfo?.slotIndex,
        "getEpochInfo.slotIndex",
      ),
      slotsInEpoch: parseNonNegativeInt(
        epochInfo?.slotsInEpoch,
        "getEpochInfo.slotsInEpoch",
      ),
    };
  } catch {
    return { source: "sample", ...SOLANA_SAMPLE };
  }
}
