import { useEffect, useState } from 'react';
import { api, money, type Product } from '../api';

export function ProductPage({ slug, signedIn }: { slug: string; signedIn: boolean }) {
  const [product, setProduct] = useState<Product | null>(null);
  const [variantId, setVariantId] = useState<number | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    void api.product(slug).then((p) => {
      setProduct(p);
      setVariantId(p.variants.find((v) => v.stock > 0)?.id ?? null);
    });
  }, [slug]);

  if (!product) return <p>Loading…</p>;
  const variant = product.variants.find((v) => v.id === variantId);

  const add = async () => {
    if (!variant) return;
    await api.setQuantity(variant.id, 1);
    setMessage('Added to your cart.');
  };

  return (
    <article className="product">
      <img src={product.imageUrl} alt="" />
      <div>
        <p className="muted">{product.category.name}</p>
        <h1>{product.name}</h1>
        <p>{product.description}</p>
        <label>
          Option{' '}
          <select value={variantId ?? ''} onChange={(e) => setVariantId(Number(e.target.value))}>
            {product.variants.map((v) => (
              <option key={v.id} value={v.id} disabled={v.stock === 0}>
                {v.size} · {v.colour} · {money(v.priceCents)}
                {v.stock === 0 ? ' · sold out' : ''}
              </option>
            ))}
          </select>
        </label>
        {signedIn ? (
          <button disabled={!variant} onClick={() => void add()}>
            Add to cart
          </button>
        ) : (
          <p className="muted">Sign in to add items to your cart.</p>
        )}
        {message && <p>{message}</p>}
      </div>
    </article>
  );
}
