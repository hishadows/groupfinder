import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { fetchInvite } from "@/lib/whatsapp";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://omussxfyrztjahbdrrpi.supabase.co";
const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_ZhD-X_r_d2A7SHsEobtnsA_k7utA7i5";

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`${fn}: ${res.status} ${await res.text()}`);
  return (await res.json()) as T;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Checks a batch of invite links (daily via Vercel Cron, or manually with ?key=).
 * A link is only hidden after two "this invite is invalid" answers at least an hour apart; errors/rate limits change nothing.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const cron = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  if (!cron || (auth !== `Bearer ${cron}` && url.searchParams.get("key") !== cron)) {
    return new NextResponse("forbidden", { status: 403 });
  }
  const secret = process.env.GROUPFINDER_SUBMIT_SECRET!;
  const limit = Math.min(Number(url.searchParams.get("limit") ?? 120), 300);

  const batch = await rpc<{ code: string; dead_count: number }[]>("groupfinder_links_to_check", {
    p_secret: secret,
    p_limit: limit,
  });

  const results: { code: string; status: "ok" | "dead" | "unknown"; name?: string | null }[] = [];
  let rateLimited = 0;
  const queue = [...batch];
  const started = Date.now();
  async function worker() {
    while (queue.length && Date.now() - started < 240_000) {
      const item = queue.shift()!;
      const info = await fetchInvite(item.code);
      if (info.status === "ok") results.push({ code: item.code, status: "ok", name: info.name });
      else if (info.status === "invalid") results.push({ code: item.code, status: "dead" });
      else {
        results.push({ code: item.code, status: "unknown" });
        rateLimited++;
        if (rateLimited >= 5) queue.length = 0; // WhatsApp is pushing back: stop and resume next run
      }
      await sleep(800);
    }
  }
  await Promise.all(Array.from({ length: 2 }, worker));

  const summary = await rpc<Record<string, number>>("groupfinder_report_links", {
    p_secret: secret,
    p_results: results,
  });
  if (summary.dead > 0) revalidatePath("/");
  return NextResponse.json({ checked: results.length, of: batch.length, ...summary });
}
