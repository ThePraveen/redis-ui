import Redis, { type RedisOptions } from "ioredis";
import { randomUUID } from "node:crypto";

export type ConnectionConfig = {
  id: string;
  name: string;
  host: string;
  port: number;
  db: number;
  username?: string;
  password?: string;
  tls?: boolean;
  createdAt: number;
};

type Entry = {
  config: ConnectionConfig;
  client: Redis;
};

/**
 * Module-level singleton keyed registry of active Redis connections.
 * Next.js dev mode reloads modules on file change, so we stash the map
 * on globalThis to survive HMR.
 */
const g = globalThis as unknown as { __redisRegistry?: Map<string, Entry> };
const registry: Map<string, Entry> = g.__redisRegistry ?? new Map();
g.__redisRegistry = registry;

export function listConnections(): ConnectionConfig[] {
  return Array.from(registry.values()).map((e) => e.config);
}

export function getConnection(id: string): Entry | undefined {
  return registry.get(id);
}

export function getClient(id: string): Redis {
  const entry = registry.get(id);
  if (!entry) throw new Error(`No active connection with id=${id}`);
  return entry.client;
}

export async function createConnection(input: {
  name: string;
  host: string;
  port: number;
  db?: number;
  username?: string;
  password?: string;
  tls?: boolean;
}): Promise<ConnectionConfig> {
  const id = randomUUID();
  const opts: RedisOptions = {
    host: input.host,
    port: input.port,
    db: input.db ?? 0,
    username: input.username || undefined,
    password: input.password || undefined,
    lazyConnect: true,
    connectTimeout: 8000,
    maxRetriesPerRequest: 2,
    enableReadyCheck: true,
  };
  if (input.tls) opts.tls = {};
  const client = new Redis(opts);
  // swallow EventEmitter "error" to avoid crashing the process on bad creds
  client.on("error", () => {});
  try {
    await client.connect();
    await client.ping();
  } catch (err) {
    client.disconnect();
    throw err;
  }
  const config: ConnectionConfig = {
    id,
    name: input.name || `${input.host}:${input.port}`,
    host: input.host,
    port: input.port,
    db: input.db ?? 0,
    username: input.username,
    password: input.password ? "***" : undefined,
    tls: !!input.tls,
    createdAt: Date.now(),
  };
  registry.set(id, { config, client });
  return config;
}

export async function closeConnection(id: string): Promise<void> {
  const entry = registry.get(id);
  if (!entry) return;
  try {
    await entry.client.quit();
  } catch {
    entry.client.disconnect();
  }
  registry.delete(id);
}

export function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}
