/**
 * @file test/auth.test.js
 * @description Kullanıcı Girişi (Login), Çıkışı (Logout), Oturum Teyidi (Me) ve Rota Koruması Testleri
 * @author Rumeysa Aydın
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import app from '../src/app.js';
import userModel from '../src/models/user.model.js';
import { AUTH_COOKIE_NAME, generateAuthToken } from '../src/middleware/auth.middleware.js';

let server;
let baseUrl;

// Test kullanıcısı oluştur
const TEST_USER = {
  fullName: 'Selim Tekin',
  email: 'selim.tekin@alumni.iu.edu.tr',
  password: 'Password123!',
  role: 'ALUMNI',
  department: 'Endüstri Mühendisliği',
  graduationYear: 2023,
  kvkkAccepted: true
};

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const port = server.address().port;
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });

  // Test kullanıcısını sisteme kaydet
  await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(TEST_USER)
  });
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

// 1. Eksik Giriş Alanları Testi (400 Bad Request)
test('POST /api/auth/login rejects request when email or password is missing (400 Bad Request)', async () => {
  const res1 = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'selim.tekin@alumni.iu.edu.tr' }) // missing password
  });
  const data1 = await res1.json();
  assert.equal(res1.status, 400);
  assert.equal(data1.success, false);
  assert.match(data1.message, /zorunludur/i);

  const res2 = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'Password123!' }) // missing email
  });
  assert.equal(res2.status, 400);
});

// 2. Olmayan Kullanıcı Testi (401 Generic Hata - User Enumeration Koruması)
test('POST /api/auth/login returns generic 401 for non-existent user email', async () => {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'nonexistent.user.xyz@alumni.edu',
      password: 'SomeRandomPassword!'
    })
  });

  const data = await res.json();
  assert.equal(res.status, 401);
  assert.equal(data.success, false);
  assert.equal(data.message, 'E-posta veya şifre hatalı.');
});

// 3. Hatalı Şifre Testi (401 Generic Hata)
test('POST /api/auth/login returns generic 401 for wrong password', async () => {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: TEST_USER.email,
      password: 'WrongPassword999!'
    })
  });

  const data = await res.json();
  assert.equal(res.status, 401);
  assert.equal(data.success, false);
  assert.equal(data.message, 'E-posta veya şifre hatalı.');
});

// 4. Başarılı Giriş Testi (JWT Token, HTTP-Only Cookie ve Sanitized User Profile)
test('POST /api/auth/login successfully logs in, returns token & sanitized user, and sets HTTP-only cookie', async () => {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: TEST_USER.email,
      password: TEST_USER.password
    })
  });

  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.success, true);
  assert.ok(data.token, 'Token dönebilmeli');
  assert.equal(data.user.email, TEST_USER.email);
  assert.equal(data.user.fullName, TEST_USER.fullName);
  assert.equal(data.user.role, TEST_USER.role);
  assert.equal(data.user.department, TEST_USER.department);
  assert.equal(data.user.password, undefined, 'Güvenlik: password alanı sanitize edilmelidir');
  assert.equal(data.user.passwordHash, undefined, 'Güvenlik: passwordHash sanitize edilmelidir');

  // Set-Cookie Header kontrolü
  const rawCookie = res.headers.get('set-cookie');
  assert.ok(rawCookie, 'Set-Cookie başlığı bulunmalıdır');
  assert.match(rawCookie, new RegExp(AUTH_COOKIE_NAME));
  assert.match(rawCookie, /HttpOnly/i, 'Cookie HttpOnly işaretli olmalıdır');
});

// 5. Beni Hatırla (Remember Me) ile Giriş Testi
test('POST /api/auth/login supports rememberMe=true', async () => {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: TEST_USER.email,
      password: TEST_USER.password,
      rememberMe: true
    })
  });

  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.success, true);
  assert.ok(data.token);
});

// 6. GET /api/auth/me Yetkisiz Erişim (401 Unauthorized)
test('GET /api/auth/me returns 401 when unauthenticated', async () => {
  const res = await fetch(`${baseUrl}/api/auth/me`);
  const data = await res.json();
  assert.equal(res.status, 401);
  assert.equal(data.success, false);
});

// 7. GET /api/auth/me Yetkili Erişim (Bearer Token & Cookie Desteği)
test('GET /api/auth/me returns current user profile when valid token provided', async () => {
  // Önce login olup token alalım
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: TEST_USER.email,
      password: TEST_USER.password
    })
  });
  const loginData = await loginRes.json();
  const token = loginData.token;

  // 1. Bearer Token ile sorgu
  const meRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const meData = await meRes.json();
  assert.equal(meRes.status, 200);
  assert.equal(meData.success, true);
  assert.equal(meData.user.email, TEST_USER.email);
  assert.equal(meData.user.role, 'ALUMNI');

  // 2. Cookie ile sorgu
  const cookieRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { 'Cookie': `${AUTH_COOKIE_NAME}=${token}` }
  });
  const cookieData = await cookieRes.json();
  assert.equal(cookieRes.status, 200);
  assert.equal(cookieData.user.email, TEST_USER.email);
});

// 8. Korumalı Rota Testi (Route Protection Guard: requireAuth)
test('Protected route requires authentication and allows access with valid token', async () => {
  // Yetkisiz istek
  const unauthRes = await fetch(`${baseUrl}/api/auth/protected`);
  assert.equal(unauthRes.status, 401);

  // Yetkili istek
  const user = await userModel.getByEmail(TEST_USER.email);
  const token = generateAuthToken(user);
  const authRes = await fetch(`${baseUrl}/api/auth/protected`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const authData = await authRes.json();
  assert.equal(authRes.status, 200);
  assert.equal(authData.success, true);
  assert.equal(authData.user.email, TEST_USER.email);
});

// 9. POST /api/auth/logout Çıkış Testi
test('POST /api/auth/logout clears auth cookie and returns 200 OK', async () => {
  const res = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST'
  });

  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.success, true);
  assert.match(data.message, /kapatıldı/i);

  const cookieHeader = res.headers.get('set-cookie');
  assert.ok(cookieHeader, 'Çıkışta cookie silme başlığı gönderilmelidir');
  assert.match(cookieHeader, new RegExp(`${AUTH_COOKIE_NAME}=;`));
});

// 10. Web Giriş Sayfası (GET /login) Render Testi
test('GET /login returns modern login UI HTML and status 200', async () => {
  const res = await fetch(`${baseUrl}/login`);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /CONNEXT Giriş Paneli/i);
  assert.match(html, /E-Posta Adresi/i);
  assert.match(html, /Şifre/i);
  assert.match(html, /Beni Hatırla/i);
  assert.match(html, /Hemen Kayıt Olun/i);
});

// 11. Web Çıkış Rotası (GET /logout) 302 Yönlendirme Testi
test('GET /logout clears cookie and redirects to /login', async () => {
  const res = await fetch(`${baseUrl}/logout`, {
    redirect: 'manual' // Yönlendirmeyi takip etmeden 302 kodunu yakala
  });

  assert.equal(res.status, 302);
  const location = res.headers.get('location');
  assert.match(location, /\/login/);
});
