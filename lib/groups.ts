export type Group = {
  id: number;
  platform: string;
  name: string | null;
  description: string | null;
  join_url: string;
  category: string | null;
  categories: string[];
  city: string | null;
  cities: string[];
  region: string | null;
  country: string | null;
  countries: string[];
  times_seen: number;
  first_seen_at: string | null;
  last_seen_at: string | null;
  code: string | null;
  member_count: number | null;
};

// Public, read-only key. Row access is limited by RLS + column grants on the database side.
const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://omussxfyrztjahbdrrpi.supabase.co";
const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_ZhD-X_r_d2A7SHsEobtnsA_k7utA7i5";

export async function fetchGroups(): Promise<Group[]> {
  // local design previews only
  if (process.env.GF_MOCK_FILE) {
    const fs = await import("node:fs/promises");
    return JSON.parse(await fs.readFile(process.env.GF_MOCK_FILE, "utf8")) as Group[];
  }
  const out: Group[] = [];
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/public_groups?select=*&order=times_seen.desc,last_seen_at.desc`,
      {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          Range: `${from}-${from + pageSize - 1}`,
        },
        next: { revalidate: 600 },
      }
    );
    if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
    const rows = (await res.json()) as Group[];
    out.push(...rows);
    if (rows.length < pageSize) break;
  }
  return out;
}

export const CATEGORIES: Record<string, { label: string; icon: string; color: string }> = {
  rides: { label: "Rides", icon: "🚗", color: "#FFE27A" },
  housing: { label: "Housing", icon: "🏠", color: "#B8F2C9" },
  jobs: { label: "Jobs", icon: "💼", color: "#BFD7FF" },
  students: { label: "Students", icon: "🎓", color: "#E2CCFF" },
  study_help: { label: "Study help", icon: "📚", color: "#FFD3B6" },
  community: { label: "Community", icon: "🫶", color: "#FFC8E6" },
  buy_sell: { label: "Buy & sell", icon: "🛍️", color: "#C9F0F5" },
  travel: { label: "Travel", icon: "✈️", color: "#D5F5B8" },
  visa: { label: "Visa", icon: "🛂", color: "#F3E8C7" },
  investing: { label: "Investing", icon: "📈", color: "#E4E4E4" },
  business: { label: "Business", icon: "🚀", color: "#FFE0B8" },
  tech: { label: "Tech & coding", icon: "💻", color: "#CDE3FF" },
  creators: { label: "Creators", icon: "🎬", color: "#FFD1DC" },
  entertainment: { label: "Movies & fun", icon: "🍿", color: "#F9D8FF" },
  hobbies: { label: "Sports & hobbies", icon: "⚽", color: "#C8F7DC" },
  languages: { label: "Languages", icon: "🗣️", color: "#FFF1B8" },
  news: { label: "News", icon: "📰", color: "#E6E1D6" },
  other: { label: "Other", icon: "💬", color: "#EDEAE3" },
};

export const PLATFORMS: { id: string; label: string; icon: string; soon?: boolean }[] = [
  { id: "whatsapp", label: "WhatsApp", icon: "🟢" },
  { id: "facebook", label: "Facebook", icon: "🔵" },
  { id: "telegram", label: "Telegram", icon: "✈️" },
];
