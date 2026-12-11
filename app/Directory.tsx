"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { CATEGORIES, PLATFORMS, type Group } from "@/lib/groups";
import AddGroup from "./AddGroup";
import BrandIcon, { brand } from "./BrandIcon";
import Pathfynder from "./Pathfynder";
import { Fragment } from "react";

type Sort = "popular" | "new" | "recent" | "az";
type Status = "all" | "joined" | "not";
type Added = "any" | "today" | "7" | "30";
const PAGE = 48;
const JOINED_KEY = "groupfinder:joined";
const DAY = 86400000;

function norm(s: string) {
  return s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function countBy<T extends string>(items: T[][]) {
  const m = new Map<T, number>();
  for (const arr of items) for (const v of arr) m.set(v, (m.get(v) ?? 0) + 1);
  return m;
}

function compact(n: number) {
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000) return `${+(n / 1000).toFixed(n >= 10_000 ? 0 : 1)}k`;
  return String(n);
}

// WhatsApp groups: how often the link got shared. Facebook groups: member count (log-scaled so both mix sensibly).
function popularity(g: Group) {
  return g.times_seen + (g.member_count ? Math.log10(g.member_count) * 5 : 0);
}

function ago(iso: string | null, now: number) {
  if (!iso) return "";
  const d = (now - new Date(iso).getTime()) / DAY;
  if (d < 1) return "today";
  if (d < 2) return "yesterday";
  if (d < 30) return `${Math.floor(d)}d ago`;
  if (d < 365) return `${Math.floor(d / 30)}mo ago`;
  return `${Math.floor(d / 365)}y ago`;
}

