import { useState, type FormEvent } from 'react';
import { api } from '../api/client';
import { t, type Lang } from '../i18n';

export function Login({ lang, onSuccess }: { lang: Lang; onSuccess: () => void }) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.login(identifier, password);
      api.setToken(res.accessToken);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="card login-card" onSubmit={submit}>
        <h1>{t(lang, 'ماندوب جو', 'Mandob GO')}</h1>
        <p className="muted">{t(lang, 'تطبيق المشرف', 'Supervisor Desktop')}</p>
        <label>
          {t(lang, 'اسم المستخدم أو الهاتف', 'Username or phone')}
          <input
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            autoFocus
            required
          />
        </label>
        <label>
          {t(lang, 'كلمة المرور', 'Password')}
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error && <div className="error">{error}</div>}
        <button type="submit" disabled={loading}>
          {loading ? t(lang, 'جارٍ الدخول…', 'Signing in…') : t(lang, 'تسجيل الدخول', 'Sign in')}
        </button>
      </form>
    </div>
  );
}
