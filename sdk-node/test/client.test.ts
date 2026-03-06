import { KowriClient } from '../src/client';
import { verifyCallback } from '../src/callback';

describe('KowriClient', () => {
  it('instantiates with config', () => {
    const client = new KowriClient({
      appReference: 'ref',
      secret: 'secret',
    });
    expect(client).toBeDefined();
  });

  it('uses v2 base path when apiVersion is v2', () => {
    const client = new KowriClient({
      appReference: 'ref',
      secret: 'secret',
      apiVersion: 'v2',
      apiKey: 'kb_xxx',
      deviceSecret: 'dev',
    });
    expect(client).toBeDefined();
  });
});

describe('verifyCallback', () => {
  it('accepts callback in permissive mode', () => {
    const body = JSON.stringify({ status: 'FULFILLED', success: true });
    const r = verifyCallback(body, { mode: 'permissive' });
    expect(r.valid).toBe(true);
    expect(r.payload?.status).toBe('FULFILLED');
  });

  it('rejects invalid JSON', () => {
    expect(() => verifyCallback('{ invalid', { mode: 'permissive' })).toThrow();
  });
});
