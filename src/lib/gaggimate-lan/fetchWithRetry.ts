function abortError(): Error {
  if (typeof DOMException !== "undefined") {
    return new DOMException("Aborted", "AbortError");
  }
  const e = new Error("Aborted");
  e.name = "AbortError";
  return e;
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError());
      return;
    }
    const t = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(t);
        reject(abortError());
      },
      { once: true },
    );
  });
}

function isRetriableStatus(status: number): boolean {
  return status === 429 || status === 502 || status === 503 || status === 504;
}

/**
 * Retries transient network failures and a few HTTP statuses common on slow LAN devices.
 */
export async function fetchWithRetry(
  fetchImpl: typeof fetch,
  input: string,
  init: RequestInit | undefined,
  opts: { attempts?: number; signal?: AbortSignal } = {},
): Promise<Response> {
  const attempts = opts.attempts ?? 4;
  const signal = opts.signal;
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetchImpl(input, { ...init, signal });
      if (isRetriableStatus(res.status) && i < attempts - 1) {
        await sleep(350 * 2 ** i, signal);
        continue;
      }
      return res;
    } catch (e) {
      lastErr = e;
      const name = e instanceof Error ? e.name : "";
      if (name === "AbortError" || signal?.aborted) throw e;
      if (i < attempts - 1) {
        await sleep(350 * 2 ** i, signal);
        continue;
      }
      throw e;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}
