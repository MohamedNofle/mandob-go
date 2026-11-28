import { useEffect, useState, type FormEvent } from 'react';
import { api, type Order } from '../api/client';
import { ImportWizard } from './ImportWizard';

const NEXT: Record<string, string[]> = {
  PENDING: ['IN_PROGRESS', 'REJECTED', 'POSTPONED'],
  IN_PROGRESS: ['DELIVERED', 'REJECTED', 'POSTPONED'],
  POSTPONED: ['IN_PROGRESS', 'REJECTED'],
  DELIVERED: ['RETURNED'],
  REJECTED: [],
  RETURNED: [],
};

export function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  async function load() {
    try {
      const res = await api.listOrders(page, 50, filter || undefined);
      setOrders(res.items);
      setTotalPages(res.pagination.totalPages);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, page]);

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setMsg(null);
    const form = e.currentTarget;
    const f = new FormData(form);
    try {
      await api.createOrder({
        orderNumber: String(f.get('orderNumber')),
        customerName: String(f.get('customerName')),
        customerPhone: String(f.get('customerPhone')),
        address: String(f.get('address')),
        notes: String(f.get('notes') || '') || undefined,
      });
      setMsg('Order created');
      form.reset();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    }
  }

  async function setStatus(o: Order, status: string) {
    setError(null);
    setMsg(null);
    try {
      await api.changeOrderStatus(o.id, status, o.version);
      setMsg(`Order ${o.orderNumber} → ${status}`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    }
  }

  async function archive(o: Order) {
    setError(null);
    setMsg(null);
    try {
      await api.archiveOrder(o.id, o.version);
      setMsg(`Order ${o.orderNumber} archived`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    }
  }

  return (
    <div className="stack">
      {error && <div className="error">{error}</div>}
      {msg && <div className="ok">{msg}</div>}
      {showImport && (
        <ImportWizard
          onClose={() => setShowImport(false)}
          onDone={() => {
            setShowImport(false);
            void load();
          }}
        />
      )}

      <div className="grid">
        <div className="card">
          <div className="row-between">
            <h3>Orders</h3>
            <div className="row">
              <select
                value={filter}
                onChange={(e) => {
                  setPage(1);
                  setFilter(e.target.value);
                }}
              >
                <option value="">All statuses</option>
                {Object.keys(NEXT).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <button className="ghost" onClick={() => setShowImport(true)}>
                Import CSV
              </button>
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Number</th>
                <th>Customer</th>
                <th>Status</th>
                <th>Actions</th>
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
                  <td>
                    <div className="row">
                      <select
                        value=""
                        onChange={(e) => e.target.value && setStatus(o, e.target.value)}
                      >
                        <option value="">Change…</option>
                        {(NEXT[o.status] ?? []).map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <button className="ghost" onClick={() => archive(o)}>
                        Archive
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={4} className="muted">
                    No orders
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
          <h3>Add Order</h3>
          <form className="form" onSubmit={add}>
            <label>
              Order Number
              <input name="orderNumber" required />
            </label>
            <label>
              Customer Name
              <input name="customerName" required />
            </label>
            <label>
              Customer Phone
              <input name="customerPhone" required />
            </label>
            <label>
              Address
              <input name="address" required />
            </label>
            <label>
              Notes (optional)
              <input name="notes" />
            </label>
            <button type="submit">Create</button>
          </form>
        </div>
      </div>
    </div>
  );
}
