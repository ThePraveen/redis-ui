import { NextResponse } from "next/server";
import { getClient, errorMessage } from "@/lib/redis";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/connections/:id/keys?match=*&cursor=0&count=200
 * Paginated SCAN so huge keyspaces don't blow up.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const client = getClient(id);
    const { searchParams } = new URL(req.url);
    const match = searchParams.get("match") || "*";
    const cursor = searchParams.get("cursor") || "0";
    const count = Math.max(10, Math.min(10000, Number(searchParams.get("count") || 200)));

    const [next, keys] = await client.scan(cursor, "MATCH", match, "COUNT", count);

    // Enrich with type + TTL in a pipeline
    const pipe = client.pipeline();
    for (const k of keys) {
      pipe.type(k);
      pipe.pttl(k);
    }
    const res = await pipe.exec();
    const items = keys.map((key, i) => {
      const type = (res?.[i * 2]?.[1] as string) ?? "none";
      const pttl = (res?.[i * 2 + 1]?.[1] as number) ?? -1;
      return { key, type, pttl };
    });

    return NextResponse.json({ cursor: next, keys: items });
  } catch (err) {
    return NextResponse.json({ error: errorMessage(err) }, { status: 500 });
  }
}

/**
 * POST /api/connections/:id/keys  -> create or set a new key
 * body: { type: 'string'|'hash'|'list'|'set'|'zset', key, value, ttlSec? }
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const client = getClient(id);
    const body = await req.json();
    const { type, key, value, ttlSec } = body as {
      type: string;
      key: string;
      value: unknown;
      ttlSec?: number;
    };

    if (!key) return NextResponse.json({ error: "key required" }, { status: 400 });

    switch (type) {
      case "string":
        await client.set(key, String(value ?? ""));
        break;
      case "list": {
        const arr = Array.isArray(value) ? value.map(String) : [String(value ?? "")];
        if (arr.length) await client.rpush(key, ...arr);
        break;
      }
      case "set": {
        const arr = Array.isArray(value) ? value.map(String) : [String(value ?? "")];
        if (arr.length) await client.sadd(key, ...arr);
        break;
      }
      case "hash": {
        const obj = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
        const flat: string[] = [];
        for (const [k, v] of Object.entries(obj)) flat.push(k, String(v));
        if (flat.length) await client.hset(key, ...flat);
        break;
      }
      case "zset": {
        const arr = (Array.isArray(value) ? value : []) as { score: number; member: string }[];
        if (arr.length) {
          const flat: (string | number)[] = [];
          for (const { score, member } of arr) flat.push(score, member);
          await client.zadd(key, ...(flat as [number, string, ...(string | number)[]]));
        }
        break;
      }
      default:
        return NextResponse.json({ error: `unsupported type: ${type}` }, { status: 400 });
    }

    if (ttlSec && ttlSec > 0) await client.expire(key, ttlSec);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: errorMessage(err) }, { status: 500 });
  }
}
