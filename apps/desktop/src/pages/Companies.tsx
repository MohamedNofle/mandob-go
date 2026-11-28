import { useEffect, useState, type FormEvent } from 'react';
import { api, type Company } from '../api/client';
import { t, type Lang } from '../i18n';

export function Companies({ lang }: { lang: Lang }) {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      setCompanies((await api.listCompanies(1, 100)).items);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setMsg(null);
    setBusy(true);
    const form = e.currentTarget;
    const f = new FormData(form);
    try {
      await api.createCompany({
        name: String(f.get('name')),
        isActive: f.get('isActive') === 'true',
      });
      setMsg(t(lang, 'تم إنشاء الشركة', 'Company created'));
      form.reset();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    } finally {
      setBusy(false);
    }
  }

  async function toggle(c: Company) {
    setError(null);
    setMsg(null);
    try {
      await api.updateCompany(c.id, { isActive: !c.isActive });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    }
  }

  return (
    <div className="stack">
      {error && <div className="error">{error}</div>}
      {msg && <div className="ok">{msg}</div>}

      <div className="card">
        <h3>{t(lang, 'إنشاء شركة', 'Create Company')}</h3>
        <form className="form row" onSubmit={add}>
          <label>
            {t(lang, 'اسم الشركة', 'Company Name')}
            <input name="name" required minLength={2} />
          </label>
          <label>
            {t(lang, 'الحالة', 'Status')}
            <select name="isActive" defaultValue="true">
              <option value="true">{t(lang, 'نشطة', 'Active')}</option>
              <option value="false">{t(lang, 'معطلة', 'Inactive')}</option>
            </select>
          </label>
          <button type="submit" disabled={busy}>
            {busy ? t(lang, 'جارٍ الإنشاء…', 'Creating…') : t(lang, 'إنشاء', 'Create')}
          </button>
        </form>
      </div>

      <div className="card">
        <h3>{t(lang, 'الشركات', 'Companies')}</h3>
        <table>
          <thead>
            <tr>
              <th>{t(lang, 'الاسم', 'Name')}</th>
              <th>{t(lang, 'الحالة', 'Status')}</th>
              <th>{t(lang, 'إجراءات', 'Actions')}</th>
            </tr>
          </thead>
          <tbody>
            {companies.map((c) => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td>
                  <span className="badge" data-s={c.isActive ? 'DELIVERED' : 'RETURNED'}>
                    {c.isActive ? t(lang, 'نشطة', 'Active') : t(lang, 'معطلة', 'Inactive')}
                  </span>
                </td>
                <td>
                  <button className="ghost" onClick={() => void toggle(c)}>
                    {c.isActive ? t(lang, 'تعطيل', 'Deactivate') : t(lang, 'تفعيل', 'Activate')}
                  </button>
                </td>
              </tr>
            ))}
            {companies.length === 0 && (
              <tr>
                <td colSpan={3} className="muted">
                  {t(lang, 'لا بيانات', 'No data')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
