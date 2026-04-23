import { NextRequest } from "next/server";
import { DEFAULT_GAGGIMATE_HOST } from "@/lib/requirements";

/**
 * Dev proxy: GET `/api/gaggi/api/history/index.bin` → controller `/api/history/index.bin`.
 * Base URL: `GAGGIMATE_BASE_URL` if set, else `http://${DEFAULT_GAGGIMATE_HOST}`.
 */
function upstreamUrl(request: NextRequest): URL | null {
  const raw = process.env.GAGGIMATE_BASE_URL?.trim();
  const base = (raw || `http://${DEFAULT_GAGGIMATE_HOST}`).replace(/\/$/, "");
  const prefix = "/api/gaggi";
  let path = request.nextUrl.pathname;
  if (!path.startsWith(prefix)) return null;
  path = path.slice(prefix.length) || "/";
  try {
    return new URL(`${base}${path}${request.nextUrl.search}`);
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const target = upstreamUrl(request);
  if (!target) {
    return new Response(JSON.stringify({ error: "Invalid /api/gaggi path." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method: "GET",
      headers: {
        Accept: request.headers.get("Accept") ?? "*/*",
      },
      cache: "no-store",
    });
  } catch (e) {
    return new Response(
      JSON.stringify({
        error: `Cannot reach controller at ${target.origin} (${String(e)}). Prefer **GAGGIMATE_BASE_URL** with the device **IP** — Node often cannot resolve **.local** (mDNS).`,
      }),
      { status: 502, headers: { "Content-Type": "application/json" } },
    );
  }

  const body = upstream.body;
  const headers = new Headers(upstream.headers);
  headers.set("Access-Control-Allow-Origin", request.headers.get("Origin") ?? "*");

  return new Response(body, {
    status: upstream.status,
    headers,
  });
}
