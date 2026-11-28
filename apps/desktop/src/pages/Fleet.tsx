import { useEffect, useState, type FormEvent } from 'react';
import { api, type Vehicle } from '../api/client';

export function Fleet() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    try {
      const res = await api.listVehicles();
      setVehicles(res.items);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setMsg(null);
    const form = e.currentTarget;
    const f = new FormData(form);
    try {
      await api.createVehicle({
        plateLetters: String(f.get('plateLetters')),
        plateNumbers: String(f.get('plateNumbers')),
        vehicleType: String(f.get('vehicleType')),
        modelYear: Number(f.get('modelYear')) || undefined,
      });
      setMsg('Vehicle added');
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
          <h3>Vehicles</h3>
          <table>
            <thead>
              <tr>
                <th>Plate</th>
                <th>Type</th>
                <th>Year</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {vehicles.map((v) => (
                <tr key={v.id}>
                  <td>
                    {v.plateLetters} {v.plateNumbers}
                  </td>
                  <td>{v.vehicleType}</td>
                  <td>{v.modelYear ?? '—'}</td>
                  <td>
                    <span className="badge">{v.status}</span>
                  </td>
                </tr>
              ))}
              {vehicles.length === 0 && (
                <tr>
                  <td colSpan={4} className="muted">
                    No vehicles
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h3>Add Vehicle</h3>
          <form className="form" onSubmit={add}>
            <label>
              Plate Letters
              <input name="plateLetters" required />
            </label>
            <label>
              Plate Numbers
              <input name="plateNumbers" required />
            </label>
            <label>
              Vehicle Type
              <input name="vehicleType" required placeholder="Delivery Van" />
            </label>
            <label>
              Model Year (optional)
              <input name="modelYear" type="number" min={1900} max={2100} />
            </label>
            <button type="submit">Add</button>
          </form>
        </div>
      </div>
    </div>
  );
}