function Avatar({ g }: { g: Group }) {
  const c = CATEGORIES[g.category ?? "other"] ?? CATEGORIES.other;
  const [failed, setFailed] = useState(false);
  return (
    <div className="avatar" style={{ background: c.color }} aria-hidden>
      <span>{c.icon}</span>
      {g.code && g.platform === "whatsapp" && !failed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/avatar/${g.code}`} alt="" loading="lazy" onError={() => setFailed(true)} />
      )}
      <span className="pbadge">
        <BrandIcon platform={g.platform} size={14} />
      </span>
    </div>
  );
}

export default function Directory({ groups, generatedAt }: { groups: Group[]; generatedAt: number }) {
  const [q, setQ] = useState("");
  const [platform, setPlatform] = useState("all");
  const [cat, setCat] = useState("all");
  const [country, setCountry] = useState("all");
  const [city, setCity] = useState("all");
  const [sort, setSort] = useState<Sort>("new");
  const [status, setStatus] = useState<Status>("all");
  const [added, setAdded] = useState<Added>("any");
  const [limit, setLimit] = useState(PAGE);
  const [joined, setJoined] = useState<Set<number>>(new Set());
  // joined set as of page load: used for ordering so cards don't jump when tapped
  const [joinedAtLoad, setJoinedAtLoad] = useState<Set<number>>(new Set());
  const [now, setNow] = useState(generatedAt);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    setNow(Date.now());
    try {
      const raw = localStorage.getItem(JOINED_KEY);
      if (raw) {
        const ids = JSON.parse(raw) as number[];
        setJoined(new Set(ids));
        setJoinedAtLoad(new Set(ids));
      }
    } catch {}
    const p = new URLSearchParams(window.location.search);
    setQ(p.get("q") ?? "");
    setPlatform(p.get("platform") ?? "all");
    setCat(p.get("category") ?? "all");
    setCountry(p.get("country") ?? "all");
    setCity(p.get("city") ?? "all");
    setSort((p.get("sort") as Sort) ?? "new");
    const st = p.get("status");
    if (st === "joined" || st === "not") setStatus(st);
    const ad = p.get("added");
    if (ad === "today" || ad === "7" || ad === "30") setAdded(ad);
    if (p.get("add") === "1") setAdding(true);
  }, []);

  useEffect(() => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (platform !== "all") p.set("platform", platform);
    if (cat !== "all") p.set("category", cat);
    if (country !== "all") p.set("country", country);
    if (city !== "all") p.set("city", city);
    if (sort !== "new") p.set("sort", sort);
    if (status !== "all") p.set("status", status);
    if (added !== "any") p.set("added", added);
    const s = p.toString();
    window.history.replaceState(null, "", s ? `?${s}` : window.location.pathname);
    setLimit(PAGE);
  }, [q, platform, cat, country, city, sort, status, added]);

  const saveJoined = (next: Set<number>) => {
    setJoined(next);
    try {
      localStorage.setItem(JOINED_KEY, JSON.stringify([...next]));
    } catch {}
  };
  const markJoined = (id: number) => !joined.has(id) && saveJoined(new Set(joined).add(id));
  const toggleJoined = (id: number) => {
    const next = new Set(joined);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    saveJoined(next);
  };

  // "added" windows: today = since local midnight
  const since = useMemo(() => {
    const midnight = new Date(now);
    midnight.setHours(0, 0, 0, 0);
    return { today: midnight.getTime(), "7": now - 7 * DAY, "30": now - 30 * DAY } as Record<Exclude<Added, "any">, number>;
  }, [now]);
  const firstSeen = (g: Group) => (g.first_seen_at ? new Date(g.first_seen_at).getTime() : 0);
  const stats = useMemo(
    () => ({
      today: groups.filter((g) => firstSeen(g) >= since.today).length,
      week: groups.filter((g) => firstSeen(g) >= since["7"]).length,
      month: groups.filter((g) => firstSeen(g) >= since["30"]).length,
    }),
    [groups, since]
  );

  const terms = norm(q).split(/\s+/).filter(Boolean);
  const matches = (g: Group, skip?: "cat" | "country" | "city") => {
    if (status === "joined" && !joined.has(g.id)) return false;
    if (status === "not" && joined.has(g.id)) return false;
    if (added !== "any" && firstSeen(g) < since[added]) return false;
    if (platform !== "all" && g.platform !== platform) return false;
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
  const deps = [groups, q, platform, cat, country, city, status, joined, added, since];
  /* eslint-disable react-hooks/exhaustive-deps */
  const catCounts = useMemo(() => countBy(groups.filter((g) => matches(g, "cat")).map((g) => g.categories)), deps);
  const countryCounts = useMemo(() => countBy(groups.filter((g) => matches(g, "country")).map((g) => g.countries)), deps);
  const cityCounts = useMemo(() => countBy(groups.filter((g) => matches(g, "city")).map((g) => g.cities)), deps);
  const platformCounts = useMemo(() => countBy(groups.map((g) => [g.platform])), [groups]);
  const filtered = useMemo(() => {
    const list = groups.filter((g) => matches(g));
    if (sort === "new") list.sort((a, b) => firstSeen(b) - firstSeen(a) || popularity(b) - popularity(a));
    else if (sort === "recent") list.sort((a, b) => (b.last_seen_at ?? "").localeCompare(a.last_seen_at ?? ""));
    else if (sort === "az") list.sort((a, b) => norm(a.name ?? "~").localeCompare(norm(b.name ?? "~")));
    else list.sort((a, b) => popularity(b) - popularity(a));
    // groups joined before this page load go to the bottom; sort order is kept within each part (stable sort)
    list.sort((a, b) => Number(joinedAtLoad.has(a.id)) - Number(joinedAtLoad.has(b.id)));
    return list;
  }, [...deps, sort, joinedAtLoad]);
  /* eslint-enable react-hooks/exhaustive-deps */

  const countries = [...countryCounts.entries()].sort((a, b) => b[1] - a[1]);
  const cities = [...cityCounts.entries()].sort((a, b) => b[1] - a[1]);
  const addedLabel = { today: "added today", "7": "last 7 days", "30": "last 30 days" } as const;
  const active = [
    q && { key: "q", label: `“${q}”`, clear: () => setQ("") },
    platform !== "all" && { key: "p", label: brand(platform).label, clear: () => setPlatform("all") },
    cat !== "all" && { key: "c", label: `${CATEGORIES[cat]?.icon ?? ""} ${CATEGORIES[cat]?.label ?? cat}`, clear: () => setCat("all") },
    country !== "all" && { key: "co", label: country, clear: () => { setCountry("all"); setCity("all"); } },
    city !== "all" && { key: "ci", label: city, clear: () => setCity("all") },
    added !== "any" && { key: "a", label: addedLabel[added], clear: () => setAdded("any") },
    status !== "all" && { key: "s", label: status === "joined" ? "my groups" : "not joined", clear: () => setStatus("all") },
  ].filter(Boolean) as { key: string; label: string; clear: () => void }[];
  const reset = () => {
    setQ("");
    setPlatform("all");
    setCat("all");
    setCountry("all");
    setCity("all");
    setStatus("all");
    setAdded("any");
  };

  return (
    <>
      <nav className="top">
        <div className="wrap top-in">
          <a className="logo" href="/">
            groupfinder<i />
          </a>
          <button className="cta" onClick={() => setAdding(true)}>
            + add group
          </button>
        </div>
      </nav>

      <header className="wrap hero">
        <span className="made">🎓 made by a student, for students</span>
        <h1>
          find your <span className="hl">people</span> ✦
        </h1>
        <p className="sub">WhatsApp, Facebook and Telegram groups for rides, rooms, jobs and student life. Pick a city, tap join.</p>

        <div className="stats">
          <span className="stat">
            <b>{groups.length.toLocaleString()}</b> groups
          </span>
          <button className={added === "today" ? "stat lime on" : "stat lime"} onClick={() => setAdded(added === "today" ? "any" : "today")}>
            🔥 <b>+{stats.today}</b> today
          </button>
          <button className={added === "7" ? "stat on" : "stat"} onClick={() => setAdded(added === "7" ? "any" : "7")}>
            <b>+{stats.week}</b> this week
          </button>
          <button className={added === "30" ? "stat on" : "stat"} onClick={() => setAdded(added === "30" ? "any" : "30")}>
            <b>+{stats.month}</b> last 30 days
          </button>
        </div>

        <div className="search">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
            <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2.2" />
            <path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="windsor rides, toronto rooms, amazon shifts…"
            aria-label="Search groups"
          />
          {q && (
            <button className="clear" onClick={() => setQ("")} aria-label="Clear search">
              ✕
            </button>
          )}
        </div>
      </header>

      <main className="wrap">
        <section className="ptabs" role="tablist" aria-label="App">
          <button role="tab" aria-selected={platform === "all"} className={platform === "all" ? "ptab on" : "ptab"} onClick={() => setPlatform("all")}>
            all<span className="pl"> apps</span> <small>{groups.length.toLocaleString()}</small>
          </button>
          {PLATFORMS.map((p) => (
            <button
              key={p.id}
              role="tab"
              aria-selected={platform === p.id}
              aria-label={`${p.label} groups`}
              className={platform === p.id ? "ptab on" : "ptab"}
              style={platform === p.id ? ({ "--pc": brand(p.id).color } as CSSProperties) : undefined}
              onClick={() => setPlatform(platform === p.id ? "all" : p.id)}
              disabled={!platformCounts.get(p.id)}
            >
              <BrandIcon platform={p.id} size={18} /> <span className="pl">{p.label}</span> <small>{(platformCounts.get(p.id) ?? 0).toLocaleString()}</small>
            </button>
          ))}
        </section>

        <section className="chips" aria-label="Category">
          <button className={cat === "all" ? "chip on" : "chip"} onClick={() => setCat("all")}>
            all topics
          </button>
          {Object.entries(CATEGORIES)
            .filter(([id]) => catCounts.get(id) || cat === id)
            // biggest categories first, "Other" always last
            .sort(([a], [b]) => (a === "other" ? 1 : b === "other" ? -1 : (catCounts.get(b) ?? 0) - (catCounts.get(a) ?? 0)))
            .map(([id, c]) => (
              <button
                key={id}
                className={cat === id ? "chip on" : "chip"}
                style={cat === id ? { background: c.color } : undefined}
                onClick={() => setCat(cat === id ? "all" : id)}
              >
                {c.icon} {c.label} <small>{catCounts.get(id) ?? 0}</small>
              </button>
            ))}
        </section>

        <section className="filters" aria-label="More filters">
          <label className={country !== "all" ? "pick on" : "pick"}>
            <span>🌍</span>
            <select
              value={country}
              onChange={(e) => {
                setCountry(e.target.value);
                setCity("all");
              }}
              aria-label="Country"
            >
              <option value="all">any country</option>
              {countries.map(([c, n]) => (
                <option key={c} value={c}>
                  {c} ({n})
                </option>
              ))}
            </select>
          </label>
          <label className={city !== "all" ? "pick on" : "pick"}>
            <span>📍</span>
            <select value={city} onChange={(e) => setCity(e.target.value)} aria-label="City">
              <option value="all">any city</option>
              {cities.map(([c, n]) => (
                <option key={c} value={c}>
                  {c} ({n})
                </option>
              ))}
            </select>
          </label>
          <label className={added !== "any" ? "pick on" : "pick"}>
            <span>🕒</span>
            <select value={added} onChange={(e) => setAdded(e.target.value as Added)} aria-label="Added">
              <option value="any">added any time</option>
              <option value="today">added today ({stats.today})</option>
              <option value="7">last 7 days ({stats.week})</option>
              <option value="30">last 30 days ({stats.month})</option>
            </select>
          </label>
          <label className={status !== "all" ? "pick on" : "pick"}>
            <span>✓</span>
            <select value={status} onChange={(e) => setStatus(e.target.value as Status)} aria-label="My groups">
              <option value="all">joined or not</option>
              <option value="not">not joined yet</option>
              <option value="joined">my groups ({joined.size})</option>
            </select>
          </label>
          <label className="pick sort">
            <span>↕</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort">
              <option value="new">newest first</option>
              <option value="popular">most popular</option>
              <option value="recent">recently active</option>
              <option value="az">a–z</option>
            </select>
          </label>
        </section>

        <div className="result-line">
          <span>
            <b>{filtered.length.toLocaleString()}</b> groups
          </span>
          {active.map((f) => (
            <button key={f.key} className="active-f" onClick={f.clear} aria-label={`Remove filter ${f.label}`}>
              {f.label} <i>✕</i>
            </button>
          ))}
          {active.length > 1 && (
            <button className="link" onClick={reset}>
              clear all
            </button>
          )}
        </div>

        {cat === "investing" && (
          <p className="warn">heads up: investment groups are a classic scam spot. never send money or OTPs to strangers.</p>
        )}

        <section className="grid">
          {filtered.slice(0, limit).map((g, i) => {
            const isJoined = joined.has(g.id);
            const isNew = firstSeen(g) >= since["7"];
            const loc = g.cities.length
              ? g.cities.slice(0, 2).join(" · ") + (g.cities.length > 2 ? ` +${g.cities.length - 2}` : "")
              : g.region ?? g.countries.slice(0, 2).join(" · ");
            return (
              <Fragment key={g.id}>
              {i === 6 && <Pathfynder />}
              <article className={isJoined ? "card joined" : "card"}>
                <div className="card-top">
                  <Avatar g={g} />
                  <div className="card-title">
                    <h3 title={g.name ?? undefined}>{g.name?.trim() || "unnamed group"}</h3>
                    <p className="meta">
                      {loc && <span>{loc}</span>}
                      {g.member_count ? <span>{compact(g.member_count)}+ members</span> : null}
                      {g.times_seen > 1 && <span>shared {g.times_seen}×</span>}
                      {g.last_seen_at && <span>{ago(g.last_seen_at, now)}</span>}
                    </p>
                  </div>
                  {isNew && <span className="new">new</span>}
                </div>
                {g.description && <p className="desc">{g.description}</p>}
                <div className="card-bottom">
                  <div className="tags">
                    {g.categories.slice(0, 3).map((c) => (
                      <button key={c} className="tag" onClick={() => setCat(c)}>
                        {CATEGORIES[c]?.icon} {CATEGORIES[c]?.label ?? c}
                      </button>
                    ))}
                  </div>
                  <div className="actions">
                    <button
                      className={isJoined ? "check on" : "check"}
                      onClick={() => toggleJoined(g.id)}
                      title={isJoined ? "joined (tap to undo)" : "already in it? mark as joined"}
                      aria-label={isJoined ? "Marked as joined. Tap to undo" : "Mark as joined"}
                      aria-pressed={isJoined}
                    >
                      ✓
                    </button>
                    <a
                      className={isJoined ? "join is-joined" : `join on-${g.platform}`}
                      href={g.join_url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      onClick={() => markJoined(g.id)}
                    >
                      {isJoined ? (
                        "joined"
                      ) : (
                        <>
                          <BrandIcon platform={g.platform} size={14} mono /> join
                        </>
                      )}
                    </a>
                  </div>
                </div>
              </article>
              </Fragment>
            );
          })}
        </section>
        {filtered.length > 0 && filtered.length <= 6 && <Pathfynder />}
        {filtered.length === 0 && <Pathfynder />}

        {filtered.length === 0 && (
          <div className="empty">
            <p>
              {status === "joined" && joined.size === 0
                ? "nothing here yet. tap join or ✓ on a group and it lands here."
                : "no groups match that. try another city or clear filters."}
            </p>
            <button className="cta" onClick={() => setAdding(true)}>
              + add a group
            </button>
          </div>
        )}

        {filtered.length > limit && (
          <div className="more">
            <button onClick={() => setLimit(limit + PAGE)}>show more · {filtered.length - limit} left</button>
          </div>
        )}

        <footer>
          <p>
            Links come from public invites shared in community chats. Not affiliated with WhatsApp, Facebook or Telegram.
            Your joined list lives in this browser only. Never send money to strangers.
          </p>
          <p className="foot-made">
            made by a student, for students 🎓 · also check out{" "}
            <a href="https://www.pathfynder.ca" target="_blank" rel="noopener">
              pathfynder.ca
            </a>{" "}
            for rides
          </p>
        </footer>
      </main>

      <button className="fab" onClick={() => setAdding(true)} aria-label="Add a group">
        +
      </button>
      <AddGroup open={adding} onClose={() => setAdding(false)} />
    </>
  );
}
