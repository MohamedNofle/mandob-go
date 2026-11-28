import { useEffect, useState } from 'react';
import { api, type Profile } from './api/client';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Employees } from './pages/Employees';
import { Fleet } from './pages/Fleet';
import { Orders } from './pages/Orders';
import { Trips } from './pages/Trips';
import { Messages } from './pages/Messages';
import { FilesHub } from './pages/FilesHub';
import { Reports } from './pages/Reports';
import { AuditLogs } from './pages/AuditLogs';
import { Settings } from './pages/Settings';
import { Users } from './pages/Users';
import { Companies } from './pages/Companies';
import { applyLang, getLang, t, type Lang } from './i18n';

type PageKey =
  | 'dashboard'
  | 'employees'
  | 'fleet'
  | 'orders'
  | 'trips'
  | 'messages'
  | 'files'
  | 'reports'
  | 'audit'
  | 'settings'
  | 'users'
  | 'companies';

const NAV: { key: PageKey; ar: string; en: string }[] = [
  { key: 'dashboard', ar: 'لوحة التحكم', en: 'Dashboard' },
  { key: 'employees', ar: 'الموظفون', en: 'Employees' },
  { key: 'fleet', ar: 'الأسطول', en: 'Fleet' },
  { key: 'orders', ar: 'الطلبات', en: 'Orders' },
  { key: 'trips', ar: 'الرحلات', en: 'Trips' },
  { key: 'messages', ar: 'الرسائل', en: 'Messages' },
  { key: 'files', ar: 'مركز الملفات', en: 'Files Hub' },
  { key: 'reports', ar: 'التقارير', en: 'Reports' },
  { key: 'audit', ar: 'سجل التدقيق', en: 'Audit Logs' },
  { key: 'settings', ar: 'الإعدادات', en: 'Settings' },
  { key: 'users', ar: 'المستخدمون', en: 'Users' },
  { key: 'companies', ar: 'الشركات', en: 'Companies' },
];

export default function App() {
  const [authed, setAuthed] = useState(api.hasToken());
  const [page, setPage] = useState<PageKey>('dashboard');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [lang, setLang] = useState<Lang>(getLang());
  const [companies, setCompanies] = useState<{ id: string; name: string; isActive: boolean }[]>([]);

  useEffect(() => {
    applyLang(lang);
  }, [lang]);

  useEffect(() => {
    if (!authed) return;
    api
      .me()
      .then(setProfile)
      .catch(() => setAuthed(false));
  }, [authed]);

  useEffect(() => {
    if (!profile?.permissions.includes('companies.manage')) return;
    api
      .listCompanies(1, 100)
      .then((r) => setCompanies(r.items))
      .catch(() => setCompanies([]));
  }, [profile]);

  if (!authed) {
    return <Login lang={lang} onSuccess={() => setAuthed(true)} />;
  }

  const can = (perm: string) => !profile || profile.permissions.includes(perm);

  const render = () => {
    switch (page) {
      case 'dashboard':
        return <Dashboard onNavigate={setPage} />;
      case 'employees':
        return <Employees />;
      case 'fleet':
        return <Fleet />;
      case 'orders':
        return <Orders />;
      case 'trips':
        return <Trips />;
      case 'messages':
        return <Messages />;
      case 'files':
        return <FilesHub />;
      case 'reports':
        return <Reports />;
      case 'audit':
        return <AuditLogs />;
      case 'settings':
        return <Settings lang={lang} setLang={setLang} />;
      case 'users':
        return <Users />;
      case 'companies':
        return <Companies lang={lang} />;
    }
  };

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">{t(lang, 'ماندوب جو', 'Mandob GO')}</div>
        <nav>
          {NAV.filter((n) => {
            if (n.key === 'employees') return can('workforce.read');
            if (n.key === 'fleet') return can('vehicles.read');
            if (n.key === 'orders') return can('orders.read');
            if (n.key === 'trips') return can('trips.read');
            if (n.key === 'messages') return can('messages.read_write');
            if (n.key === 'files') return can('documents.read');
            if (n.key === 'reports') return can('reports.read');
            if (n.key === 'audit') return can('audit.read');
            if (n.key === 'settings') return can('system.manage');
            if (n.key === 'users') return can('users.read');
            if (n.key === 'companies') return can('companies.manage');
            return true;
          }).map((n) => (
            <button
              key={n.key}
              className={page === n.key ? 'nav-item active' : 'nav-item'}
              onClick={() => setPage(n.key)}
            >
              {t(lang, n.ar, n.en)}
            </button>
          ))}
        </nav>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <strong>
              {t(
                lang,
                NAV.find((n) => n.key === page)?.ar ?? '',
                NAV.find((n) => n.key === page)?.en ?? '',
              )}
            </strong>
            {profile && (
              <span className="muted">
                {' '}
                — {profile.name} ({profile.roleCode})
              </span>
            )}
          </div>
          <div className="row">
            {can('companies.manage') && companies.length > 0 && (
              <select
                aria-label={t(lang, 'تبديل الشركة', 'Switch company')}
                value={profile?.companyId ?? ''}
                onChange={(e) => {
                  localStorage.setItem('mandob_company', e.target.value);
                  api.logout().catch(() => undefined);
                  api.setToken(null, null);
                  setAuthed(false);
                }}
              >
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.isActive ? '' : ` (${t(lang, 'معطلة', 'inactive')})`}
                  </option>
                ))}
              </select>
            )}
            <button
              className="ghost"
              onClick={() => {
                api.logout().catch(() => undefined);
                api.setToken(null, null);
                setAuthed(false);
              }}
            >
              {t(lang, 'خروج', 'Logout')}
            </button>
          </div>
        </header>
        <div className="content">{render()}</div>
      </main>
    </div>
  );
}
