"use client";

import { useEffect, useMemo, useState } from "react";
import { CATEGORIES, PLATFORMS, type Group } from "@/lib/groups";

type Sort = "popular" | "recent" | "az";
const PAGE = 48;
const JOINED_KEY = "groupfinder:joined";

function norm(s: string) {
  return s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function countBy<T extends string>(items: T[][]) {
  const m = new Map<T, number>();
  for (const arr of items) for (const v of arr) m.set(v, (m.get(v) ?? 0) + 1);
  return m;
}

function timeAgo(iso: string | null) {
  if (!iso) return "";
  const d = (Date.now() - new Date(iso).getTime()) / 86400000;
  if (d < 1) return "today";
  if (d < 2) return "yesterday";
  if (d < 30) return `${Math.floor(d)} days ago`;
  if (d < 365) return `${Math.floor(d / 30)} mo ago`;
  return `${Math.floor(d / 365)} yr ago`;
}

export default function Directory({ groups }: { groups: Group[] }) {
  const [q, setQ] = useState("");
  const [platform, setPlatform] = useState("all");
  const [cat, setCat] = useState("all");
  const [country, setCountry] = useState("all");
  const [city, setCity] = useState("all");
  const [sort, setSort] = useState<Sort>("popular");
  const [limit, setLimit] = useState(PAGE);
  const [status, setStatus] = useState<"all" | "joined" | "not">("all");
  const [joined, setJoined] = useState<Set<number>>(new Set());

  // joined groups are remembered in this browser (localStorage)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(JOINED_KEY);
      if (raw) setJoined(new Set(JSON.parse(raw) as number[]));
    } catch {}
  }, []);
  const saveJoined = (next: Set<number>) => {
    setJoined(next);
    try {
      localStorage.setItem(JOINED_KEY, JSON.stringify([...next]));
    } catch {}
  };
  const markJoined = (id: number) => {
    if (!joined.has(id)) saveJoined(new Set(joined).add(id));
  };
  const toggleJoined = (id: number) => {
    const next = new Set(joined);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    saveJoined(next);
  };

  // read filters from URL once (shareable links)
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    setQ(p.get("q") ?? "");
    setPlatform(p.get("platform") ?? "all");
    setCat(p.get("category") ?? "all");
    setCountry(p.get("country") ?? "all");
    setCity(p.get("city") ?? "all");
    setSort((p.get("sort") as Sort) ?? "popular");
    const st = p.get("status");
    if (st === "joined" || st === "not") setStatus(st);
  }, []);

  useEffect(() => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (platform !== "all") p.set("platform", platform);
    if (cat !== "all") p.set("category", cat);
    if (country !== "all") p.set("country", country);
    if (city !== "all") p.set("city", city);
    if (sort !== "popular") p.set("sort", sort);
    if (status !== "all") p.set("status", status);
    const s = p.toString();
    window.history.replaceState(null, "", s ? `?${s}` : window.location.pathname);
    setLimit(PAGE);
  }, [q, platform, cat, country, city, sort, status]);

  const terms = norm(q).split(/\s+/).filter(Boolean);

  // each filter's options are counted against the other active filters
  const matches = (g: Group, skip?: "cat" | "country" | "city" | "platform") => {
    if (status === "joined" && !joined.has(g.id)) return false;
    if (status === "not" && joined.has(g.id)) return false;
    if (skip !== "platform" && platform !== "all" && g.platform !== platform) return false;
    if (skip !== "cat" && cat !== "all" && !g.categories.includes(cat)) return false;
    if (skip !== "country" && country !== "all" && !g.countries.includes(country)) return false;
    if (skip !== "city" && city !== "all" && !g.cities.includes(city)) return false;
    if (terms.length) {
      const hay = norm(
        [g.name, g.description, ...g.cities, g.region, ...g.countries, ...g.categories.map((c) => CATEGORIES[c]?.label)]
          .filter(Boolean)
          .join(" ")
      );
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    return true;
  };

  const catCounts = useMemo(() => countBy(groups.filter((g) => matches(g, "cat")).map((g) => g.categories)), [groups, q, platform, country, city, status, joined]); // eslint-disable-line
  const countryCounts = useMemo(() => countBy(groups.filter((g) => matches(g, "country")).map((g) => g.countries)), [groups, q, platform, cat, city, status, joined]); // eslint-disable-line
  const cityCounts = useMemo(() => countBy(groups.filter((g) => matches(g, "city")).map((g) => g.cities)), [groups, q, platform, cat, country, status, joined]); // eslint-disable-line
  const platformCounts = useMemo(() => countBy(groups.map((g) => [g.platform])), [groups]);

  const filtered = useMemo(() => {
    const list = groups.filter((g) => matches(g));
    if (sort === "recent") list.sort((a, b) => (b.last_seen_at ?? "").localeCompare(a.last_seen_at ?? ""));
    else if (sort === "az") list.sort((a, b) => norm(a.name ?? "~").localeCompare(norm(b.name ?? "~")));
    else list.sort((a, b) => b.times_seen - a.times_seen);
    return list;
  }, [groups, q, platform, cat, country, city, sort, status, joined]); // eslint-disable-line

  const countries = [...countryCounts.entries()].sort((a, b) => b[1] - a[1]);
  const cities = [...cityCounts.entries()].sort((a, b) => b[1] - a[1]);
  const anyFilter = status !== "all" || q || platform !== "all" || cat !== "all" || country !== "all" || city !== "all";

  return (
    <main>
      <header className="hero">
        <div className="wrap">
          <div className="brand">
            <span className="logo">💬</span> GroupFinder
          </div>
          <h1>Find a group. Tap join.</h1>
          <p className="sub">
            {groups.length.toLocaleString()} community groups for rides, rooms, jobs, students and more, sorted by city and topic.
          </p>
          <div className="search">
            <span aria-hidden>🔎</span>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Try “Windsor rides”, “Birmingham accommodation”, “Amazon shifts”…"
              aria-label="Search groups"
            />
            {q && (
              <button className="clear" onClick={() => setQ("")} aria-label="Clear search">
                ✕
              </button>
            )}
          </div>
          <nav className="platforms" aria-label="Platform">
            <button className={platform === "all" ? "on" : ""} onClick={() => setPlatform("all")}>
              All platforms
            </button>
            {PLATFORMS.map((p) => (
              <button
                key={p.id}
                className={platform === p.id ? "on" : ""}
                disabled={p.soon && !platformCounts.get(p.id)}
                onClick={() => setPlatform(p.id)}
              >
                {p.icon} {p.label}
                {p.soon && !platformCounts.get(p.id) ? <em>soon</em> : <small>{platformCounts.get(p.id) ?? 0}</small>}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <div className="wrap">
        <section className="chips" aria-label="Category">
          <button className={cat === "all" ? "chip on" : "chip"} onClick={() => setCat("all")}>
            ✨ All
          </button>
          {Object.entries(CATEGORIES)
            .filter(([id]) => catCounts.get(id) || cat === id)
            .map(([id, c]) => (
              <button key={id} className={cat === id ? "chip on" : "chip"} onClick={() => setCat(cat === id ? "all" : id)}>
                {c.icon} {c.label} <small>{catCounts.get(id) ?? 0}</small>
              </button>
            ))}
        </section>

        <section className="bar">
          <label>
            <span>Country</span>
            <select
              value={country}
              onChange={(e) => {
                setCountry(e.target.value);
                setCity("all");
              }}
            >
              <option value="all">Anywhere</option>
              {countries.map(([c, n]) => (
                <option key={c} value={c}>
                  {c} ({n})
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>City</span>
            <select value={city} onChange={(e) => setCity(e.target.value)}>
              <option value="all">All cities</option>
              {cities.map(([c, n]) => (
                <option key={c} value={c}>
                  {c} ({n})
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>My groups</span>
            <select value={status} onChange={(e) => setStatus(e.target.value as "all" | "joined" | "not")}>
              <option value="all">All groups</option>
              <option value="not">Not joined yet</option>
              <option value="joined">Joined ({joined.size})</option>
            </select>
          </label>
          <label>
            <span>Sort</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              <option value="popular">Most shared</option>
              <option value="recent">Recently seen</option>
              <option value="az">A–Z</option>
            </select>
          </label>
          <div className="count">
            <b>{filtered.length}</b> groups
            {anyFilter && (
              <button
                className="link"
                onClick={() => {
                  setQ("");
                  setPlatform("all");
                  setCat("all");
                  setCountry("all");
                  setCity("all");
                  setStatus("all");
                }}
              >
                Reset
              </button>
            )}
          </div>
        </section>

        {cities.length > 0 && city === "all" && (
          <section className="popular-cities">
            {cities.slice(0, 12).map(([c, n]) => (
              <button key={c} onClick={() => setCity(c)}>
                📍 {c} <small>{n}</small>
              </button>
            ))}
          </section>
        )}

        {cat === "investing" && (
          <p className="warn">
            ⚠️ Investment and trading groups are a common source of scams. Never send money or share OTPs with strangers.
          </p>
        )}

        <section className="grid">
          {filtered.slice(0, limit).map((g) => {
            const primary = CATEGORIES[g.category ?? "other"] ?? CATEGORIES.other;
            const loc = g.cities.length ? g.cities.join(" · ") : g.region ?? g.countries.join(" · ");
            return (
              <article key={g.id} className={joined.has(g.id) ? "card joined" : "card"}>
                <div className="avatar" aria-hidden>
                  {primary.icon}
                </div>
                <div className="body">
                  <h3 title={g.name ?? undefined}>{g.name?.trim() || "Unnamed group"}</h3>
                  {g.description && <p className="desc">{g.description}</p>}
                  <div className="meta">
                    {loc && <span>📍 {loc}</span>}
                    <span title="How many times this invite was shared in the groups we track">🔁 {g.times_seen}×</span>
                    {g.last_seen_at && <span>🕒 {timeAgo(g.last_seen_at)}</span>}
                  </div>
                  <div className="tags">
                    {g.categories.map((c) => (
                      <button key={c} className="tag" onClick={() => setCat(c)}>
                        {CATEGORIES[c]?.label ?? c}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="actions">
                  <a
                    className={`join ${g.platform}`}
                    href={g.join_url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    onClick={() => markJoined(g.id)}
                  >
                    {joined.has(g.id) ? "Open" : "Join"}
                  </a>
                  <button
                    className={joined.has(g.id) ? "mark on" : "mark"}
                    onClick={() => toggleJoined(g.id)}
                    title={joined.has(g.id) ? "Tap to mark as not joined" : "Already in this group? Tap to mark it"}
                  >
                    {joined.has(g.id) ? "✓ Joined" : "Mark joined"}
                  </button>
                </div>
              </article>
            );
          })}
        </section>

        {filtered.length === 0 && (
          <p className="empty">
            {status === "joined" && joined.size === 0
              ? "You haven't marked any groups yet. Tap Join or “Mark joined” on a group and it shows up here."
              : "No groups match. Try a different city or clear the filters."}
          </p>
        )}

        {filtered.length > limit && (
          <div className="more">
            <button onClick={() => setLimit(limit + PAGE)}>Show more ({filtered.length - limit} left)</button>
          </div>
        )}

        <footer>
          Groups are collected from public invite links shared in community chats. GroupFinder isn&apos;t affiliated with
          WhatsApp, Facebook or Telegram. Your joined list is saved in this browser only. Be careful with anyone asking for money. Facebook and Telegram groups are coming
          soon.
        </footer>
      </div>
    </main>
  );
}
