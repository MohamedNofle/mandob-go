import { useEffect, useState, type FormEvent } from 'react';
import { api, type UserRow } from '../api/client';

const ROLES = ['SYSTEM_ADMIN', 'SUPERVISOR', 'DELIVERY_REP'];

export function Users() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      setUsers((await api.listUsers(1, 100)).items);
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
      await api.createUser({
        name: String(f.get('name')),
        phone: String(f.get('phone')),
        username: String(f.get('username')),
        password: String(f.get('password')),
        roleCode: String(f.get('roleCode')),
      });
      setMsg('User created');
      form.reset();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      {error && <div className="error">{error}</div>}
      {msg && <div className="ok">{msg}</div>}

      <div className="card">
        <h3>Create User</h3>
        <form className="form" onSubmit={add}>
          <div className="form row">
            <label>
              Name
              <input name="name" required />
            </label>
            <label>
              Phone
              <input name="phone" required placeholder="+2010..." />
            </label>
          </div>
          <div className="form row">
            <label>
              Username
              <input name="username" required />
            </label>
            <label>
              Password
              <input name="password" type="password" required minLength={6} />
            </label>
            <label>
              Role
              <select name="roleCode" defaultValue="DELIVERY_REP">
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <button type="submit" disabled={busy}>
            {busy ? 'Creating…' : 'Create User'}
          </button>
        </form>
      </div>

      <div className="card">
        <h3>Users</h3>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Username</th>
              <th>Phone</th>
              <th>Role</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.username}</td>
                <td>{u.phone}</td>
                <td>
                  <span className="badge">{u.roleId ? u.roleId.slice(0, 8) : '—'}</span>
                </td>
                <td>{u.status}</td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={5} className="muted">
                  No users
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
