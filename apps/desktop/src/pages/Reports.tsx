import { useEffect, useState } from 'react';
import { api } from '../api/client';

interface Summary {
  totals: { orders: number; activeTrips: number; deliveries: number; activeDevices: number };
  ordersByStatus: { status: string; count: number }[];
  tripsByStatus: { status: string; count: number }[];
}

function download(name: string, rows: string[][]) {
  const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function Reports() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .reportSummary()
      .then(setSummary)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed'));
  }, []);

  async function exportOrders() {
    try {
      const res = await api.listOrders(1, 100);
      download('orders.csv', [
        ['Order Number', 'Customer', 'Phone', 'Status'],
        ...res.items.map((o) => [o.orderNumber, o.customerName, o.customerPhone, o.status]),
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Export failed');
    }
  }

  return (
    <div className="stack">
      {error && <div className="error">{error}</div>}
      {summary && (
        <section className="cards">
          <div className="stat">
            <span>Total Orders</span>
            <strong>{summary.totals.orders}</strong>
          </div>
          <div className="stat">
            <span>Active Trips</span>
            <strong>{summary.totals.activeTrips}</strong>
          </div>
          <div className="stat">
            <span>Delivery Events</span>
            <strong>{summary.totals.deliveries}</strong>
          </div>
          <div className="stat">
            <span>Active Devices</span>
            <strong>{summary.totals.activeDevices}</strong>
          </div>
        </section>
      )}

      <div className="grid">
        <div className="card">
          <h3>Orders by Status</h3>
          <table>
            <thead>
              <tr>
                <th>Status</th>
                <th>Count</th>
              </tr>
            </thead>
            <tbody>
              {summary?.ordersByStatus.map((r) => (
                <tr key={r.status}>
                  <td>{r.status}</td>
                  <td>{r.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h3>Trips by Status</h3>
          <table>
            <thead>
              <tr>
                <th>Status</th>
                <th>Count</th>
              </tr>
            </thead>
            <tbody>
              {summary?.tripsByStatus.map((r) => (
                <tr key={r.status}>
                  <td>{r.status}</td>
                  <td>{r.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h3>Export</h3>
        <button onClick={exportOrders}>Export Orders (CSV)</button>
      </div>
    </div>
  );
}
