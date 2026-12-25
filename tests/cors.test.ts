import { describe, test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { getCorsHeaders } from '../apps/web/lib/cors';

function requestWithOrigin(origin?: string): any {
  return {
    headers: {
      get: (name: string) => (name.toLowerCase() === 'origin' ? origin ?? null : null),
    },
  };
}

describe('getCorsHeaders', () => {
  const saved = {
    ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS,
    FRONTEND_URL: process.env.FRONTEND_URL,
  };

  beforeEach(() => {
    delete process.env.ALLOWED_ORIGINS;
    delete process.env.FRONTEND_URL;
  });

  afterEach(() => {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  test('tanpa konfigurasi dan tanpa Origin, izinkan semua', () => {
    const headers = getCorsHeaders(requestWithOrigin());
    assert.equal(headers['Access-Control-Allow-Origin'], '*');
  });

  test('tanpa konfigurasi, Origin permintaan dipantulkan', () => {
    const headers = getCorsHeaders(requestWithOrigin('https://frontend.example.com'));
    assert.equal(headers['Access-Control-Allow-Origin'], 'https://frontend.example.com');
  });

  test('ALLOWED_ORIGINS: origin yang terdaftar diizinkan', () => {
    process.env.ALLOWED_ORIGINS = 'https://a.example.com, https://b.example.com';
    const headers = getCorsHeaders(requestWithOrigin('https://b.example.com'));
    assert.equal(headers['Access-Control-Allow-Origin'], 'https://b.example.com');
  });

  test('ALLOWED_ORIGINS: origin asing tidak dipantulkan, jatuh ke origin pertama', () => {
    process.env.ALLOWED_ORIGINS = 'https://a.example.com,https://b.example.com';
    const headers = getCorsHeaders(requestWithOrigin('https://jahat.example.com'));
    assert.equal(headers['Access-Control-Allow-Origin'], 'https://a.example.com');
  });

  test('FRONTEND_URL dipakai bila ALLOWED_ORIGINS kosong', () => {
    process.env.FRONTEND_URL = 'https://frontend.example.com';
    const allowed = getCorsHeaders(requestWithOrigin('https://frontend.example.com'));
    assert.equal(allowed['Access-Control-Allow-Origin'], 'https://frontend.example.com');

    const foreign = getCorsHeaders(requestWithOrigin('https://jahat.example.com'));
    assert.equal(foreign['Access-Control-Allow-Origin'], 'https://frontend.example.com');
  });

  test('metode dan header yang diizinkan tetap', () => {
    const headers = getCorsHeaders(requestWithOrigin('https://a.example.com'));
    assert.equal(headers['Access-Control-Allow-Methods'], 'GET, POST, PUT, DELETE, OPTIONS');
    assert.equal(headers['Access-Control-Allow-Headers'], 'Content-Type, Authorization, x-api-key');
  });
});
