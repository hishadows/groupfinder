import { fetchInvite } from "@/lib/whatsapp";

// WhatsApp photo URLs expire, so we look the current one up and cache the image at the edge for a day.
export async function GET(_req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  if (!/^[A-Za-z0-9]{18,32}$/.test(code)) return new Response(null, { status: 400 });
  const info = await fetchInvite(code);
  if (info.status !== "ok" || !info.image) {
    return new Response(null, {
      status: 404,
      headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" },
    });
  }
  const img = await fetch(info.image, { cache: "no-store", signal: AbortSignal.timeout(6000) }).catch(() => null);
  if (!img || !img.ok) return new Response(null, { status: 404, headers: { "Cache-Control": "public, s-maxage=3600" } });
  return new Response(img.body, {
    headers: {
      "Content-Type": img.headers.get("content-type") ?? "image/jpeg",
      "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
