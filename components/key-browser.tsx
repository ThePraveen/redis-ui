"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "./icons";
import { fmtTtl } from "@/lib/format";

export type KeyItem = { key: string; type: string; pttl: number };

export function KeyBrowser({
  connectionId,
  selectedKey,
  onSelect,
  refreshToken,
  onNewKey,
}: {
  connectionId: string;
  selectedKey: string | null;
  onSelect: (k: string) => void;
  refreshToken: number;
  onNewKey: () => void;
}) {
  const [match, setMatch] = useState("*");
  const [pattern, setPattern] = useState("*"); // applied pattern
  const [cursor, setCursor] = useState("0");
  const [keys, setKeys] = useState<KeyItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const load = useCallback(
    async (reset: boolean, p: string) => {
      setLoading(true);
      setError(null);
      try {
        const startCursor = reset ? "0" : cursor;
        const url = `/api/connections/${connectionId}/keys?match=${encodeURIComponent(p)}&cursor=${startCursor}&count=300`;
        const r = await fetch(url);
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "failed");
        setCursor(j.cursor);
        setKeys((prev) => (reset ? j.keys : [...prev, ...j.keys]));
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [connectionId, cursor],
  );

  // Reload when connection changes or refresh token ticks or pattern changes.
  useEffect(() => {
    setKeys([]);
    setCursor("0");
    load(true, pattern);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connectionId, pattern, refreshToken]);

  function applyPattern(e: React.FormEvent) {
    e.preventDefault();
    setPattern(match || "*");
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-ink-700">
        <form onSubmit={applyPattern} className="flex-1 flex gap-1">
          <div className="relative flex-1">
            <Icon.Search
              width={14}
              height={14}
              className="absolute left-2 top-1/2 -translate-y-1/2 text-ink-400"
            />
            <input
              className="input pl-7 text-xs"
              placeholder="pattern, e.g. user:*"
              value={match}
              onChange={(e) => setMatch(e.target.value)}
            />
          </div>
        </form>
        <button
          className="btn-ghost !p-1"
          onClick={() => {
            setKeys([]);
            setCursor("0");
            load(true, pattern);
          }}
          title="Refresh"
        >
          <Icon.Refresh />
        </button>
        <button
          className="btn-ghost !p-1"
          onClick={onNewKey}
          title="New key"
        >
          <Icon.Plus />
        </button>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        {error && <div className="px-3 py-2 text-xs text-red-400">{error}</div>}
        {keys.length === 0 && !loading && !error && (
          <div className="px-3 py-6 text-center text-xs text-ink-400">
            No keys match this pattern.
          </div>
        )}
        <ul>
          {keys.map((k) => (
            <li key={k.key}>
              <button
                onClick={() => onSelect(k.key)}
                className={`w-full text-left px-3 py-1.5 flex items-center gap-2 text-xs font-mono border-l-2 ${
                  selectedKey === k.key
                    ? "border-accent bg-ink-800 text-ink-100"
                    : "border-transparent hover:bg-ink-900/60 text-ink-200"
                }`}
                title={k.key}
              >
                <span className={`tag tag-${k.type === "none" ? "none" : k.type}`}>
                  {k.type}
                </span>
                <span className="truncate flex-1">{k.key}</span>
                {k.pttl > 0 && (
                  <span className="text-[10px] text-ink-400 tabular-nums shrink-0">
                    {fmtTtl(k.pttl)}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>

        {cursor !== "0" && (
          <div className="p-2">
            <button
              className="btn-secondary w-full text-xs"
              onClick={() => load(false, pattern)}
              disabled={loading}
            >
              {loading ? "Scanning…" : "Load more"}
            </button>
          </div>
        )}
        {cursor === "0" && keys.length > 0 && (
          <div className="px-3 py-2 text-[11px] text-ink-400 text-center">
            End of scan · {keys.length} keys
          </div>
        )}
      </div>
    </div>
  );
}
