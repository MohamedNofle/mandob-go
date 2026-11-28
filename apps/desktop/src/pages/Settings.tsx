import { useEffect, useState, type FormEvent } from 'react';
import { api, type SystemSetting } from '../api/client';
import { getMsgInterval, setMsgInterval, t, type Lang } from '../i18n';

function friendly(v: unknown): string {
  if (v === null || v === undefined) return '—';
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (Array.isArray(v)) return v.map(friendly).join(', ');
  if (typeof v === 'object') {
    const entries = Object.entries(v as Record<string, unknown>);
    if (entries.length === 0) return '—';
    if (entries.length === 1) return friendly(entries[0][1]);
    return entries.map(([k, val]) => `${k}: ${friendly(val)}`).join(' · ');
  }
  return String(v);
}

function SettingRow({ s, onSaved }: { s: SystemSetting; onSaved: (key: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [raw, setRaw] = useState(() => JSON.stringify(s.value));
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    setRaw(JSON.stringify(s.value));
    setEditing(false);
  }, [s.value]);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null);
    let parsed: unknown = raw;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = raw;
    }
    try {
      await api.updateSetting(s.key, parsed);
      setEditing(false);
      onSaved(s.key);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Failed');
    }
  }

  return (
    <tr>
      <td>{s.key}</td>
      <td>
        {editing ? (
          <form className="row" onSubmit={save}>
            <input
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              style={{ minWidth: 180 }}
              autoFocus
            />
            <button type="submit">حفظ</button>
            <button type="button" className="ghost" onClick={() => setEditing(false)}>
              إلغاء
            </button>
            {err && <span className="err-text">{err}</span>}
          </form>
        ) : (
          <div className="row">
            <span>{friendly(s.value)}</span>
            <button type="button" className="link" onClick={() => setEditing(true)}>
              تعديل
            </button>
          </div>
        )}
      </td>
      <td className="muted">{s.description ?? '—'}</td>
      <td />
    </tr>
  );
}

export function Settings({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  const [settings, setSettings] = useState<SystemSetting[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [interval, setIntervalSec] = useState(getMsgInterval());

  async function load() {
    try {
      setSettings(await api.listSettings());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    }
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <div className="stack">
      {error && <div className="error">{error}</div>}
      {msg && <div className="ok">{msg}</div>}
      <div className="card">
        <h3>{t(lang, 'إعدادات التطبيق', 'App Settings')}</h3>
        <div className="form">
          <label>
            {t(lang, 'اللغة', 'Language')}
            <select value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
              <option value="ar">العربية</option>
              <option value="en">English</option>
            </select>
          </label>
          <label>
            {t(lang, 'معدل تحديث الرسائل (ثوانٍ)', 'Messages refresh (seconds)')}
            <select
              value={interval}
              onChange={(e) => {
                const n = Number(e.target.value);
                setIntervalSec(n);
                setMsgInterval(n);
              }}
            >
              <option value={3}>3</option>
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={30}>30</option>
            </select>
          </label>
        </div>
      </div>

      <div className="card">
        <h3>System Settings</h3>
        <table>
          <thead>
            <tr>
              <th>Key</th>
              <th>Value</th>
              <th>Description</th>
              <th>Save</th>
            </tr>
          </thead>
          <tbody>
            {settings.map((s) => (
              <SettingRow
                key={s.key}
                s={s}
                onSaved={(k) => {
                  setMsg(`Saved ${k}`);
                  void load();
                }}
              />
            ))}
            {settings.length === 0 && (
              <tr>
                <td colSpan={4} className="muted">
                  No settings
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
