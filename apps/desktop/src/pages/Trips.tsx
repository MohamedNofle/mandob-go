import { useEffect, useState, type FormEvent } from 'react';
import {
  api,
  type Driver,
  type Order,
  type Representative,
  type Trip,
  type Vehicle,
} from '../api/client';

const NEXT: Record<string, string[]> = {
  DRAFT: ['PLANNED', 'CANCELLED'],
  PLANNED: ['ACTIVE', 'CANCELLED'],
  ACTIVE: ['REVIEW', 'CANCELLED'],
  REVIEW: ['CLOSED', 'ACTIVE'],
  CLOSED: [],
  CANCELLED: [],
};

export function Trips() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [reps, setReps] = useState<Representative[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [tripOrders, setTripOrders] = useState<
    { id: string; sequenceOrder: number; order: Order }[]
  >([]);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  async function load() {
    try {
      const [t, r, d, v, o] = await Promise.all([
        api.listTrips(page, 20),
        api.listRepresentatives(),
        api.listDrivers(),
        api.listVehicles(),
        api.listOrders(1, 100),
      ]);
      setTrips(t.items);
      setTotalPages(t.pagination.totalPages);
      setReps(r.items);
      setDrivers(d.items);
      setVehicles(v.items);
      setOrders(o.items);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    }
  }

  async function loadTripOrders(id: string) {
    try {
      setTripOrders(await api.tripOrders(id));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load orders');
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  useEffect(() => {
    if (selected) void loadTripOrders(selected);
    else setTripOrders([]);
  }, [selected]);

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setMsg(null);
    const form = e.currentTarget;
    const f = new FormData(form);
    try {
      const t = await api.createTrip({
        tripNumber: String(f.get('tripNumber')),
        representativeId: String(f.get('representativeId')),
        driverId: String(f.get('driverId')),
        vehicleId: String(f.get('vehicleId')),
        plannedStartAt: String(f.get('plannedStartAt') || '') || undefined,
        notes: String(f.get('notes') || '') || undefined,
      });
      setMsg(`Trip ${t.tripNumber} created`);
      form.reset();
      setSelected(t.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    }
  }

  async function addOrder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected) return;
    setError(null);
    setMsg(null);
    const form = e.currentTarget;
    const f = new FormData(form);
    try {
      await api.addTripOrder(
        selected,
        String(f.get('orderId')),
        Number(f.get('sequenceOrder')) || undefined,
      );
      setMsg('Order added to trip');
      form.reset();
      await loadTripOrders(selected);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    }
  }

  async function removeOrder(orderId: string) {
    if (!selected) return;
    setError(null);
    try {
      await api.removeTripOrder(selected, orderId);
      await loadTripOrders(selected);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    }
  }

  async function changeStatus(status: string) {
    if (!selected) return;
    setError(null);
    setMsg(null);
    try {
      await api.changeTripStatus(selected, status);
      setMsg(`Trip → ${status}`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    }
  }

  const current = trips.find((t) => t.id === selected) ?? null;
  const assignedIds = new Set(tripOrders.map((to) => to.order.id));
  const available = orders.filter((o) => !assignedIds.has(o.id));

  return (
    <div className="stack">
      {error && <div className="error">{error}</div>}
      {msg && <div className="ok">{msg}</div>}

      <div className="grid">
        <div className="card">
          <h3>Trips</h3>
          <table>
            <thead>
              <tr>
                <th>Number</th>
                <th>Rep</th>
                <th>Driver</th>
                <th>Vehicle</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {trips.map((t) => (
                <tr
                  key={t.id}
                  className={selected === t.id ? 'row-selected' : ''}
                  onClick={() => setSelected(t.id)}
                >
                  <td>{t.tripNumber}</td>
                  <td>{t.representative?.employeeCode ?? '—'}</td>
                  <td>{t.driver?.name ?? '—'}</td>
                  <td>{t.vehicle ? `${t.vehicle.plateLetters} ${t.vehicle.plateNumbers}` : '—'}</td>
                  <td>
                    <span className="badge">{t.status}</span>
                  </td>
                  <td>
                    <button className="link" onClick={() => setSelected(t.id)}>
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
              {trips.length === 0 && (
                <tr>
                  <td colSpan={6} className="muted">
                    No trips
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <div className="row" style={{ marginTop: '0.75rem', justifyContent: 'space-between' }}>
            <button className="ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              السابق
            </button>
            <span className="muted">
              صفحة {page} من {totalPages}
            </span>
            <button
              className="ghost"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              التالي
            </button>
          </div>
        </div>

        <div className="card">
          <h3>Create Trip</h3>
          <form className="form" onSubmit={create}>
            <label>
              Trip Number
              <input name="tripNumber" required />
            </label>
            <label>
              Representative
              <select name="representativeId" required>
                <option value="">— select —</option>
                {reps.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.employeeCode}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Driver
              <select name="driverId" required>
                <option value="">— select —</option>
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Vehicle
              <select name="vehicleId" required>
                <option value="">— select —</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.plateLetters} {v.plateNumbers}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Planned Start (optional)
              <input name="plannedStartAt" type="datetime-local" />
            </label>
            <button type="submit">Create</button>
          </form>
        </div>
      </div>

      {current && (
        <div className="card">
          <div className="row-between">
            <h3>
              Manage {current.tripNumber} <span className="badge">{current.status}</span>
            </h3>
            <div className="row">
              <select value="" onChange={(e) => e.target.value && changeStatus(e.target.value)}>
                <option value="">Change status…</option>
                {(NEXT[current.status] ?? []).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid">
            <div>
              <h4>Orders ({tripOrders.length})</h4>
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {tripOrders.map((to) => (
                    <tr key={to.id}>
                      <td>{to.sequenceOrder}</td>
                      <td>{to.order.orderNumber}</td>
                      <td>{to.order.customerName}</td>
                      <td>
                        <span className="badge">{to.order.status}</span>
                      </td>
                      <td>
                        <button className="ghost" onClick={() => removeOrder(to.order.id)}>
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                  {tripOrders.length === 0 && (
                    <tr>
                      <td colSpan={5} className="muted">
                        No orders assigned
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div>
              <h4>Add Order</h4>
              <form className="form" onSubmit={addOrder}>
                <label>
                  Order
                  <select name="orderId" required>
                    <option value="">— select —</option>
                    {available.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.orderNumber} — {o.customerName}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Sequence (optional)
                  <input name="sequenceOrder" type="number" min={1} />
                </label>
                <button type="submit">Add</button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
