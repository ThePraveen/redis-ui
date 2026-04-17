import { NextResponse } from "next/server";
import { getClient, errorMessage } from "@/lib/redis";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function parseInfo(raw: string): Record<string, Record<string, string>> {
  const sections: Record<string, Record<string, string>> = {};
  let current = "default";
  sections[current] = {};
  for (const line of raw.split(/\r?\n/)) {
    if (!line) continue;
    if (line.startsWith("#")) {
      current = line.replace(/^#\s*/, "").trim() || "default";
      sections[current] = sections[current] || {};
      continue;
    }
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    sections[current][line.slice(0, idx)] = line.slice(idx + 1);
  }
  return sections;
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const client = getClient(id);
    const [rawInfo, dbsize] = await Promise.all([
      client.info(),
      client.dbsize(),
    ]);
    const sections = parseInfo(rawInfo);
    return NextResponse.json({ sections, dbsize });
  } catch (err) {
    return NextResponse.json({ error: errorMessage(err) }, { status: 500 });
  }
}
