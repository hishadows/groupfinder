const CODE_RE = /chat\.whatsapp\.com\/(?:invite\/)?([A-Za-z0-9]{18,32})/i;

export function extractInviteCode(link: string): string | null {
  const m = link.trim().match(CODE_RE);
  return m ? m[1] : null;
}

function decode(s: string) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)));
}

function meta(html: string, prop: string) {
  const re = new RegExp(`<meta[^>]+property="${prop}"[^>]+content="([^"]*)"`, "i");
  const m = html.match(re);
  return m ? decode(m[1]).trim() : null;
}

export type InviteInfo =
  | { status: "ok"; name: string | null; image: string | null }
  | { status: "invalid" }
  | { status: "unknown" };

/** Reads the public invite page: group name + current photo URL. Member count isn't published. */
export async function fetchInvite(code: string): Promise<InviteInfo> {
  try {
    const res = await fetch(`https://chat.whatsapp.com/${code}`, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
        "Accept-Language": "en",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return { status: "unknown" };
    const html = await res.text();
    const title = meta(html, "og:title");
    const image = meta(html, "og:image");
    if (!title || /^whatsapp group invite$/i.test(title)) return { status: "invalid" };
    return { status: "ok", name: title, image: image || null };
  } catch {
    return { status: "unknown" };
  }
}
