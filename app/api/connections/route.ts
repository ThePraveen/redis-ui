import { NextResponse } from "next/server";
import { createConnection, listConnections, errorMessage } from "@/lib/redis";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ connections: listConnections() });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const config = await createConnection({
      name: String(body.name || ""),
      host: String(body.host || "127.0.0.1"),
      port: Number(body.port ?? 6379),
      db: Number(body.db ?? 0),
      username: body.username ? String(body.username) : undefined,
      password: body.password ? String(body.password) : undefined,
      tls: !!body.tls,
    });
    return NextResponse.json({ connection: config });
  } catch (err) {
    return NextResponse.json({ error: errorMessage(err) }, { status: 400 });
  }
}
