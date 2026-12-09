/**
 * @file test/registration.test.js
 * @description Doğrudan Aktif Hesap Kullanıcı Kayıt ve KVKK Uyumluluk Testleri
 * @author Rumeysa Aydın
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import app from '../src/app.js';
import domainEventBus from '../src/events/domainEvents.js';
import userModel from '../src/models/user.model.js';

let server;
let baseUrl;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const port = server.address().port;
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

// 1. KVKK Onay Kontrolü Testi (Strict Domain Invariant)
test('POST /api/auth/register rejects registration when kvkkAccepted is false (400 Bad Request)', async () => {
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Ahmet Demir',
      email: 'ahmet.demir@ogr.iu.edu.tr',
      password: 'password123',
      role: 'STUDENT',
      department: 'Bilgisayar Mühendisliği',
      graduationYear: 2027,
      kvkkAccepted: false // KVKK ihlali
    })
  });

  const data = await res.json();
  assert.equal(res.status, 400);
  assert.equal(data.success, false);
  assert.match(data.message, /KVKK/);
});

// 2. Eksik Alan Doğrulama Testi
test('POST /api/auth/register enforces required fields (email, password, fullName, department)', async () => {
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'invalid-email',
      password: '123', // < 6 karakter
      kvkkAccepted: true
    })
  });

  const data = await res.json();
  assert.equal(res.status, 400);
  assert.equal(data.success, false);
});

// 3. Şifre Tekrar Uyuşmazlığı Testi
test('POST /api/auth/register rejects password and confirmPassword mismatch (400 Bad Request)', async () => {
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Zeynep Kaya',
      email: 'zeynep.kaya@ogr.iu.edu.tr',
      password: 'Password123!',
      confirmPassword: 'DifferentPassword456!',
      role: 'STUDENT',
      department: 'Yazılım Mühendisliği',
      graduationYear: 2027,
      kvkkAccepted: true
    })
  });

  const data = await res.json();
  assert.equal(res.status, 400);
  assert.equal(data.success, false);
  assert.match(data.message, /şifreler/i);
});

// 4. Öğrenci İçin Dinamik Doğrulama Kuralı (Geçmiş Mezuniyet Yılı Reddedilir)
test('POST /api/auth/register enforces student expected graduation year >= current year', async () => {
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Deniz Can',
      email: 'deniz.can@ogr.iu.edu.tr',
      password: 'password123',
      role: 'STUDENT',
      department: 'Yazılım Mühendisliği',
      graduationYear: 2020, // Öğrenci için geçmiş yıl olamaz
      kvkkAccepted: true
    })
  });

  const data = await res.json();
  assert.equal(res.status, 400);
  assert.equal(data.success, false);
  assert.match(data.message, /beklenen mezuniyet yılı/i);
});

// 5. Mezun İçin Mezuniyet Yılı Sınırları Testi
test('POST /api/auth/register enforces alumni graduation year bounds', async () => {
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Eski Mezun',
      email: 'eski.mezun@alumni.iu.edu.tr',
      password: 'password123',
      role: 'ALUMNI',
      department: 'Hukuk',
      graduationYear: 1940, // < 1950
      kvkkAccepted: true
    })
  });

  const data = await res.json();
  assert.equal(res.status, 400);
  assert.equal(data.success, false);
  assert.match(data.message, /mezuniyet yılı/i);
});

// 6. Başarılı Öğrenci Kaydı (Doğrudan Aktif Hesap & Domain Event)
test('POST /api/auth/register successfully registers Student directly as active VERIFIED account and emits UserRegistered event', async () => {
  domainEventBus.clear();

  const payload = {
    fullName: 'Zehra Güneş',
    email: 'zehra.gunes@ogr.iu.edu.tr',
    password: 'securePassword123!',
    role: 'STUDENT',
    department: 'Yönetim Bilişim Sistemleri',
    graduationYear: 2027,
    studentNumber: '1301010099',
    kvkkAccepted: true
  };

  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const data = await res.json();
  assert.equal(res.status, 201);
  assert.equal(data.success, true);
  assert.equal(data.data.verificationStatus, 'VERIFIED');
  assert.equal(data.data.isVerified, true);
  assert.equal(data.data.isActive, true);
  assert.equal(data.data.role, 'STUDENT');
  assert.equal(data.data.kvkkAccepted, true);

  // Şifrenin bcrypt ile özetlendiğini teyit et
  const userInDb = await userModel.getById(data.data.id);
  assert.ok(userInDb.password.startsWith('$2'));
  const isMatch = await bcrypt.compare('securePassword123!', userInDb.password);
  assert.equal(isMatch, true);

  // UserRegistered Domain Event teyidi
  const events = domainEventBus.getEvents();
  const registeredEvent = events.find(e => e.eventType === 'UserRegistered' && e.payload.userId === data.data.id);
  assert.ok(registeredEvent, 'UserRegistered domain olayı EventBus üzerinden yayınlanmalı');
  assert.equal(registeredEvent.payload.verificationStatus, 'VERIFIED');
  assert.equal(registeredEvent.payload.isVerified, true);
});

// 7. Başarılı Mezun Kaydı ve Profil Entegrasyonu Testi
test('POST /api/auth/register successfully registers Alumni with company/position directly as active VERIFIED account', async () => {
  const payload = {
    fullName: 'Mehmet Ali Birand',
    email: 'mehmet.ali@alumni.iu.edu.tr',
    password: 'alumniPassword2026',
    role: 'ALUMNI',
    department: 'İletişim Fakültesi',
    graduationYear: 2021,
    currentCompany: 'Medya A.Ş.',
    currentPosition: 'Kıdemli Editör',
    linkedinUrl: 'https://linkedin.com/in/mehmetali',
    kvkkAccepted: true
  };

  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const data = await res.json();
  assert.equal(res.status, 201);
  assert.equal(data.success, true);
  assert.equal(data.data.role, 'ALUMNI');
  assert.equal(data.data.verificationStatus, 'VERIFIED');
  assert.equal(data.data.isVerified, true);
  assert.equal(data.data.isActive, true);
});

// 8. Mükerrer E-Posta Çakışma Testi (409 Conflict)
test('POST /api/auth/register rejects duplicate email with 409 Conflict', async () => {
  const payload = {
    fullName: 'Duplicate User',
    email: 'zehra.gunes@ogr.iu.edu.tr', // Önceki testte eklenen e-posta
    password: 'password123',
    role: 'STUDENT',
    department: 'Bilgisayar Mühendisliği',
    graduationYear: 2028,
    kvkkAccepted: true
  };

  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const data = await res.json();
  assert.equal(res.status, 409);
  assert.equal(data.success, false);
  assert.match(data.message, /zaten mevcut/i);
});

// 9. Web Görünümü Sayfa Yüklenme Testi
test('GET /register returns modern registration UI HTML and status 200', async () => {
  const res = await fetch(`${baseUrl}/register`);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /CONNEXT Kayıt Masası/i);
  assert.match(html, /KVKK/i);
  assert.match(html, /Öğrenci \(Student\)/i);
  assert.match(html, /Mezun \(Alumni\)/i);
});
