import { useEffect, useState } from 'react';
import { api, money, type Order } from '../api';

export function OrdersPage() {
  const [orders, setOrders] = useState<Order[] | null>(null);

  useEffect(() => {
    void api.orders().then(setOrders);
  }, []);

  if (!orders) return <p>Loading…</p>;
  if (orders.length === 0) return <p>No orders yet.</p>;

  return (
    <>
      <h1>Your orders</h1>
      {orders.map((o) => (
        <section key={o.id} className="order">
          <p>
            <strong>{new Date(o.createdAt).toLocaleString()}</strong> · {o.status.toLowerCase()} ·{' '}
            {money(o.totalCents)}
          </p>
          <ul>
            {o.lines.map((l) => (
              <li key={l.sku}>
                {l.quantity} × {l.productName} ({l.sku})
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
