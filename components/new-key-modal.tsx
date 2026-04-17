"use client";

import { useState } from "react";
import { Icon } from "./icons";

type Type = "string" | "list" | "set" | "hash" | "zset";

export function NewKeyModal({
  connectionId,
  onClose,
  onCreated,
}: {
  connectionId: string;
  onClose: () => void;
  onCreated: (key: string) => void;
}) {
  const [type, setType] = useState<Type>("string");
  const [key, setKey] = useState("");
  const [ttl, setTtl] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // per-type value draft
  const [stringVal, setStringVal] = useState("");
  const [listVals, setListVals] = useState("");
  const [setVals, setSetVals] = useState("");
  const [hashRows, setHashRows] = useState<{ k: string; v: string }[]>([{ k: "", v: "" }]);
  const [zRows, setZRows] = useState<{ score: string; member: string }[]>([
    { score: "0", member: "" },
  ]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!key) {
      setError("key is required");
      return;
    }
    setBusy(true);
    setError(null);

    let value: unknown = null;
    if (type === "string") value = stringVal;
    else if (type === "list") value = listVals.split("\n").filter(Boolean);
    else if (type === "set") value = setVals.split("\n").filter(Boolean);
    else if (type === "hash") {
      const obj: Record<string, string> = {};
      for (const { k, v } of hashRows) if (k) obj[k] = v;
      value = obj;
    } else if (type === "zset") {
      value = zRows
        .filter((r) => r.member)
        .map((r) => ({ member: r.member, score: Number(r.score) || 0 }));
    }

    try {
      const r = await fetch(`/api/connections/${connectionId}/keys`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type, key, value, ttlSec: ttl ? Number(ttl) : undefined }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "failed");
      onCreated(key);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <form
        onSubmit={submit}
        className="panel w-full max-w-lg max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-ink-700">
          <h2 className="text-sm font-semibold">New key</h2>
          <button type="button" className="btn-ghost !p-1" onClick={onClose}>
            <Icon.X />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <div>
            <label className="label">Type</label>
            <div className="mt-1 flex gap-1 flex-wrap">
              {(["string", "list", "set", "hash", "zset"] as Type[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`btn ${type === t ? "btn-primary" : "btn-secondary"}`}
                  onClick={() => setType(t)}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label">Key</label>
            <input
              className="input mt-1 font-mono"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              required
              autoFocus
            />
          </div>
          <div>
            <label className="label">TTL (seconds, optional)</label>
            <input
              className="input mt-1"
              type="number"
              value={ttl}
              onChange={(e) => setTtl(e.target.value)}
              placeholder="persist forever"
            />
          </div>

          {type === "string" && (
            <div>
              <label className="label">Value</label>
              <textarea
                className="input mt-1 min-h-[100px] font-mono"
                value={stringVal}
                onChange={(e) => setStringVal(e.target.value)}
              />
            </div>
          )}
          {type === "list" && (
            <div>
              <label className="label">Values (one per line, RPUSH order)</label>
              <textarea
                className="input mt-1 min-h-[100px] font-mono"
                value={listVals}
                onChange={(e) => setListVals(e.target.value)}
              />
            </div>
          )}
          {type === "set" && (
            <div>
              <label className="label">Members (one per line)</label>
              <textarea
                className="input mt-1 min-h-[100px] font-mono"
                value={setVals}
                onChange={(e) => setSetVals(e.target.value)}
              />
            </div>
          )}
          {type === "hash" && (
            <div>
              <label className="label">Fields</label>
              <div className="mt-1 space-y-1">
                {hashRows.map((r, i) => (
                  <div key={i} className="flex gap-1">
                    <input
                      className="input font-mono"
                      placeholder="field"
                      value={r.k}
                      onChange={(e) => {
                        const next = [...hashRows];
                        next[i] = { ...next[i], k: e.target.value };
                        setHashRows(next);
                      }}
                    />
                    <input
                      className="input font-mono"
                      placeholder="value"
                      value={r.v}
                      onChange={(e) => {
                        const next = [...hashRows];
                        next[i] = { ...next[i], v: e.target.value };
                        setHashRows(next);
                      }}
                    />
                  </div>
                ))}
                <button
                  type="button"
                  className="btn-ghost text-xs"
                  onClick={() => setHashRows([...hashRows, { k: "", v: "" }])}
                >
                  <Icon.Plus width={12} height={12} /> add field
                </button>
              </div>
            </div>
          )}
          {type === "zset" && (
            <div>
              <label className="label">Members</label>
              <div className="mt-1 space-y-1">
                {zRows.map((r, i) => (
                  <div key={i} className="flex gap-1">
                    <input
                      className="input w-24"
                      type="number"
                      step="any"
                      placeholder="score"
                      value={r.score}
                      onChange={(e) => {
                        const next = [...zRows];
                        next[i] = { ...next[i], score: e.target.value };
                        setZRows(next);
                      }}
                    />
                    <input
                      className="input font-mono"
                      placeholder="member"
                      value={r.member}
                      onChange={(e) => {
                        const next = [...zRows];
                        next[i] = { ...next[i], member: e.target.value };
                        setZRows(next);
                      }}
                    />
                  </div>
                ))}
                <button
                  type="button"
                  className="btn-ghost text-xs"
                  onClick={() => setZRows([...zRows, { score: "0", member: "" }])}
                >
                  <Icon.Plus width={12} height={12} /> add member
                </button>
              </div>
            </div>
          )}

          {error && <div className="text-xs text-red-400">{error}</div>}
        </div>

        <div className="flex justify-end gap-2 px-4 py-3 border-t border-ink-700">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? "Creating…" : "Create"}
          </button>
        </div>
      </form>
    </div>
  );
}
