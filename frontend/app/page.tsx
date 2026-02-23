"use client";

import { FormEvent, useMemo, useState } from "react";
import { exportAffectedDomainsCsv, exportAffectedInboxesCsv, login, runScan } from "../lib/api";
import { DomainRow, RiskBucket } from "../lib/types";

function formatDate(input: string | null): string {
  if (!input) return "N/A";
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return "N/A";
  return date.toISOString().slice(0, 10);
}

function bucketClass(bucket: RiskBucket): string {
  if (!bucket) return "unknown";
  return bucket;
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default function HomePage() {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [domains, setDomains] = useState<DomainRow[]>([]);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [riskFilter, setRiskFilter] = useState<"all" | "urgent" | "medium" | "safe" | "na">("all");
  const [providerFilter, setProviderFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  const filteredDomains = useMemo(() => {
    return domains.filter((d) => {
      if (riskFilter !== "all") {
        if (riskFilter === "na" && d.riskBucket !== null) return false;
        if (riskFilter !== "na" && d.riskBucket !== riskFilter) return false;
      }
      if (providerFilter !== "all" && d.provider !== providerFilter) return false;
      if (search && !d.domain.includes(search.toLowerCase())) return false;
      return true;
    });
  }, [domains, riskFilter, providerFilter, search]);

  const selectedDomains = useMemo(
    () => filteredDomains.filter((d) => selected[d.domain]).map((d) => d.domain),
    [filteredDomains, selected]
  );

  async function handleLogin(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      setLoading(true);
      const result = await login(username, password);
      setToken(result.token);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleScan() {
    if (!token) return;
    setError(null);
    setLoading(true);
    try {
      const result = await runScan(token);
      setDomains(result.domains);
      setSelected({});
    } catch (e) {
      setError(e instanceof Error ? e.message : "Scan failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleExportInboxes() {
    if (!token) return;
    setError(null);
    setLoading(true);
    try {
      const blob = await exportAffectedInboxesCsv(token);
      downloadBlob(blob, `affected-inboxes-${new Date().toISOString().slice(0, 10)}.csv`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Inbox export failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleExportDomains() {
    if (!token) return;
    setError(null);
    setLoading(true);
    try {
      const blob = await exportAffectedDomainsCsv(token);
      downloadBlob(blob, `affected-domains-${new Date().toISOString().slice(0, 10)}.csv`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Domain export failed");
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <main>
        <section className="card stack" style={{ maxWidth: 420, margin: "60px auto" }}>
          <h1>Domain Health Dashboard</h1>
          <p>Internal login for Smartlead risk + Spaceship pricing.</p>
          <form className="stack" onSubmit={handleLogin}>
            <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Username" />
            <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" type="password" />
            <button disabled={loading} type="submit">
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>
          {error ? <p style={{ color: "var(--danger)" }}>{error}</p> : null}
        </section>
      </main>
    );
  }

  const providerOptions = Array.from(new Set(domains.map((d) => d.provider))).sort();

  return (
    <main className="stack">
      <section className="card stack">
        <div className="row">
          <h1 className="grow">Domain Risk Dashboard</h1>
          <button className="secondary" onClick={handleExportInboxes} disabled={loading}>
            Export affected inboxes
          </button>
          <button className="secondary" onClick={handleExportDomains} disabled={loading}>
            Export affected domains
          </button>
          <button className="secondary" disabled title="Demo only">
            Renew selected domains
          </button>
          <button onClick={handleScan} disabled={loading}>
            {loading ? "Running..." : "Run Scan"}
          </button>
        </div>

        <div className="row">
          <input placeholder="Search domain" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select value={riskFilter} onChange={(e) => setRiskFilter(e.target.value as "all" | "urgent" | "medium" | "safe" | "na")}>
            <option value="all">All risk</option>
            <option value="urgent">Urgent (&lt;15d)</option>
            <option value="medium">Medium (15-45d)</option>
            <option value="safe">Safe (&gt;45d)</option>
            <option value="na">N/A</option>
          </select>
          <select value={providerFilter} onChange={(e) => setProviderFilter(e.target.value)}>
            <option value="all">All providers</option>
            {providerOptions.map((provider) => (
              <option key={provider} value={provider}>
                {provider}
              </option>
            ))}
          </select>
        </div>

        <p>
          Domains loaded: <strong>{filteredDomains.length}</strong> | Selected: <strong>{selectedDomains.length}</strong>
        </p>

        <table>
          <thead>
            <tr>
              <th>Select</th>
              <th>Domain</th>
              <th>Provider</th>
              <th>Premium</th>
              <th>Source inboxes</th>
              <th>Expiry</th>
              <th>Days left</th>
              <th>Risk</th>
              <th className="notes-col">Notes</th>
            </tr>
          </thead>
          <tbody>
            {filteredDomains.map((row) => (
              <tr key={row.domain}>
                <td>
                  <input
                    type="checkbox"
                    checked={Boolean(selected[row.domain])}
                    onChange={(e) => setSelected((prev) => ({ ...prev, [row.domain]: e.target.checked }))}
                  />
                </td>
                <td>{row.domain}</td>
                <td>{row.provider}</td>
                <td>{row.isPremium === null ? "N/A" : row.isPremium ? "Yes" : "No"}</td>
                <td>{row.sourceEmailCount}</td>
                <td>{formatDate(row.expiryAt)}</td>
                <td>{row.daysToExpiry ?? "N/A"}</td>
                <td>
                  <span className={`badge ${bucketClass(row.riskBucket)}`}>{row.riskBucket ?? "N/A"}</span>
                </td>
                <td className="notes-col">{row.notes.join(" | ") || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {error ? <p style={{ color: "var(--danger)" }}>{error}</p> : null}
    </main>
  );
}
