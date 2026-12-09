import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';
import { DevTokenVerifier } from '../src/auth/token-verifier.js';

describe('config', () => {
  it('refuses dev tokens in production', () => {
    expect(() => loadConfig({ NODE_ENV: 'production', AUTH_MODE: 'dev' })).toThrow(
      /refused in production/,
    );
  });

  it('needs the Cognito ids for cognito mode', () => {
    expect(() => loadConfig({ AUTH_MODE: 'cognito' })).toThrow(/pool and client ids/);
  });
});

describe('DevTokenVerifier', () => {
  const verifier = new DevTokenVerifier();

  it('returns the uuid after dev:', async () => {
    await expect(verifier.verify('dev:0b3f0f9e-5f4c-4c43-9a1e-1d1f0f0e0a01')).resolves.toBe(
      '0b3f0f9e-5f4c-4c43-9a1e-1d1f0f0e0a01',
    );
  });

  it('rejects anything else', async () => {
    await expect(verifier.verify('eyJhbGciOi.fake.jwt')).rejects.toThrow();
  });
});
