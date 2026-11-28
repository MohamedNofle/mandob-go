import { useEffect, useState, type FormEvent } from 'react';
import { api, type Driver, type Representative } from '../api/client';

export function Employees() {
  const [reps, setReps] = useState<Representative[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    try {
      const [r, d] = await Promise.all([api.listRepresentatives(), api.listDrivers()]);
      setReps(r.items);
      setDrivers(d.items);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function addDriver(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setMsg(null);
    const form = e.currentTarget;
    const f = new FormData(form);
    try {
      await api.createDriver({
        name: String(f.get('name')),
        phone: String(f.get('phone')),
        employeeCode: String(f.get('employeeCode')),
        licenseNumber: String(f.get('licenseNumber') || '') || undefined,
      });
      setMsg('Driver created');
      form.reset();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    }
  }

  async function addRep(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setMsg(null);
    const form = e.currentTarget;
    const f = new FormData(form);
    try {
      await api.createRepresentative({
        userId: String(f.get('userId')),
        employeeCode: String(f.get('employeeCode')),
        nationalId: String(f.get('nationalId') || '') || undefined,
      });
      setMsg('Representative created');
      form.reset();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    }
  }

  return (
    <div className="stack">
      {error && <div className="error">{error}</div>}
      {msg && <div className="ok">{msg}</div>}

      <div className="grid">
        <div className="card">
          <h3>Representatives</h3>
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Name</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {reps.map((r) => (
                <tr key={r.id}>
                  <td>{r.employeeCode}</td>
                  <td>{r.user?.name ?? r.userId}</td>
                  <td>
                    <span className="badge">{r.status}</span>
                  </td>
                </tr>
              ))}
              {reps.length === 0 && (
                <tr>
                  <td colSpan={3} className="muted">
                    No representatives
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          <h4>Add Representative</h4>
          <form className="form" onSubmit={addRep}>
            <label>
              Linked User ID
              <input name="userId" required placeholder="user UUID" />
            </label>
            <label>
              Employee Code
              <input name="employeeCode" required />
            </label>
            <label>
              National ID (optional)
              <input name="nationalId" />
            </label>
            <button type="submit">Create</button>
          </form>
        </div>

        <div className="card">
          <h3>Drivers</h3>
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Name</th>
                <th>Phone</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {drivers.map((d) => (
                <tr key={d.id}>
                  <td>{d.employeeCode}</td>
                  <td>{d.name}</td>
                  <td>{d.phone}</td>
                  <td>
                    <span className="badge">{d.status}</span>
                  </td>
                </tr>
              ))}
              {drivers.length === 0 && (
                <tr>
                  <td colSpan={4} className="muted">
                    No drivers
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          <h4>Add Driver</h4>
          <form className="form" onSubmit={addDriver}>
            <label>
              Name
              <input name="name" required />
            </label>
            <label>
              Phone
              <input name="phone" required />
            </label>
            <label>
              Employee Code
              <input name="employeeCode" required />
            </label>
            <label>
              License Number (optional)
              <input name="licenseNumber" />
            </label>
            <button type="submit">Create</button>
          </form>
        </div>
      </div>
    </div>
  );
}
