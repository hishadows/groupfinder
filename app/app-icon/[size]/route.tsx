import { appIcon } from "@/lib/appIcon";

// /app-icon/192, /app-icon/512 (any) and /app-icon/512-maskable for the web manifest.
export const dynamic = "force-static";
export function generateStaticParams() {
  return [{ size: "192" }, { size: "512" }, { size: "512-maskable" }];
}

export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  const maskable = size.endsWith("-maskable");
  const px = parseInt(size, 10);
  if (![192, 512].includes(px)) return new Response("not found", { status: 404 });
  const res = await appIcon(px, maskable ? 0.1 : 0);
  res.headers.set("Cache-Control", "public, max-age=31536000, immutable");
  return res;
}
