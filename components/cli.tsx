"use client";

import { useEffect, useRef, useState } from "react";

type Entry = { id: number; cmd: string; text: string; isError: boolean };

export function Cli({ connectionId }: { connectionId: string }) {
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<Entry[]>([]);
  const [idx, setIdx] = useState<number>(-1);
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(1);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [connectionId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history]);

  async function run(cmd: string) {
    if (!cmd.trim()) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/connections/${connectionId}/command`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ command: cmd }),
      });
      const j = await r.json();
      setHistory((h) => [
        ...h,
        {
          id: nextId.current++,
          cmd,
          text: j.text || JSON.stringify(j),
          isError: !!j.error,
        },
      ]);
    } catch (e) {
      setHistory((h) => [
        ...h,
        {
          id: nextId.current++,
          cmd,
          text: `(error) ${(e as Error).message}`,
          isError: true,
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  const cmdHistory = history.map((h) => h.cmd);

  return (
    <div className="flex flex-col h-full bg-ink-950">
      <div className="flex-1 overflow-y-auto p-4 font-mono text-xs">
        <div className="text-ink-400 mb-2">
          Type a Redis command and press Enter. ↑/↓ for history. Examples:{" "}
          <span className="text-ink-300">KEYS *</span>,{" "}
          <span className="text-ink-300">GET foo</span>,{" "}
          <span className="text-ink-300">INFO server</span>
        </div>
        {history.map((h) => (
          <div key={h.id} className="mb-2">
            <div className="text-accent">
              <span className="text-ink-400">&gt; </span>
              {h.cmd}
            </div>
            <pre
              className={`whitespace-pre-wrap break-all ${
                h.isError ? "text-red-400" : "text-ink-100"
              }`}
            >
              {h.text}
            </pre>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <form
        className="flex items-center gap-2 border-t border-ink-700 p-2"
        onSubmit={(e) => {
          e.preventDefault();
          const c = input;
          setInput("");
          setIdx(-1);
          run(c);
        }}
      >
        <span className="text-accent font-mono">&gt;</span>
        <input
          ref={inputRef}
          className="input font-mono"
          placeholder="redis command"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowUp") {
              e.preventDefault();
              if (cmdHistory.length === 0) return;
              const n = idx < 0 ? cmdHistory.length - 1 : Math.max(0, idx - 1);
              setIdx(n);
              setInput(cmdHistory[n] ?? "");
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              if (idx < 0) return;
              const n = idx + 1;
              if (n >= cmdHistory.length) {
                setIdx(-1);
                setInput("");
              } else {
                setIdx(n);
                setInput(cmdHistory[n] ?? "");
              }
            }
          }}
          disabled={busy}
          autoComplete="off"
          spellCheck={false}
        />
      </form>
    </div>
  );
}
