import { useEffect, useState, type ReactNode } from 'react';
import { accessToken, signIn, signOut } from './auth';
import { ProductPage } from './pages/ProductPage';
import { CatalogPage } from './pages/CatalogPage';
import { CartPage } from './pages/CartPage';
import { OrdersPage } from './pages/OrdersPage';

// Hash routes (#/product/slug) on purpose: the SPA needs no CloudFront error-page fallback, which
// would otherwise also rewrite the API's own 404s into index.html.
function useHash(): string {
  const [hash, setHash] = useState(window.location.hash || '#/');
  useEffect(() => {
    const onChange = () => setHash(window.location.hash || '#/');
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return hash;
}

export function App() {
  const hash = useHash();
  const signedIn = accessToken() !== null;
  const [, route = '', arg] = hash.split('/');

  let page: ReactNode;
  if (route === 'product' && arg)
    page = <ProductPage slug={decodeURIComponent(arg)} signedIn={signedIn} />;
  else if (route === 'cart') page = signedIn ? <CartPage /> : <SignInPrompt />;
  else if (route === 'orders') page = signedIn ? <OrdersPage /> : <SignInPrompt />;
  else page = <CatalogPage category={route === 'c' ? arg : undefined} />;

  return (
    <>
      <header>
        <a href="#/" className="brand">
          Dropzone
        </a>
        <nav>
          <a href="#/">Catalog</a>
          <a href="#/cart">Cart</a>
          <a href="#/orders">Orders</a>
          {signedIn ? (
            <button onClick={signOut}>Sign out</button>
          ) : (
            <button onClick={() => void signIn()}>Sign in</button>
          )}
        </nav>
      </header>
      <main>{page}</main>
    </>
  );
}

function SignInPrompt() {
  return (
    <p>
      <button onClick={() => void signIn()}>Sign in</button> to see your cart and orders.
    </p>
  );
}
