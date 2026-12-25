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

  test('origin lookalike jahat tidak dipantulkan', () => {
    process.env.ALLOWED_ORIGINS = 'https://a.example.com';
    for (const jahat of [
      'https://a.example.com.evil.com',
      'https://evil-a.example.com',
      'https://sub.a.example.com',
      'https://a.example.com@evil.com',
      'http://a.example.com',
      'https://a.example.com:8443',
      'https://a.example.com.',
    ]) {
      const headers = getCorsHeaders(requestWithOrigin(jahat));
      assert.equal(headers['Access-Control-Allow-Origin'], 'https://a.example.com', jahat);
      assert.notEqual(headers['Access-Control-Allow-Origin'], jahat, jahat);
    }
  });

  test('ALLOWED_ORIGINS menang atas FRONTEND_URL', () => {
    process.env.ALLOWED_ORIGINS = 'https://a.example.com';
    process.env.FRONTEND_URL = 'https://frontend.example.com';
    const dariAllowed = getCorsHeaders(requestWithOrigin('https://a.example.com'));
    assert.equal(dariAllowed['Access-Control-Allow-Origin'], 'https://a.example.com');
    // Origin dari FRONTEND_URL tidak ikut diizinkan saat ALLOWED_ORIGINS terisi.
    const dariFrontend = getCorsHeaders(requestWithOrigin('https://frontend.example.com'));
    assert.equal(dariFrontend['Access-Control-Allow-Origin'], 'https://a.example.com');
  });

  test('Vary Origin selalu ada supaya cache tidak mencampur origin', () => {
    assert.equal(getCorsHeaders(requestWithOrigin())['Vary'], 'Origin');
    assert.equal(getCorsHeaders(requestWithOrigin('https://a.example.com'))['Vary'], 'Origin');
    process.env.ALLOWED_ORIGINS = 'https://a.example.com';
    assert.equal(getCorsHeaders(requestWithOrigin('https://jahat.example.com'))['Vary'], 'Origin');
  });

  test('credentials tidak pernah diizinkan', () => {
    // Tanpa header ini browser tidak mengekspos respons ke permintaan
    // ber-credentials, termasuk saat origin dipantulkan tanpa konfigurasi.
    assert.equal(
      getCorsHeaders(requestWithOrigin('https://frontend.example.com'))['Access-Control-Allow-Credentials'],
      undefined,
    );
    process.env.ALLOWED_ORIGINS = 'https://a.example.com';
    assert.equal(
      getCorsHeaders(requestWithOrigin('https://a.example.com'))['Access-Control-Allow-Credentials'],
      undefined,
    );
    assert.equal(
      getCorsHeaders(requestWithOrigin())['Access-Control-Allow-Credentials'],
      undefined,
    );
  });

  test('metode dan header yang diizinkan tetap', () => {
    const headers = getCorsHeaders(requestWithOrigin('https://a.example.com'));
    assert.equal(headers['Access-Control-Allow-Methods'], 'GET, POST, PUT, DELETE, OPTIONS');
    assert.equal(headers['Access-Control-Allow-Headers'], 'Content-Type, Authorization, x-api-key');
  });
});
