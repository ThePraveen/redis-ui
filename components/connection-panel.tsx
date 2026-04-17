"use client";

import { useState } from "react";
import { Icon } from "./icons";

export type Connection = {
  id: string;
  name: string;
  host: string;
  port: number;
  db: number;
};

export function ConnectionPanel({
  connections,
  activeId,
  onSelect,
  onDisconnect,
  onAdd,
}: {
  connections: Connection[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onDisconnect: (id: string) => void;
  onAdd: (cfg: {
    name: string;
    host: string;
    port: number;
    db: number;
    username?: string;
    password?: string;
    tls?: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [showForm, setShowForm] = useState(connections.length === 0);
  const [form, setForm] = useState({
    name: "",
    host: "127.0.0.1",
    port: 6379,
    db: 0,
    username: "",
    password: "",
    tls: false,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await onAdd(form);
    setBusy(false);
    if (!res.ok) {
      setError(res.error || "Failed to connect");
      return;
    }
    setShowForm(false);
    setForm((f) => ({ ...f, name: "", password: "" }));
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-3 py-2 border-b border-ink-700">
        <span className="label">Connections</span>
        <button
          className="btn-ghost !p-1"
          onClick={() => setShowForm((s) => !s)}
          title="Add connection"
        >
          <Icon.Plus />
        </button>
      </div>

      <ul className="flex-1 overflow-y-auto py-1">
        {connections.length === 0 && !showForm && (
          <li className="px-3 py-3 text-xs text-ink-400">No active connections.</li>
        )}
        {connections.map((c) => (
          <li key={c.id} className="px-1">
            <div
              className={`group flex items-center justify-between rounded-md px-2 py-1.5 cursor-pointer text-sm ${
                c.id === activeId ? "bg-ink-700 text-ink-100" : "hover:bg-ink-800 text-ink-200"
              }`}
              onClick={() => onSelect(c.id)}
            >
              <div className="min-w-0">
                <div className="truncate font-medium">{c.name}</div>
                <div className="truncate text-[11px] text-ink-400">
                  {c.host}:{c.port} · db {c.db}
                </div>
              </div>
              <button
                className="opacity-0 group-hover:opacity-100 text-ink-400 hover:text-red-400 p-1"
                onClick={(e) => {
                  e.stopPropagation();
                  onDisconnect(c.id);
                }}
                title="Disconnect"
              >
                <Icon.X width={14} height={14} />
              </button>
            </div>
          </li>
        ))}
      </ul>

      {showForm && (
        <form
          onSubmit={submit}
          className="border-t border-ink-700 p-3 space-y-2 bg-ink-900"
        >
          <div>
            <label className="label">Name (optional)</label>
            <input
              className="input mt-1"
              placeholder="My Redis"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="label">Host</label>
              <input
                className="input mt-1"
                value={form.host}
                onChange={(e) => setForm({ ...form, host: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">Port</label>
              <input
                className="input mt-1"
                type="number"
                value={form.port}
                onChange={(e) => setForm({ ...form, port: Number(e.target.value) })}
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="label">Username</label>
              <input
                className="input mt-1"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder="(optional)"
              />
            </div>
            <div>
              <label className="label">Password</label>
              <input
                className="input mt-1"
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="(optional)"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 items-end">
            <div>
              <label className="label">Database</label>
              <input
                className="input mt-1"
                type="number"
                value={form.db}
                onChange={(e) => setForm({ ...form, db: Number(e.target.value) })}
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-ink-200 pb-1.5">
              <input
                type="checkbox"
                checked={form.tls}
                onChange={(e) => setForm({ ...form, tls: e.target.checked })}
              />
              Use TLS
            </label>
          </div>

          {error && <div className="text-xs text-red-400">{error}</div>}

          <div className="flex gap-2 pt-1">
            <button type="submit" className="btn-primary flex-1" disabled={busy}>
              <Icon.Plug /> {busy ? "Connecting…" : "Connect"}
            </button>
            {connections.length > 0 && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
