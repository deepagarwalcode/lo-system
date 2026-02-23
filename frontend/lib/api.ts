import { DomainRow } from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000/api";

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {})
    }
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? `Request failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export async function login(username: string, password: string): Promise<{ token: string; username: string }> {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password })
  });
}

export async function runScan(token: string): Promise<{ totals: Record<string, number>; domains: DomainRow[] }> {
  return request(
    "/scan/run",
    {
      method: "POST",
      body: JSON.stringify({})
    },
    token
  );
}

export async function fetchSpaceshipPrices(
  token: string,
  domains: string[],
  years = 1
): Promise<{ rows: Array<{ domain: string; provider: string; price: number | null; currency: string | null; message: string }>; totalEstimated: number }> {
  return request(
    "/pricing/spaceship",
    {
      method: "POST",
      body: JSON.stringify({ domains, years })
    },
    token
  );
}

async function requestBlob(path: string, token: string): Promise<Blob> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(text || `Request failed: ${response.status}`);
  }
  return response.blob();
}

export async function exportAffectedInboxesCsv(token: string): Promise<Blob> {
  return requestBlob("/exports/inboxes.csv", token);
}

export async function exportAffectedDomainsCsv(token: string): Promise<Blob> {
  return requestBlob("/exports/domains.csv", token);
}
