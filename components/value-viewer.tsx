"use client";

import { useCallback, useEffect, useState } from "react";
import { Icon } from "./icons";
import { fmtTtl, tryPrettyJson } from "@/lib/format";

type KeyDetail = {
  key: string;
  type: string;
  pttl: number;
  size: number;
  exists: boolean;
  value: unknown;
};

export function ValueViewer({
  connectionId,
  keyName,
  onDeleted,
  onRenamed,
  onChanged,
}: {
  connectionId: string;
  keyName: string;
  onDeleted: () => void;
  onRenamed: (newKey: string) => void;
  onChanged: () => void;
}) {
  const [detail, setDetail] = useState<KeyDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [stringDraft, setStringDraft] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(
        `/api/connections/${connectionId}/key?key=${encodeURIComponent(keyName)}`,
      );
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "failed");
      setDetail(j as KeyDetail);
      if (j.type === "string") setStringDraft((j.value as string) ?? "");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [connectionId, keyName]);

  useEffect(() => {
    setEditing(false);
    load();
  }, [load]);

  async function patch(op: string, extra: Record<string, unknown>) {
    const r = await fetch(`/api/connections/${connectionId}/key`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ op, key: keyName, ...extra }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || "failed");
  }

  async function deleteKey() {
    if (!confirm(`Delete key "${keyName}"?`)) return;
    const r = await fetch(
      `/api/connections/${connectionId}/key?key=${encodeURIComponent(keyName)}`,
      { method: "DELETE" },
    );
    if (!r.ok) {
      alert("delete failed");
      return;
    }
    onDeleted();
  }

  async function rename() {
    const newKey = prompt("New key name", keyName);
    if (!newKey || newKey === keyName) return;
    try {
      await patch("rename", { newKey });
      onRenamed(newKey);
    } catch (e) {
      alert((e as Error).message);
    }
  }

  async function setTtl() {
    const s = prompt(
      "New TTL in seconds (0 or negative to persist / remove TTL)",
      detail?.pttl && detail.pttl > 0 ? String(Math.ceil(detail.pttl / 1000)) : "",
    );
    if (s === null) return;
    try {
      await patch("ttl", { ttlSec: Number(s) });
      load();
      onChanged();
    } catch (e) {
      alert((e as Error).message);
    }
  }

  if (!detail && loading) {
    return <div className="p-6 text-sm text-ink-400">Loading…</div>;
  }
  if (error) return <div className="p-6 text-sm text-red-400">{error}</div>;
  if (!detail) return null;
  if (!detail.exists) {
    return (
      <div className="p-6 text-sm text-ink-400">
        Key <span className="font-mono">{keyName}</span> no longer exists.
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-4 py-3 border-b border-ink-700">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`tag tag-${detail.type}`}>{detail.type}</span>
          <span className="font-mono text-sm truncate flex-1" title={keyName}>
            {keyName}
          </span>
          <button className="btn-ghost !p-1.5" title="Copy key name" onClick={() => navigator.clipboard?.writeText(keyName)}>
            <Icon.Copy />
          </button>
          <button className="btn-ghost !p-1.5" title="Rename" onClick={rename}>
            <Icon.Edit />
          </button>
          <button className="btn-ghost !p-1.5" title="Set TTL" onClick={setTtl}>
            <Icon.Clock />
          </button>
          <button className="btn-danger !py-1 !px-2" onClick={deleteKey} title="Delete">
            <Icon.Trash /> Delete
          </button>
        </div>
        <div className="mt-1 text-[11px] text-ink-400 flex gap-4">
          <span>size: {detail.size}</span>
          <span>ttl: {fmtTtl(detail.pttl)}</span>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4">
        {detail.type === "string" && (
          <StringView
            value={(detail.value as string) ?? ""}
            draft={stringDraft}
            setDraft={setStringDraft}
            editing={editing}
            onEdit={() => setEditing(true)}
            onCancel={() => {
              setStringDraft((detail.value as string) ?? "");
              setEditing(false);
            }}
            onSave={async () => {
              try {
                await patch("setString", { value: stringDraft });
                setEditing(false);
                load();
                onChanged();
              } catch (e) {
                alert((e as Error).message);
              }
            }}
          />
        )}
        {detail.type === "list" && (
          <ListView
            items={(detail.value as string[]) ?? []}
            onPush={async (side, values) => {
              await patch("listPush", { side, values });
              load();
              onChanged();
            }}
            onRemove={async (value) => {
              await patch("listRem", { count: 1, value });
              load();
              onChanged();
            }}
            onEditAt={async (index, value) => {
              await patch("listSet", { index, value });
              load();
            }}
          />
        )}
        {detail.type === "hash" && (
          <HashView
            entries={((detail.value as { entries: { field: string; value: string }[] })?.entries) ?? []}
            onSet={async (field, value) => {
              await patch("hashSet", { field, value });
              load();
              onChanged();
            }}
            onDel={async (field) => {
              await patch("hashDel", { fields: [field] });
              load();
              onChanged();
            }}
          />
        )}
        {detail.type === "set" && (
          <SetView
            members={((detail.value as { members: string[] })?.members) ?? []}
            onAdd={async (members) => {
              await patch("setAdd", { members });
              load();
              onChanged();
            }}
            onRem={async (m) => {
              await patch("setRem", { members: [m] });
              load();
              onChanged();
            }}
          />
        )}
        {detail.type === "zset" && (
          <ZSetView
            entries={(detail.value as { member: string; score: number }[]) ?? []}
            onAdd={async (entries) => {
              await patch("zAdd", { entries });
              load();
              onChanged();
            }}
            onRem={async (m) => {
              await patch("zRem", { members: [m] });
              load();
              onChanged();
            }}
          />
        )}
        {detail.type === "stream" && (
          <StreamView entries={(detail.value as [string, string[]][]) ?? []} />
        )}
      </div>
    </div>
  );
}

