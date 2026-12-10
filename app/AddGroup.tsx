"use client";

import { useEffect, useRef, useState } from "react";
import { CATEGORIES } from "@/lib/groups";

type Result = { ok: boolean; status?: string; name?: string | null; hidden?: boolean; message?: string };

export default function AddGroup({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [link, setLink] = useState("");
  const [category, setCategory] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [touched, setTouched] = useState(false);
  const openedAt = useRef(0);

  useEffect(() => {
    if (open) {
      openedAt.current = Date.now();
      setResult(null);
      setTouched(false);
    }
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!open) return null;

  const linkOk = /chat\.whatsapp\.com\/(?:invite\/)?[A-Za-z0-9]{18,32}/i.test(link);
  const canSubmit = linkOk && !!category && !busy;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!canSubmit) return;
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ link, category, website, elapsed: Date.now() - openedAt.current }),
      });
      const out = (await res.json()) as Result;
      setResult(out);
      if (out.ok) {
        setLink("");
        setCategory("");
      }
    } catch {
      setResult({ ok: false, message: "Network error. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="add-title" onClick={(e) => e.stopPropagation()}>
        <button className="modal-x" onClick={onClose} aria-label="Close">
          ✕
        </button>
        <h2 id="add-title">add a group ✦</h2>
        <p className="modal-sub">Drop a WhatsApp group invite link and pick what it&apos;s about. It shows up for everyone.</p>

        <form onSubmit={submit}>
          <label className="field">
            <span>
              Invite link <b>*</b>
            </span>
            <input
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://chat.whatsapp.com/…"
              inputMode="url"
              autoFocus
            />
            {touched && !linkOk && <em className="err">Paste a chat.whatsapp.com invite link.</em>}
          </label>

          <div className="field">
            <span>
              Category <b>*</b>
            </span>
            <div className="pick">
              {Object.entries(CATEGORIES).map(([id, c]) => (
                <button
                  type="button"
                  key={id}
                  className={category === id ? "pill on" : "pill"}
                  style={category === id ? { background: c.color, borderColor: "var(--ink)" } : undefined}
                  onClick={() => setCategory(id)}
                >
                  {c.icon} {c.label}
                </button>
              ))}
            </div>
            {touched && !category && <em className="err">Pick a category.</em>}
          </div>

          <input
            className="hp"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            aria-hidden
            placeholder="website"
          />

          <button className="cta wide" disabled={busy}>
            {busy ? "checking link…" : "add group"}
          </button>

          {result && (
            <p className={result.ok ? "note good" : "note bad"}>
              {result.ok
                ? result.status === "exists"
                  ? `Already listed${result.name ? `: ${result.name}` : ""}. Thanks, we bumped it up.`
                  : result.hidden
                    ? "Thanks! It's saved but held back for review."
                    : `Added${result.name ? `: ${result.name}` : ""} 🎉 It'll appear in the list within a minute.`
                : result.message ?? "Something went wrong."}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
