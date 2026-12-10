import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { CATEGORIES } from "@/lib/groups";
import { extractInviteCode, fetchInvite } from "@/lib/whatsapp";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://omussxfyrztjahbdrrpi.supabase.co";
const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_ZhD-X_r_d2A7SHsEobtnsA_k7utA7i5";

const MESSAGES: Record<string, string> = {
  invalid_link: "That doesn't look like a WhatsApp group invite link (chat.whatsapp.com/…).",
  invalid_category: "Pick a category.",
  expired: "This invite link is expired or was reset by the group admin.",
  rate_limited: "Too many submissions from you in the last hour. Try again later.",
  server: "Something went wrong. Please try again.",
};

function fail(error: string, status = 400) {
  return NextResponse.json({ ok: false, error, message: MESSAGES[error] ?? MESSAGES.server }, { status });
}

export async function POST(req: Request) {
  let body: { link?: string; category?: string; website?: string; elapsed?: number };
  try {
    body = await req.json();
  } catch {
    return fail("invalid_link");
  }
  // honeypot field + "filled the form inhumanly fast" check (elapsed is measured in the browser)
  if (body.website || (typeof body.elapsed === "number" && body.elapsed < 1500)) {
    return NextResponse.json({ ok: true, status: "added" });
  }
  const code = extractInviteCode(String(body.link ?? ""));
  if (!code) return fail("invalid_link");
  const category = String(body.category ?? "");
  if (!CATEGORIES[category]) return fail("invalid_category");

  const info = await fetchInvite(code);
  if (info.status === "invalid") return fail("expired");

  const secret = process.env.GROUPFINDER_SUBMIT_SECRET;
  if (!secret) return fail("server", 500);
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";

  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/groupfinder_submit_group`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      p_secret: secret,
      p_code: code,
      p_category: category,
      p_ip: ip,
      p_name: info.status === "ok" ? info.name : null,
    }),
  });
  if (!res.ok) return fail("server", 502);
  const out = (await res.json()) as { ok: boolean; error?: string; status?: string; name?: string | null; hidden?: boolean };
  if (!out.ok) return fail(out.error ?? "server", out.error === "rate_limited" ? 429 : 400);
  if (out.status === "added") revalidatePath("/");
  return NextResponse.json({ ok: true, status: out.status, name: out.name ?? null, hidden: !!out.hidden });
}