/* ---------- type-specific views ---------- */

function StringView({
  value,
  draft,
  setDraft,
  editing,
  onEdit,
  onCancel,
  onSave,
}: {
  value: string;
  draft: string;
  setDraft: (s: string) => void;
  editing: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const pretty = !editing ? tryPrettyJson(value) : null;
  return (
    <div className="space-y-2">
      <div className="flex justify-end gap-2">
        {!editing && pretty && (
          <span className="text-[11px] text-ink-400 self-center">JSON detected — auto-formatted</span>
        )}
        {!editing ? (
          <button className="btn-secondary" onClick={onEdit}>
            <Icon.Edit /> Edit
          </button>
        ) : (
          <>
            <button className="btn-ghost" onClick={onCancel}>
              Cancel
            </button>
            <button className="btn-primary" onClick={onSave}>
              <Icon.Save /> Save
            </button>
          </>
        )}
      </div>
      {editing ? (
        <textarea
          className="input min-h-[300px] font-mono whitespace-pre"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
      ) : (
        <pre className="panel p-3 text-xs font-mono whitespace-pre-wrap break-all overflow-auto max-h-[70vh]">
          {pretty ?? value}
        </pre>
      )}
    </div>
  );
}

function ListView({
  items,
  onPush,
  onRemove,
  onEditAt,
}: {
  items: string[];
  onPush: (side: "l" | "r", values: string[]) => Promise<void>;
  onRemove: (value: string) => Promise<void>;
  onEditAt: (index: number, value: string) => Promise<void>;
}) {
  const [val, setVal] = useState("");
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          className="input flex-1"
          placeholder="new value"
          value={val}
          onChange={(e) => setVal(e.target.value)}
        />
        <button
          className="btn-secondary"
          onClick={async () => {
            if (!val) return;
            await onPush("l", [val]);
            setVal("");
          }}
          title="LPUSH"
        >
          ← Push
        </button>
        <button
          className="btn-primary"
          onClick={async () => {
            if (!val) return;
            await onPush("r", [val]);
            setVal("");
          }}
          title="RPUSH"
        >
          Push →
        </button>
      </div>
      <div className="panel divide-y divide-ink-700">
        {items.length === 0 && (
          <div className="px-3 py-4 text-xs text-ink-400">empty list</div>
        )}
        {items.map((it, i) => (
          <div key={i} className="flex items-center gap-2 px-3 py-1.5">
            <span className="text-[10px] tabular-nums text-ink-400 w-10">{i}</span>
            <span className="flex-1 text-xs font-mono break-all">{it}</span>
            <button
              className="btn-ghost !p-1"
              onClick={async () => {
                const v = prompt("New value", it);
                if (v !== null && v !== it) await onEditAt(i, v);
              }}
              title="Edit"
            >
              <Icon.Edit width={14} height={14} />
            </button>
            <button
              className="btn-ghost !p-1 text-red-400"
              onClick={() => onRemove(it)}
              title="Remove"
            >
              <Icon.Trash width={14} height={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function HashView({
  entries,
  onSet,
  onDel,
}: {
  entries: { field: string; value: string }[];
  onSet: (field: string, value: string) => Promise<void>;
  onDel: (field: string) => Promise<void>;
}) {
  const [f, setF] = useState("");
  const [v, setV] = useState("");
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input className="input flex-1" placeholder="field" value={f} onChange={(e) => setF(e.target.value)} />
        <input className="input flex-1" placeholder="value" value={v} onChange={(e) => setV(e.target.value)} />
        <button
          className="btn-primary"
          onClick={async () => {
            if (!f) return;
            await onSet(f, v);
            setF("");
            setV("");
          }}
        >
          <Icon.Plus /> Set
        </button>
      </div>
      <div className="panel divide-y divide-ink-700">
        {entries.length === 0 && <div className="px-3 py-4 text-xs text-ink-400">empty hash</div>}
        {entries.map((e) => (
          <div key={e.field} className="flex items-center gap-2 px-3 py-1.5">
            <span className="text-xs font-mono text-ink-300 w-40 truncate">{e.field}</span>
            <span className="flex-1 text-xs font-mono break-all">{e.value}</span>
            <button
              className="btn-ghost !p-1"
              onClick={async () => {
                const nv = prompt(`Value for ${e.field}`, e.value);
                if (nv !== null && nv !== e.value) await onSet(e.field, nv);
              }}
              title="Edit"
            >
              <Icon.Edit width={14} height={14} />
            </button>
            <button
              className="btn-ghost !p-1 text-red-400"
              onClick={() => onDel(e.field)}
              title="Delete"
            >
              <Icon.Trash width={14} height={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function SetView({
  members,
  onAdd,
  onRem,
}: {
  members: string[];
  onAdd: (members: string[]) => Promise<void>;
  onRem: (m: string) => Promise<void>;
}) {
  const [val, setVal] = useState("");
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input className="input flex-1" placeholder="member" value={val} onChange={(e) => setVal(e.target.value)} />
        <button
          className="btn-primary"
          onClick={async () => {
            if (!val) return;
            await onAdd([val]);
            setVal("");
          }}
        >
          <Icon.Plus /> Add
        </button>
      </div>
      <div className="panel divide-y divide-ink-700">
        {members.length === 0 && <div className="px-3 py-4 text-xs text-ink-400">empty set</div>}
        {members.map((m) => (
          <div key={m} className="flex items-center gap-2 px-3 py-1.5">
            <span className="flex-1 text-xs font-mono break-all">{m}</span>
            <button className="btn-ghost !p-1 text-red-400" onClick={() => onRem(m)} title="Remove">
              <Icon.Trash width={14} height={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function ZSetView({
  entries,
  onAdd,
  onRem,
}: {
  entries: { member: string; score: number }[];
  onAdd: (entries: { member: string; score: number }[]) => Promise<void>;
  onRem: (m: string) => Promise<void>;
}) {
  const [m, setM] = useState("");
  const [s, setS] = useState("0");
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input className="input flex-1" placeholder="member" value={m} onChange={(e) => setM(e.target.value)} />
        <input
          className="input w-28"
          type="number"
          step="any"
          placeholder="score"
          value={s}
          onChange={(e) => setS(e.target.value)}
        />
        <button
          className="btn-primary"
          onClick={async () => {
            if (!m) return;
            await onAdd([{ member: m, score: Number(s) }]);
            setM("");
            setS("0");
          }}
        >
          <Icon.Plus /> Add
        </button>
      </div>
      <div className="panel divide-y divide-ink-700">
        {entries.length === 0 && <div className="px-3 py-4 text-xs text-ink-400">empty sorted set</div>}
        {entries.map((e) => (
          <div key={e.member} className="flex items-center gap-2 px-3 py-1.5">
            <span className="text-xs tabular-nums text-ink-300 w-20">{e.score}</span>
            <span className="flex-1 text-xs font-mono break-all">{e.member}</span>
            <button className="btn-ghost !p-1 text-red-400" onClick={() => onRem(e.member)} title="Remove">
              <Icon.Trash width={14} height={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function StreamView({ entries }: { entries: [string, string[]][] }) {
  if (!entries.length) return <div className="text-xs text-ink-400">empty stream</div>;
  return (
    <div className="panel divide-y divide-ink-700">
      {entries.map(([id, fields]) => (
        <div key={id} className="px-3 py-2">
          <div className="text-[11px] font-mono text-ink-400">{id}</div>
          <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-0.5 text-xs font-mono">
            {fields.map((v, i) =>
              i % 2 === 0 ? (
                <span key={i} className="text-ink-300">{v}</span>
              ) : (
                <span key={i} className="break-all">{v}</span>
              ),
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
