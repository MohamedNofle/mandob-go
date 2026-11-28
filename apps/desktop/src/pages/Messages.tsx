import { useEffect, useState, type FormEvent } from 'react';
import { api, type Message, type Order } from '../api/client';
import { getMsgInterval } from '../i18n';

export function Messages() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderId, setOrderId] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState('');

  useEffect(() => {
    api
      .listOrders(1, 100)
      .then((r) => setOrders(r.items))
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed'));
  }, []);

  async function loadMessages(id: string) {
    try {
      const res = await api.listMessages(id);
      setMessages(res.items);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    }
  }

  useEffect(() => {
    if (!orderId) {
      setMessages([]);
      return;
    }
    void loadMessages(orderId);
    const timer = setInterval(() => {
      void loadMessages(orderId);
    }, getMsgInterval() * 1000);
    return () => clearInterval(timer);
  }, [orderId]);

  async function markRead() {
    if (!orderId) return;
    try {
      await api.markMessagesRead(orderId);
      await loadMessages(orderId);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    }
  }

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!orderId || !text.trim()) return;
    setError(null);
    try {
      await api.sendMessage({
        orderId,
        messageType: 'TEXT',
        content: text.trim(),
        clientCreatedAt: new Date().toISOString(),
        idempotencyKey: crypto.randomUUID(),
      });
      setText('');
      await loadMessages(orderId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    }
  }

  return (
    <div className="stack">
      {error && <div className="error">{error}</div>}
      <div className="card">
        <label>
          Order
          <select value={orderId} onChange={(e) => setOrderId(e.target.value)}>
            <option value="">— select order —</option>
            {orders.map((o) => (
              <option key={o.id} value={o.id}>
                {o.orderNumber} — {o.customerName}
              </option>
            ))}
          </select>
        </label>
        {orderId && (
          <button className="ghost" onClick={() => markRead()}>
            Mark read
          </button>
        )}
      </div>

      {orderId && (
        <div className="card chat">
          <div className="chat-list">
            {messages.map((m) => (
              <div key={m.id} className="chat-row">
                <span className="badge">{m.messageType}</span>
                <span>{m.content ?? '(attachment)'}</span>
                <span className="muted">{new Date(m.clientCreatedAt).toLocaleString()}</span>
              </div>
            ))}
            {messages.length === 0 && <div className="muted">No messages</div>}
          </div>
          <form className="form row" onSubmit={send}>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type a message"
              style={{ flex: 1 }}
            />
            <button type="submit">Send</button>
          </form>
        </div>
      )}
    </div>
  );
}
