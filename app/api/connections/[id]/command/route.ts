import { NextResponse } from "next/server";
import { getClient, errorMessage } from "@/lib/redis";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Parse a command line honoring simple "double-quoted" and 'single-quoted' args. */
function parseArgs(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === "\\" && i + 1 < line.length) {
        cur += line[++i];
      } else if (ch === quote) {
        quote = null;
      } else {
        cur += ch;
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (cur.length) {
        out.push(cur);
        cur = "";
      }
    } else {
      cur += ch;
    }
  }
  if (cur.length) out.push(cur);
  return out;
}

function renderReply(v: unknown, depth = 0): string {
  if (v === null) return "(nil)";
  if (Array.isArray(v)) {
    if (v.length === 0) return "(empty array)";
    return v
      .map((item, i) => `${" ".repeat(depth * 2)}${i + 1}) ${renderReply(item, depth + 1)}`)
      .join("\n");
  }
  if (typeof v === "number" || typeof v === "bigint") return `(integer) ${v}`;
  if (Buffer.isBuffer(v)) return JSON.stringify(v.toString("utf8"));
  if (typeof v === "object") return JSON.stringify(v, null, 2);
  return typeof v === "string" ? `"${v}"` : String(v);
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const client = getClient(id);
    const body = await req.json();
    const line = String(body.command || "").trim();
    if (!line) return NextResponse.json({ error: "empty command" }, { status: 400 });
    const argv = parseArgs(line);
    if (argv.length === 0) return NextResponse.json({ error: "empty command" }, { status: 400 });
    const [cmd, ...args] = argv;
    const result = await client.call(cmd, ...args);
    return NextResponse.json({ result, text: renderReply(result) });
  } catch (err) {
    return NextResponse.json({ error: errorMessage(err), text: `(error) ${errorMessage(err)}` }, { status: 200 });
  }
}
