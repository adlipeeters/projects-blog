import { useEffect, useState } from 'react';
import { api, money, type ProductSummary } from '../api';

export function CatalogPage({ category }: { category?: string }) {
  const [categories, setCategories] = useState<{ slug: string; name: string }[]>([]);
  const [items, setItems] = useState<ProductSummary[]>([]);
  const [cursor, setCursor] = useState<number | null>(null);

  useEffect(() => {
    void api.categories().then(setCategories);
  }, []);

  useEffect(() => {
    setItems([]);
    void api.products(category).then((page) => {
      setItems(page.items);
      setCursor(page.nextCursor);
    });
  }, [category]);

  const more = async () => {
    if (!cursor) return;
    const page = await api.products(category, cursor);
    setItems((prev) => [...prev, ...page.items]);
    setCursor(page.nextCursor);
  };

  return (
    <>
      <div className="filters">
        <a href="#/" className={!category ? 'active' : ''}>
          All
        </a>
        {categories.map((c) => (
          <a key={c.slug} href={`#/c/${c.slug}`} className={category === c.slug ? 'active' : ''}>
            {c.name}
          </a>
        ))}
      </div>
      <ul className="grid">
        {items.map((p) => (
          <li key={p.slug}>
            <a href={`#/product/${p.slug}`}>
              <img src={p.imageUrl} alt="" />
              <strong>{p.name}</strong>
              <span>
                from {money(p.fromPriceCents)}
                {!p.inStock && ' · sold out'}
              </span>
            </a>
          </li>
        ))}
      </ul>
      {cursor && <button onClick={() => void more()}>Load more</button>}
    </>
  );
}
