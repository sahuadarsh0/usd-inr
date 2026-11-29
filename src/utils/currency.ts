export interface ExchangeRateState {
  rate: number;
  updatedAt: number; // epoch ms
  source: string;
  isCached: boolean;
}

const STORAGE_KEY = 'rupeecalc_usd_inr_rate_v1';
// Reasonable fallback only if user has zero network AND zero prior cache on very first boot
const EMERGENCY_FALLBACK_RATE = 92.94;

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const usdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(amount: number): string {
  if (!Number.isFinite(amount)) return '₹0.00';
  // Prevent -₹0.00
  const safe = Math.abs(amount) < 0.005 ? 0 : amount;
  return inrFormatter.format(safe);
}

export function formatUSD(amount: number): string {
  if (!Number.isFinite(amount)) return '$0.00';
  const safe = Math.abs(amount) < 0.005 ? 0 : amount;
  return usdFormatter.format(safe);
}

/**
 * Returns compact Indian numbering readout (Lakh / Crore) for >= 1,00,000 INR.
 */
export function formatIndianCompact(amount: number): string | null {
  const abs = Math.abs(amount);
  if (!Number.isFinite(abs) || abs < 100_000) return null;

  const sign = amount < 0 ? '-' : '';
  if (abs >= 10_000_000) {
    const cr = abs / 10_000_000;
    return `${sign}₹${cr.toFixed(cr >= 100 ? 1 : 2)} Crore`;
  }
  const lakh = abs / 100_000;
  return `${sign}₹${lakh.toFixed(lakh >= 100 ? 1 : 2)} Lakh`;
}

export function loadCachedRate(): ExchangeRateState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ExchangeRateState>;
      if (typeof parsed.rate === 'number' && parsed.rate > 10 && parsed.rate < 500) {
        return {
          rate: parsed.rate,
          updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
          source: typeof parsed.source === 'string' ? parsed.source : 'Cached',
          isCached: true,
        };
      }
    }
  } catch {
    // ignore storage failures
  }

  return {
    rate: EMERGENCY_FALLBACK_RATE,
    updatedAt: 0,
    source: 'Offline fallback',
    isCached: true,
  };
}

function saveCachedRate(state: ExchangeRateState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

async function fetchWithTimeout(url: string, timeoutMs = 6000): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal, cache: 'no-store' });
  } finally {
    clearTimeout(id);
  }
}

export async function fetchLiveUsdToInr(): Promise<ExchangeRateState> {
  // Provider 1: ExchangeRate-API Open Access (high precision, daily/live mid-market)
  try {
    const res = await fetchWithTimeout('https://open.er-api.com/v6/latest/USD');
    if (res.ok) {
      const data = await res.json();
      const inr = data?.rates?.INR;
      if (typeof inr === 'number' && inr > 10 && inr < 500) {
        const next: ExchangeRateState = {
          rate: inr,
          updatedAt: Date.now(),
          source: 'ExchangeRate-API',
          isCached: false,
        };
        saveCachedRate(next);
        return next;
      }
    }
  } catch {
    // try fallback
  }

  // Provider 2: Frankfurter (ECB reference rate)
  try {
    const res = await fetchWithTimeout('https://api.frankfurter.dev/v1/latest?base=USD&symbols=INR');
    if (res.ok) {
      const data = await res.json();
      const inr = data?.rates?.INR;
      if (typeof inr === 'number' && inr > 10 && inr < 500) {
        const next: ExchangeRateState = {
          rate: inr,
          updatedAt: Date.now(),
          source: 'Frankfurter ECB',
          isCached: false,
        };
        saveCachedRate(next);
        return next;
      }
    }
  } catch {
    // try fallback
  }

  // Provider 3: Fawaz Ahmed Currency API via jsDelivr CDN
  try {
    const res = await fetchWithTimeout(
      'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json'
    );
    if (res.ok) {
      const data = await res.json();
      const inr = data?.usd?.inr;
      if (typeof inr === 'number' && inr > 10 && inr < 500) {
        const next: ExchangeRateState = {
          rate: inr,
          updatedAt: Date.now(),
          source: 'CurrencyAPI',
          isCached: false,
        };
        saveCachedRate(next);
        return next;
      }
    }
  } catch {
    // return cached
  }

  return loadCachedRate();
}

export function formatRelativeAge(updatedAt: number, now = Date.now()): string {
  if (!updatedAt) return 'Offline rate';
  const diffSec = Math.max(0, Math.floor((now - updatedAt) / 1000));
  if (diffSec < 45) return 'Updated just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `Updated ${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Updated ${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `Updated ${days}d ago`;
}
