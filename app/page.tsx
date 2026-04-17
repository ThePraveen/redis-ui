"use client";

import { useCallback, useEffect, useState } from "react";
import { ConnectionPanel, type Connection } from "@/components/connection-panel";
import { KeyBrowser } from "@/components/key-browser";
import { ValueViewer } from "@/components/value-viewer";
import { Cli } from "@/components/cli";
import { ServerInfo } from "@/components/server-info";
import { NewKeyModal } from "@/components/new-key-modal";
import { Icon } from "@/components/icons";

type Tab = "browser" | "cli" | "info";

export default function Home() {
  const [connections, setConnections] = useState<Connection[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [showNewKey, setShowNewKey] = useState(false);
  const [tab, setTab] = useState<Tab>("browser");

  const refreshKeys = useCallback(() => setRefreshTick((n) => n + 1), []);

  async function loadConnections() {
    const r = await fetch("/api/connections");
    const j = await r.json();
    setConnections(j.connections || []);
    if (!activeId && j.connections?.[0]) setActiveId(j.connections[0].id);
  }

  useEffect(() => {
    loadConnections();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addConnection(cfg: {
    name: string;
    host: string;
    port: number;
    db: number;
    username?: string;
    password?: string;
    tls?: boolean;
  }) {
    const r = await fetch("/api/connections", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(cfg),
    });
    const j = await r.json();
    if (!r.ok) return { ok: false, error: j.error };
    await loadConnections();
    setActiveId(j.connection.id);
    setSelectedKey(null);
    return { ok: true };
  }

  async function disconnect(id: string) {
    await fetch(`/api/connections/${id}`, { method: "DELETE" });
    await loadConnections();
    if (activeId === id) {
      setActiveId(null);
      setSelectedKey(null);
    }
  }

  const activeConn = connections.find((c) => c.id === activeId);

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      {/* Top bar */}
      <header className="h-12 border-b border-ink-700 bg-ink-900 flex items-center px-4 gap-4 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-accent flex items-center justify-center">
            <Icon.Database width={14} height={14} className="text-white" />
          </div>
          <span className="font-semibold text-sm">Redis UI</span>
        </div>
        {activeConn && (
          <>
            <div className="h-5 w-px bg-ink-700" />
            <div className="text-xs text-ink-300 flex items-center gap-2">
              <span className="text-ink-400">connected:</span>
              <span className="font-mono">
                {activeConn.host}:{activeConn.port}
              </span>
              <span className="text-ink-400">·</span>
              <span>db {activeConn.db}</span>
            </div>
          </>
        )}
        <div className="flex-1" />
        {activeConn && (
          <nav className="flex items-center gap-1">
            <TabBtn active={tab === "browser"} onClick={() => setTab("browser")}>
              <Icon.Database width={14} height={14} /> Browser
            </TabBtn>
            <TabBtn active={tab === "cli"} onClick={() => setTab("cli")}>
              <Icon.Terminal width={14} height={14} /> CLI
            </TabBtn>
            <TabBtn active={tab === "info"} onClick={() => setTab("info")}>
              <Icon.Info width={14} height={14} /> Server
            </TabBtn>
          </nav>
        )}
      </header>

      {/* Body */}
      <div className="flex-1 flex min-h-0">
        {/* Connections sidebar */}
        <aside className="w-64 border-r border-ink-700 bg-ink-900 shrink-0">
          <ConnectionPanel
            connections={connections}
            activeId={activeId}
            onSelect={(id) => {
              setActiveId(id);
              setSelectedKey(null);
            }}
            onDisconnect={disconnect}
            onAdd={addConnection}
          />
        </aside>

        {!activeConn ? (
          <main className="flex-1 flex items-center justify-center text-ink-400 text-sm">
            Add a connection to get started.
          </main>
        ) : tab === "browser" ? (
          <main className="flex-1 flex min-w-0">
            <aside className="w-80 border-r border-ink-700 bg-ink-900 shrink-0">
              <KeyBrowser
                connectionId={activeConn.id}
                selectedKey={selectedKey}
                onSelect={setSelectedKey}
                refreshToken={refreshTick}
                onNewKey={() => setShowNewKey(true)}
              />
            </aside>
            <section className="flex-1 min-w-0">
              {selectedKey ? (
                <ValueViewer
                  key={`${activeConn.id}:${selectedKey}`}
                  connectionId={activeConn.id}
                  keyName={selectedKey}
                  onDeleted={() => {
                    setSelectedKey(null);
                    refreshKeys();
                  }}
                  onRenamed={(nk) => {
                    setSelectedKey(nk);
                    refreshKeys();
                  }}
                  onChanged={refreshKeys}
                />
              ) : (
                <div className="h-full flex items-center justify-center text-ink-400 text-sm">
                  Select a key to view its value, or create a new one.
                </div>
              )}
            </section>
          </main>
        ) : tab === "cli" ? (
          <main className="flex-1 min-w-0">
            <Cli connectionId={activeConn.id} />
          </main>
        ) : (
          <main className="flex-1 min-w-0">
            <ServerInfo connectionId={activeConn.id} />
          </main>
        )}
      </div>

      {showNewKey && activeConn && (
        <NewKeyModal
          connectionId={activeConn.id}
          onClose={() => setShowNewKey(false)}
          onCreated={(k) => {
            setShowNewKey(false);
            setSelectedKey(k);
            refreshKeys();
          }}
        />
      )}
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
        active ? "bg-ink-700 text-ink-100" : "text-ink-300 hover:bg-ink-800"
      }`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
