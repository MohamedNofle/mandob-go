import { useEffect, useState } from 'react';
import { api } from '../api/client';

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
  | 'settings';

interface Summary {
  totals: { orders: number; activeTrips: number; deliveries: number; activeDevices: number };
  ordersByStatus: { status: string; count: number }[];
  tripsByStatus: { status: string; count: number }[];
}

const DELIVERED = new Set(['DELIVERED', 'RETURNED']);

export function Dashboard({ onNavigate }: { onNavigate: (p: PageKey) => void }) {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [orders, setOrders] = useState<
    { id: string; orderNumber: string; customerName: string; status: string }[]
  >([]);
  const [trips, setTrips] = useState<{ id: string; tripNumber: string; status: string }[]>([]);
  const [reps, setReps] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [sum, ord, trp, rep] = await Promise.all([
          api.reportSummary(),
          api.listOrders(1, 10),
          api.listTrips(1, 10),
          api.listRepresentatives(1, 50).catch(() => ({ pagination: { total: 0 } })),
        ]);
        setSummary(sum);
        setOrders(ord.items);
        setTrips(trp.items);
        setReps(rep.pagination.total);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load');
      }
    })();
  }, []);

  const statusCount = (s: string) =>
    summary?.ordersByStatus.find((x) => x.status === s)?.count ?? 0;
  const delivered =
    summary?.ordersByStatus
      .filter((x) => DELIVERED.has(x.status))
      .reduce((a, b) => a + b.count, 0) ?? 0;
  const inProgress = statusCount('IN_PROGRESS');
  const open =
    summary?.ordersByStatus
      .filter((x) => !DELIVERED.has(x.status))
      .reduce((a, b) => a + b.count, 0) ?? 0;

  return (
    <div className="dash">
      {error && <div className="error">{error}</div>}

      {summary && (
        <section className="cards">
          <div className="stat">
            <span>Total Orders</span>
            <strong>{summary.totals.orders}</strong>
          </div>
          <div className="stat">
            <span>Delivered</span>
            <strong>{delivered}</strong>
          </div>
          <div className="stat">
            <span>In Progress</span>
            <strong>{inProgress}</strong>
          </div>
          <div className="stat">
            <span>Open / Incomplete</span>
            <strong>{open}</strong>
          </div>
          <div className="stat">
            <span>Active Trips</span>
            <strong>{summary.totals.activeTrips}</strong>
          </div>
          <div className="stat">
            <span>Working Reps</span>
            <strong>{reps}</strong>
          </div>
          <div className="stat">
            <span>Active Devices</span>
            <strong>{summary.totals.activeDevices}</strong>
          </div>
          <div className="stat">
            <span>Delivery Events</span>
            <strong>{summary.totals.deliveries}</strong>
          </div>
        </section>
      )}

      <section className="grid">
        <div className="card">
          <h3>
            Recent Orders{' '}
            <button className="link" onClick={() => onNavigate('orders')}>
              View all
            </button>
          </h3>
          <table>
            <thead>
              <tr>
                <th>Number</th>
                <th>Customer</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>{o.orderNumber}</td>
                  <td>{o.customerName}</td>
                  <td>
                    <span className="badge">{o.status}</span>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={3} className="muted">
                    No orders
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h3>
            Trips{' '}
            <button className="link" onClick={() => onNavigate('trips')}>
              View all
            </button>
          </h3>
          <table>
            <thead>
              <tr>
                <th>Number</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {trips.map((t) => (
                <tr key={t.id}>
                  <td>{t.tripNumber}</td>
                  <td>
                    <span className="badge">{t.status}</span>
                  </td>
                </tr>
              ))}
              {trips.length === 0 && (
                <tr>
                  <td colSpan={2} className="muted">
                    No trips
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
