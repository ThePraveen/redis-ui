import { NextResponse } from "next/server";
import { getClient, errorMessage } from "@/lib/redis";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/connections/:id/key?key=foo[&start&stop&cursor&match&count]
 * Returns the value shaped by type.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const client = getClient(id);
    const { searchParams } = new URL(req.url);
    const key = searchParams.get("key");
    if (!key) return NextResponse.json({ error: "key required" }, { status: 400 });

    const type = await client.type(key);
    const pttl = await client.pttl(key);

    if (type === "none") {
      return NextResponse.json({ key, type, pttl, exists: false });
    }

    let value: unknown;
    let size = 0;

    switch (type) {
      case "string":
        value = await client.get(key);
        size = (value as string | null)?.length ?? 0;
        break;
      case "list": {
        const len = await client.llen(key);
        size = len;
        const start = Number(searchParams.get("start") ?? 0);
        const stop = Number(searchParams.get("stop") ?? 99);
        value = await client.lrange(key, start, stop);
        break;
      }
      case "set": {
        const len = await client.scard(key);
        size = len;
        const cursor = searchParams.get("cursor") || "0";
        const match = searchParams.get("match") || "*";
        const count = Number(searchParams.get("count") || 100);
        const [next, members] = await client.sscan(key, cursor, "MATCH", match, "COUNT", count);
        value = { cursor: next, members };
        break;
      }
      case "hash": {
        const len = await client.hlen(key);
        size = len;
        const cursor = searchParams.get("cursor") || "0";
        const match = searchParams.get("match") || "*";
        const count = Number(searchParams.get("count") || 100);
        const [next, flat] = await client.hscan(key, cursor, "MATCH", match, "COUNT", count);
        const entries: { field: string; value: string }[] = [];
        for (let i = 0; i < flat.length; i += 2) entries.push({ field: flat[i], value: flat[i + 1] });
        value = { cursor: next, entries };
        break;
      }
      case "zset": {
        const len = await client.zcard(key);
        size = len;
        const start = Number(searchParams.get("start") ?? 0);
        const stop = Number(searchParams.get("stop") ?? 99);
        const flat = await client.zrange(key, start, stop, "WITHSCORES");
        const entries: { member: string; score: number }[] = [];
        for (let i = 0; i < flat.length; i += 2) entries.push({ member: flat[i], score: Number(flat[i + 1]) });
        value = entries;
        break;
      }
      case "stream": {
        const len = await client.xlen(key);
        size = len;
        const entries = await client.xrevrange(key, "+", "-", "COUNT", 50);
        value = entries;
        break;
      }
      default:
        value = null;
    }

    return NextResponse.json({ key, type, pttl, exists: true, size, value });
  } catch (err) {
    return NextResponse.json({ error: errorMessage(err) }, { status: 500 });
  }
}

/**
 * PATCH /api/connections/:id/key  — modify a key
 * body:
 *   { op: 'rename', key, newKey }
 *   { op: 'ttl', key, ttlSec }     // <=0 persists
 *   { op: 'setString', key, value }
 *   { op: 'listSet', key, index, value }
 *   { op: 'listPush', key, side: 'l'|'r', values: string[] }
 *   { op: 'listRem', key, count, value }
 *   { op: 'hashSet', key, field, value }
 *   { op: 'hashDel', key, fields: string[] }
 *   { op: 'setAdd', key, members: string[] }
 *   { op: 'setRem', key, members: string[] }
 *   { op: 'zAdd', key, entries: {member, score}[] }
 *   { op: 'zRem', key, members: string[] }
 */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const client = getClient(id);
    const body = await req.json();
    const { op, key } = body as { op: string; key: string };
    if (!key) return NextResponse.json({ error: "key required" }, { status: 400 });

    switch (op) {
      case "rename":
        await client.rename(key, String(body.newKey));
        break;
      case "ttl": {
        const s = Number(body.ttlSec);
        if (s <= 0) await client.persist(key);
        else await client.expire(key, s);
        break;
      }
      case "setString":
        await client.set(key, String(body.value ?? ""));
        break;
      case "listSet":
        await client.lset(key, Number(body.index), String(body.value ?? ""));
        break;
      case "listPush": {
        const side = body.side === "l" ? "l" : "r";
        const values = (body.values as string[]).map(String);
        if (side === "l") await client.lpush(key, ...values);
        else await client.rpush(key, ...values);
        break;
      }
      case "listRem":
        await client.lrem(key, Number(body.count ?? 0), String(body.value ?? ""));
        break;
      case "hashSet":
        await client.hset(key, String(body.field), String(body.value ?? ""));
        break;
      case "hashDel":
        await client.hdel(key, ...(body.fields as string[]).map(String));
        break;
      case "setAdd":
        await client.sadd(key, ...(body.members as string[]).map(String));
        break;
      case "setRem":
        await client.srem(key, ...(body.members as string[]).map(String));
        break;
      case "zAdd": {
        const arr = body.entries as { member: string; score: number }[];
        const flat: (string | number)[] = [];
        for (const { score, member } of arr) flat.push(score, member);
        if (flat.length) {
          await client.zadd(key, ...(flat as [number, string, ...(string | number)[]]));
        }
        break;
      }
      case "zRem":
        await client.zrem(key, ...(body.members as string[]).map(String));
        break;
      default:
        return NextResponse.json({ error: `unknown op: ${op}` }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: errorMessage(err) }, { status: 500 });
  }
}

/**
 * DELETE /api/connections/:id/key?key=foo
 */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const client = getClient(id);
    const { searchParams } = new URL(req.url);
    const key = searchParams.get("key");
    if (!key) return NextResponse.json({ error: "key required" }, { status: 400 });
    const removed = await client.del(key);
    return NextResponse.json({ removed });
  } catch (err) {
    return NextResponse.json({ error: errorMessage(err) }, { status: 500 });
  }
}
