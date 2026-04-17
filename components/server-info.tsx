"use client";

import { useCallback, useEffect, useState } from "react";

export function ServerInfo({ connectionId }: { connectionId: string }) {
  const [sections, setSections] = useState<Record<string, Record<string, string>> | null>(null);
  const [dbsize, setDbsize] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(`/api/connections/${connectionId}/info`);
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "failed");
      setSections(j.sections);
      setDbsize(j.dbsize);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [connectionId]);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <div className="p-6 text-sm text-red-400">{error}</div>;
  if (!sections) return <div className="p-6 text-sm text-ink-400">Loading…</div>;

  const highlights = [
    ["Version", sections.Server?.redis_version],
    ["Mode", sections.Server?.redis_mode],
    ["OS", sections.Server?.os],
    ["Uptime (s)", sections.Server?.uptime_in_seconds],
    ["Connected clients", sections.Clients?.connected_clients],
    ["Used memory", sections.Memory?.used_memory_human],
    ["Max memory", sections.Memory?.maxmemory_human],
    ["Total commands", sections.Stats?.total_commands_processed],
    ["Ops/sec", sections.Stats?.instantaneous_ops_per_sec],
    ["Keyspace hits", sections.Stats?.keyspace_hits],
    ["Keyspace misses", sections.Stats?.keyspace_misses],
    ["Role", sections.Replication?.role],
  ].filter(([, v]) => v != null);

  return (
    <div className="p-6 overflow-y-auto h-full">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-xs text-ink-400 uppercase tracking-wide">Database</div>
          <div className="text-2xl font-semibold">{dbsize.toLocaleString()} keys</div>
        </div>
        <button className="btn-secondary" onClick={load} disabled={loading}>
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">
        {highlights.map(([label, value]) => (
          <div key={label as string} className="panel p-3">
            <div className="label">{label}</div>
            <div className="mt-1 text-sm font-mono truncate" title={String(value)}>
              {String(value)}
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-4">
        {Object.entries(sections).map(([name, kv]) => (
          <details key={name} className="panel" open={name === "Server"}>
            <summary className="px-3 py-2 cursor-pointer text-sm font-medium text-ink-200">
              {name}
            </summary>
            <div className="px-3 pb-3 pt-0 grid grid-cols-1 md:grid-cols-2 gap-x-4 text-xs font-mono">
              {Object.entries(kv).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-2 py-0.5 border-b border-ink-800 last:border-0">
                  <span className="text-ink-400 truncate">{k}</span>
                  <span className="text-ink-100 truncate" title={v}>{v}</span>
                </div>
              ))}
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}
