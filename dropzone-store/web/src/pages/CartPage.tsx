import { useEffect, useState } from 'react';
import { api, ApiError, money, type Cart } from '../api';

export function CartPage() {
  const [cart, setCart] = useState<Cart | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void api.cart().then(setCart);
  }, []);

  if (!cart) return <p>Loading…</p>;
  if (cart.items.length === 0) return <p>Your cart is empty.</p>;

  const checkout = async () => {
    setBusy(true);
    setError('');
    try {
      await api.placeOrder(crypto.randomUUID());
      window.location.hash = '#/orders';
    } catch (e) {
      const body = e instanceof ApiError ? (e.body as { message?: { reason?: string } }) : null;
      setError(
        body?.message?.reason === 'insufficient_stock'
          ? 'Some items sold out before you checked out.'
          : 'Checkout failed. Try again.',
      );
      setCart(await api.cart());
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1>Cart</h1>
      <table>
        <tbody>
          {cart.items.map((i) => (
            <tr key={i.variantId} className={i.available ? '' : 'short'}>
              <td>
                <a href={`#/product/${i.productSlug}`}>{i.productName}</a>
                <div className="muted">
                  {i.size} · {i.colour}
                  {!i.available && ' · not enough stock'}
                </div>
              </td>
              <td>
                <select
                  value={i.quantity}
                  onChange={async (e) =>
                    setCart(await api.setQuantity(i.variantId, Number(e.target.value)))
                  }
                >
                  {Array.from({ length: 11 }, (_, n) => (
                    <option key={n} value={n}>
                      {n === 0 ? 'Remove' : n}
                    </option>
                  ))}
                </select>
              </td>
              <td>{money(i.unitPriceCents * i.quantity)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Total <strong>{money(cart.totalCents)}</strong>
      </p>
      <p className="muted">Payment is simulated in this demo store. Nothing is charged.</p>
      <button disabled={busy} onClick={() => void checkout()}>
        Place order
      </button>
      {error && <p className="error">{error}</p>}
    </>
  );
}
