// Sign-in for the storefront. In AWS it is the Cognito managed login with the authorization code
// flow and PKCE; the SPA never sees a password. Locally (authMode "dev") it mints a dev token
// the API accepts only outside production.

export interface RuntimeConfig {
  authMode: 'cognito' | 'dev';
  cognitoDomain?: string; // https://<prefix>.auth.<region>.amazoncognito.com
  clientId?: string;
}

const TOKEN = 'dz.accessToken';
const VERIFIER = 'dz.pkceVerifier';

let config: RuntimeConfig = { authMode: 'dev' };

export async function loadRuntimeConfig(): Promise<void> {
  const res = await fetch('/config.json', { cache: 'no-store' });
  config = (await res.json()) as RuntimeConfig;
  await finishSignIn();
}

export function accessToken(): string | null {
  return sessionStorage.getItem(TOKEN);
}

const redirectUri = () => `${window.location.origin}/`;

function base64url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export async function signIn(): Promise<void> {
  if (config.authMode === 'dev') {
    sessionStorage.setItem(TOKEN, `dev:${crypto.randomUUID()}`);
    window.location.reload();
    return;
  }
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)));
  const challenge = base64url(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))),
  );
  sessionStorage.setItem(VERIFIER, verifier);
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: config.clientId!,
    redirect_uri: redirectUri(),
    scope: 'openid email',
    code_challenge_method: 'S256',
    code_challenge: challenge,
  });
  window.location.assign(`${config.cognitoDomain}/oauth2/authorize?${params}`);
}

export function signOut(): void {
  sessionStorage.removeItem(TOKEN);
  if (config.authMode === 'dev') {
    window.location.reload();
    return;
  }
  const params = new URLSearchParams({ client_id: config.clientId!, logout_uri: redirectUri() });
  window.location.assign(`${config.cognitoDomain}/logout?${params}`);
}

// Back from the managed login with ?code=...: trade it for tokens, then clean the URL.
async function finishSignIn(): Promise<void> {
  const code = new URLSearchParams(window.location.search).get('code');
  const verifier = sessionStorage.getItem(VERIFIER);
  if (!code || !verifier || config.authMode !== 'cognito') return;
  const res = await fetch(`${config.cognitoDomain}/oauth2/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: config.clientId!,
      code,
      redirect_uri: redirectUri(),
      code_verifier: verifier,
    }),
  });
  sessionStorage.removeItem(VERIFIER);
  if (res.ok) {
    const tokens = (await res.json()) as { access_token: string };
    sessionStorage.setItem(TOKEN, tokens.access_token);
  }
  window.history.replaceState(null, '', '/' + window.location.hash);
}
