import { CognitoJwtVerifier } from 'aws-jwt-verify';
import type { Config } from '../config.js';

export interface TokenVerifier {
  /** Returns the customer id (the token's sub) or throws. */
  verify(token: string): Promise<string>;
}

export const TOKEN_VERIFIER = Symbol('TOKEN_VERIFIER');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Local development and tests: "Bearer dev:<uuid>". Config refuses this mode in production.
export class DevTokenVerifier implements TokenVerifier {
  async verify(token: string): Promise<string> {
    const sub = token.startsWith('dev:') ? token.slice(4) : '';
    if (!UUID.test(sub)) throw new Error('not a dev token');
    return sub;
  }
}

// Cognito access tokens: signature against the pool's JWKS, issuer, expiry, token_use=access
// and the storefront's client id.
export class CognitoTokenVerifier implements TokenVerifier {
  private readonly verifier;

  constructor(userPoolId: string, clientId: string) {
    this.verifier = CognitoJwtVerifier.create({ userPoolId, clientId, tokenUse: 'access' });
  }

  async verify(token: string): Promise<string> {
    const payload = await this.verifier.verify(token);
    return payload.sub;
  }
}

export function tokenVerifierFor(config: Config): TokenVerifier {
  if (config.AUTH_MODE === 'cognito') {
    return new CognitoTokenVerifier(config.COGNITO_USER_POOL_ID!, config.COGNITO_CLIENT_ID!);
  }
  return new DevTokenVerifier();
}
