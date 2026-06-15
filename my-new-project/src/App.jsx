import { useState, useCallback } from "react";
import "./App.css";

// ── Core slug logic ──────────────────────────────────────────────────────────
function generateSlug(text) {
  return text
    .toString()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// ── Copy feedback states ─────────────────────────────────────────────────────
const COPY_IDLE    = "Copy";
const COPY_SUCCESS = "Copied!";
const COPY_FAIL    = "Failed";

// ── Max history entries to keep ──────────────────────────────────────────────
const MAX_HISTORY = 20;

export default function App() {
  const [input, setInput]     = useState("");
  const [copied, setCopied]   = useState(COPY_IDLE);
  const [dark, setDark]       = useState(true);
  const [history, setHistory] = useState([]);   // [{ id, slug, original, ts }]
  const [copiedId, setCopiedId] = useState(null); // which history item is flashing

  const slug = generateSlug(input);

  // ── Save slug to history ───────────────────────────────────────────────────
  const saveToHistory = useCallback((s, original) => {
    if (!s) return;
    setHistory((prev) => {
      // avoid duplicate consecutive entry
      if (prev.length && prev[0].slug === s) return prev;
      const entry = { id: Date.now(), slug: s, original: original.trim(), ts: new Date() };
      return [entry, ...prev].slice(0, MAX_HISTORY);
    });
  }, []);

  // ── Main copy (current slug) ───────────────────────────────────────────────
  const handleCopy = useCallback(async () => {
    if (!slug) return;
    try {
      await navigator.clipboard.writeText(slug);
      setCopied(COPY_SUCCESS);
      saveToHistory(slug, input);
    } catch {
      setCopied(COPY_FAIL);
    } finally {
      setTimeout(() => setCopied(COPY_IDLE), 2000);
    }
  }, [slug, input, saveToHistory]);

  // ── Copy from history item ─────────────────────────────────────────────────
  const handleHistoryCopy = useCallback(async (entry) => {
    try {
      await navigator.clipboard.writeText(entry.slug);
      setCopiedId(entry.id);
    } catch { /* silent */ }
    finally {
      setTimeout(() => setCopiedId(null), 2000);
    }
  }, []);

  // ── Restore a history item back into input ─────────────────────────────────
  const handleRestore = useCallback((entry) => {
    setInput(entry.original);
  }, []);

  // ── Delete one history entry ───────────────────────────────────────────────
  const handleDeleteEntry = useCallback((id) => {
    setHistory((prev) => prev.filter((e) => e.id !== id));
  }, []);

  // ── Stats ──────────────────────────────────────────────────────────────────
  const wordCount = input.trim() ? input.trim().split(/\s+/).length : 0;
  const charCount = slug.length;

  return (
    <div className={`page ${dark ? "theme-dark" : "theme-light"}`}>
      {/* ── Background blobs ── */}
      <div className="blob blob-1" />
      <div className="blob blob-2" />
      <div className="blob blob-3" />

      <div className="card">
        {/* ── Header ── */}
        <div className="card-header">
          <div className="icon-wrap">
            <svg viewBox="0 0 24 24" fill="none" className="icon">
              <path d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              <path d="M10.172 13.828a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
          <div className="header-text">
            <h1 className="title">Slug Generator</h1>
            <p className="subtitle">Transform any text into a clean URL slug instantly</p>
          </div>

          {/* ── Theme toggle ── */}
          <button
            className={`theme-toggle ${dark ? "theme-toggle--dark" : "theme-toggle--light"}`}
            onClick={() => setDark((d) => !d)}
            title={dark ? "Switch to Light mode" : "Switch to Dark mode"}
            aria-label="Toggle theme"
          >
            {dark ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="5"/>
                <line x1="12" y1="1" x2="12" y2="3"/>
                <line x1="12" y1="21" x2="12" y2="23"/>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                <line x1="1" y1="12" x2="3" y2="12"/>
                <line x1="21" y1="12" x2="23" y2="12"/>
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>
              </svg>
            )}
          </button>
        </div>

        {/* ── Input ── */}
        <div className="field">
          <label className="label">
            <span className="label-dot" />
            Input Text
          </label>
          <textarea
            className="textarea"
            placeholder="e.g. Hello World! My Awesome Blog Post..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={4}
            spellCheck={false}
          />
          {input && (
            <button className="clear-btn" onClick={() => setInput("")} title="Clear input">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          )}
        </div>

        {/* ── Transformation steps ── */}
        <div className="steps">
          <Step icon="Aa" label="Lowercase" active={/[A-Z]/.test(input)} />
          <Arrow />
          <Step icon="✦" label="Trim spaces" active={/^\s|\s$/.test(input)} />
          <Arrow />
          <Step icon="@#" label="Strip specials" active={/[^a-zA-Z0-9\s-]/.test(input)} />
          <Arrow />
          <Step icon="—" label="Spaces → hyphens" active={/\s/.test(input)} />
        </div>

        {/* ── Output ── */}
        <div className="field">
          <label className="label">
            <span className="label-dot label-dot--green" />
            Generated Slug
          </label>

          <div className={`output-box ${!slug ? "output-box--empty" : ""}`}>
            <span className="output-protocol">https://yoursite.com/</span>
            <span className="output-slug">
              {slug || <span className="output-placeholder">your-slug-will-appear-here</span>}
            </span>
          </div>

          {slug && (
            <div className="stats">
              <span className="stat"><b>{wordCount}</b> word{wordCount !== 1 ? "s" : ""}</span>
              <span className="stat-divider" />
              <span className="stat"><b>{charCount}</b> character{charCount !== 1 ? "s" : ""}</span>
              <span className="stat-divider" />
              <span className="stat"><b>{slug.split("-").filter(Boolean).length}</b> segment{slug.split("-").filter(Boolean).length !== 1 ? "s" : ""}</span>
            </div>
          )}
        </div>

        {/* ── Actions ── */}
        <div className="actions">
          <button
            className={`btn-copy ${copied === COPY_SUCCESS ? "btn-copy--success" : ""} ${!slug ? "btn-copy--disabled" : ""}`}
            onClick={handleCopy}
            disabled={!slug}
          >
            {copied === COPY_SUCCESS ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="btn-icon">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="btn-icon">
                <rect x="9" y="9" width="13" height="13" rx="2"/>
                <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
              </svg>
            )}
            {copied}
          </button>

          <button
            className="btn-clear"
            onClick={() => setInput("")}
            disabled={!input}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="btn-icon">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6l-1 14H6L5 6"/>
              <path d="M10 11v6M14 11v6"/>
            </svg>
            Reset
          </button>
        </div>

        {/* ══ SLUG HISTORY ══════════════════════════════════════════════════ */}
        {history.length > 0 && (
          <div className="history">
            <div className="history-header">
              <div className="history-title-row">
                <span className="label-dot label-dot--amber" />
                <span className="history-title">Slug History</span>
                <span className="history-badge">{history.length}</span>
              </div>
              <button
                className="history-clear-all"
                onClick={() => setHistory([])}
                title="Clear all history"
              >
                Clear all
              </button>
            </div>

            <ul className="history-list">
              {history.map((entry, i) => (
                <li
                  key={entry.id}
                  className="history-item"
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  {/* slug text */}
                  <div className="history-item-body">
                    <span className="history-slug">{entry.slug}</span>
                    {entry.original && (
                      <span className="history-original" title={entry.original}>
                        {entry.original.length > 48
                          ? entry.original.slice(0, 48) + "…"
                          : entry.original}
                      </span>
                    )}
                  </div>

                  {/* timestamp */}
                  <span className="history-time">{formatTime(entry.ts)}</span>

                  {/* actions */}
                  <div className="history-actions">
                    {/* Restore to input */}
                    <button
                      className="history-btn"
                      onClick={() => handleRestore(entry)}
                      title="Restore to input"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <path d="M3 12a9 9 0 109-9 9 9 0 00-9 9"/>
                        <polyline points="3 3 3 9 9 9"/>
                      </svg>
                    </button>

                    {/* Copy */}
                    <button
                      className={`history-btn ${copiedId === entry.id ? "history-btn--copied" : ""}`}
                      onClick={() => handleHistoryCopy(entry)}
                      title="Copy slug"
                    >
                      {copiedId === entry.id ? (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                          <polyline points="20 6 9 17 4 12"/>
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                          <rect x="9" y="9" width="13" height="13" rx="2"/>
                          <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
                        </svg>
                      )}
                    </button>

                    {/* Delete */}
                    <button
                      className="history-btn history-btn--delete"
                      onClick={() => handleDeleteEntry(entry.id)}
                      title="Remove"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <line x1="18" y1="6" x2="6" y2="18"/>
                        <line x1="6" y1="6" x2="18" y2="18"/>
                      </svg>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* ── Rules ── */}
        <div className="rules">
          <p className="rules-title">How it works</p>
          <ul className="rules-list">
            <li>Converts all characters to <b>lowercase</b></li>
            <li>Removes <b>accents</b> and diacritics (é → e)</li>
            <li>Strips <b>special characters</b> (@, #, !, %, etc.)</li>
            <li>Replaces <b>spaces</b> with hyphens</li>
            <li>Collapses <b>multiple hyphens</b> into one</li>
            <li>Trims leading &amp; trailing hyphens</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function formatTime(date) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// ── Sub-components ────────────────────────────────────────────────────────────
function Step({ icon, label, active }) {
  return (
    <div className={`step ${active ? "step--active" : ""}`}>
      <span className="step-icon">{icon}</span>
      <span className="step-label">{label}</span>
    </div>
  );
}

function Arrow() {
  return (
    <svg className="step-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M5 12h14M13 6l6 6-6 6"/>
    </svg>
  );
}