/**
 * @file test/admin.test.js
 * @description Admin Paneli ve Yönetici İşlemleri Test Paketi
 * @author Rumeysa Aydın
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.js';
import userModel from '../src/models/user.model.js';
import { generateAuthToken, AUTH_COOKIE_NAME } from '../src/middleware/auth.middleware.js';

let server;
let baseUrl;

let adminUser;
let studentUser;
let alumniUser;

let adminToken;
let studentToken;
let alumniToken;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const port = server.address().port;
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });

  // Test için birincil ADMIN kullanıcısı oluştur veya rolünü ADMIN yap
  let existingAdmin = await userModel.getByEmail('admin.test@alumni.edu');
  if (!existingAdmin) {
    adminUser = await userModel.create({
      email: 'admin.test@alumni.edu',
      password: 'Password123!',
      first_name: 'Sistem',
      last_name: 'Yöneticisi',
      role: 'ADMIN',
      department: 'Rektörlük',
      graduation_year: 2020,
      is_verified: true,
      is_active: true
    });
  } else {
    adminUser = await userModel.patch(existingAdmin.id, { role: 'ADMIN', is_active: true });
  }

  // STUDENT ve ALUMNI kullanıcılarını al veya oluştur
  studentUser = await userModel.getById(2);
  if (!studentUser) {
    studentUser = await userModel.create({
      email: 'student.test@alumni.edu',
      password: 'Password123!',
      first_name: 'Ahmet',
      last_name: 'Öğrenci',
      role: 'STUDENT',
      department: 'Bilgisayar Mühendisliği',
      graduation_year: 2026,
      is_verified: true,
      is_active: true
    });
  }

  alumniUser = await userModel.getById(1);
  if (!alumniUser) {
    alumniUser = await userModel.create({
      email: 'alumni.test@alumni.edu',
      password: 'Password123!',
      first_name: 'Rumeysa',
      last_name: 'Mezun',
      role: 'ALUMNI',
      department: 'Yönetim Bilişim Sistemleri',
      graduation_year: 2024,
      is_verified: true,
      is_active: true
    });
  }

  adminToken = generateAuthToken(adminUser);
  studentToken = generateAuthToken(studentUser);
  alumniToken = generateAuthToken(alumniUser);
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

// =========================================================================
// 1. GET /api/admin/stats - Özet İstatistikler ve Metrikler
// =========================================================================

test('GET /api/admin/stats rejects unauthenticated requests with 401', async () => {
  const res = await fetch(`${baseUrl}/api/admin/stats`);
  const data = await res.json();

  assert.equal(res.status, 401);
  assert.equal(data.success, false);
  assert.equal(data.error, 'Unauthorized');
  assert.equal(data.message, 'Oturum açmanız gerekiyor');
});

test('GET /api/admin/stats rejects non-admin users (STUDENT) with 403 Forbidden', async () => {
  const res = await fetch(`${baseUrl}/api/admin/stats`, {
    headers: { Authorization: `Bearer ${studentToken}` }
  });
  const data = await res.json();

  assert.equal(res.status, 403);
  assert.equal(data.success, false);
  assert.equal(data.error, 'Forbidden');
  assert.equal(data.message, 'Bu işlem için yetkiniz bulunmamaktadır');
});

test('GET /api/admin/stats rejects non-admin users (ALUMNI) with 403 Forbidden', async () => {
  const res = await fetch(`${baseUrl}/api/admin/stats`, {
    headers: { Authorization: `Bearer ${alumniToken}` }
  });
  const data = await res.json();

  assert.equal(res.status, 403);
  assert.equal(data.success, false);
  assert.equal(data.error, 'Forbidden');
  assert.equal(data.message, 'Bu işlem için yetkiniz bulunmamaktadır');
});

test('GET /api/admin/stats succeeds for ADMIN and returns accurate metrics', async () => {
  const res = await fetch(`${baseUrl}/api/admin/stats`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  const data = await res.json();

  assert.equal(res.status, 200);
  assert.equal(data.success, true);
  assert.ok(data.data.totalUsers >= 3, 'En az 3 kullanıcı bulunmalıdır');
  assert.ok(typeof data.data.roles === 'object');
  assert.ok(data.data.roles.ADMIN >= 1, 'En az 1 ADMIN bulunmalıdır');
  assert.ok(data.data.roles.STUDENT >= 1, 'En az 1 STUDENT bulunmalıdır');
  assert.ok(Array.isArray(data.data.departments), 'Departmanlar dizi olmalıdır');
  assert.ok(typeof data.data.activeCount === 'number');
});

// =========================================================================
// 2. GET /api/admin/users - Arama ve Filtreleme Destekli Kullanıcı Listesi
// =========================================================================

test('GET /api/admin/users rejects non-admin access with 403', async () => {
  const res = await fetch(`${baseUrl}/api/admin/users`, {
    headers: { Authorization: `Bearer ${studentToken}` }
  });
  assert.equal(res.status, 403);
});

test('GET /api/admin/users returns sanitized user list (no passwordHash)', async () => {
  const res = await fetch(`${baseUrl}/api/admin/users`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  const data = await res.json();

  assert.equal(res.status, 200);
  assert.equal(data.success, true);
  assert.ok(Array.isArray(data.users));
  assert.ok(data.users.length > 0);

  // Hassas şifre alanlarının dönerken filtrelendiğini teyit et
  data.users.forEach((u) => {
    assert.equal(u.password, undefined);
    assert.equal(u.passwordHash, undefined);
    assert.equal(u.password_hash, undefined);
  });
});

test('GET /api/admin/users filters correctly by role=STUDENT', async () => {
  const res = await fetch(`${baseUrl}/api/admin/users?role=STUDENT`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  const data = await res.json();

  assert.equal(res.status, 200);
  assert.ok(data.users.length > 0);
  data.users.forEach((u) => {
    assert.equal(u.role, 'STUDENT');
  });
});

test('GET /api/admin/users filters correctly by role=ALUMNI', async () => {
  const res = await fetch(`${baseUrl}/api/admin/users?role=ALUMNI`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  const data = await res.json();

  assert.equal(res.status, 200);
  assert.ok(data.users.length > 0);
  data.users.forEach((u) => {
    assert.equal(u.role, 'ALUMNI');
  });
});

test('GET /api/admin/users searches by query (name/email)', async () => {
  const res = await fetch(`${baseUrl}/api/admin/users?search=Yöneticisi`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  const data = await res.json();

  assert.equal(res.status, 200);
  assert.ok(data.users.length > 0);
  assert.ok(data.users.some((u) => u.email === 'admin.test@alumni.edu'));
});

// =========================================================================
// 3. PATCH /api/admin/users/:id - Profil Güncelleme ve Son Admin Koruma Değişmezi
// =========================================================================

test('PATCH /api/admin/users/:id updates user profile fields successfully', async () => {
  // Geçici kullanıcı oluştur
  const tempUser = await userModel.create({
    email: 'update.target@alumni.edu',
    password: 'Password123!',
    first_name: 'Eski',
    last_name: 'İsim',
    role: 'ALUMNI',
    department: 'Fizik',
    graduation_year: 2021
  });

  const res = await fetch(`${baseUrl}/api/admin/users/${tempUser.id}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      fullName: 'Yeni İsim',
      department: 'Kimya',
      currentCompany: 'Google',
      currentPosition: 'Software Engineer',
      linkedinUrl: 'https://linkedin.com/in/yeniprofil'
    })
  });
  const data = await res.json();

  assert.equal(res.status, 200);
  assert.equal(data.success, true);
  assert.equal(data.user.department, 'Kimya');
  assert.equal(data.user.currentCompany, 'Google');
  assert.equal(data.user.currentPosition, 'Software Engineer');

  // Temizle
  await userModel.delete(tempUser.id);
});

test('PATCH /api/admin/users/:id prevents demoting the last active ADMIN (Self-Demotion Safeguard)', async () => {
  // Eğer sistemde yalnızca 1 admin varsa, onu demote etmeye çalışalım
  const allUsers = await userModel.getAll();
  const admins = allUsers.filter((u) => u.role === 'ADMIN');

  // Tek admin durumunu garantiye almak için diğer adminleri geçici olarak ALUMNI yap
  const demotedBackups = [];
  for (const adm of admins) {
    if (adm.id !== adminUser.id) {
      demotedBackups.push({ id: adm.id, role: adm.role });
      await userModel.patch(adm.id, { role: 'ALUMNI' });
    }
  }

  // Son aktif adminin rolünü düşürmeyi dene
  const res = await fetch(`${baseUrl}/api/admin/users/${adminUser.id}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ role: 'STUDENT' })
  });
  const data = await res.json();

  assert.equal(res.status, 400);
  assert.equal(data.success, false);
  assert.ok(data.message.includes('en az 1 aktif yönetici bulunmalıdır'));

  // Rolleri eski haline getir
  for (const b of demotedBackups) {
    await userModel.patch(b.id, { role: b.role });
  }
});

// =========================================================================
// 4. DELETE /api/admin/users/:id - Hesap Silme & Güvenlik Değişmezleri
// =========================================================================

test('DELETE /api/admin/users/:id prevents self-deletion (Admin cannot delete self)', async () => {
  const res = await fetch(`${baseUrl}/api/admin/users/${adminUser.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  const data = await res.json();

  assert.equal(res.status, 400);
  assert.equal(data.success, false);
  assert.equal(data.message, 'Kendi yönetici hesabınızı silemezsiniz.');
});

test('DELETE /api/admin/users/:id successfully deletes a non-admin user account', async () => {
  // Silinecek geçici kullanıcı oluştur
  const tempUser = await userModel.create({
    email: 'to.delete@alumni.edu',
    password: 'Password123!',
    first_name: 'Silinecek',
    last_name: 'Hesap',
    role: 'STUDENT',
    department: 'Tarih',
    graduation_year: 2027
  });

  const res = await fetch(`${baseUrl}/api/admin/users/${tempUser.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  const data = await res.json();

  assert.equal(res.status, 200);
  assert.equal(data.success, true);
  assert.equal(data.message, 'Kullanıcı hesabı başarıyla silindi.');

  // Silindiğini teyit et
  const deleted = await userModel.getById(tempUser.id);
  assert.equal(deleted, null);
});

// =========================================================================
// 5. GET /admin - Web Arayüzü Yönlendirmeleri ve Yetkilendirme
// =========================================================================

test('GET /admin redirects unauthenticated guests to /login', async () => {
  const res = await fetch(`${baseUrl}/admin`, {
    redirect: 'manual'
  });

  assert.equal(res.status, 302);
  const location = res.headers.get('location');
  assert.ok(location.includes('/login'));
  assert.ok(location.includes('redirect=%2Fadmin'));
});

test('GET /admin redirects non-admin authenticated users to / with error', async () => {
  const res = await fetch(`${baseUrl}/admin`, {
    headers: { Cookie: `${AUTH_COOKIE_NAME}=${studentToken}` },
    redirect: 'manual'
  });

  assert.equal(res.status, 302);
  const location = res.headers.get('location');
  assert.ok(location.startsWith('/?error='));
});

test('GET /admin serves Admin Panel HTML page to authenticated ADMIN user', async () => {
  const res = await fetch(`${baseUrl}/admin`, {
    headers: {
      Cookie: `${AUTH_COOKIE_NAME}=${adminToken}`,
      Accept: 'text/html'
    }
  });

  assert.equal(res.status, 200);
  const html = await res.text();
  assert.ok(html.includes('Yönetici Kontrol Paneli') || html.includes('Admin Panel'));
  assert.ok(html.includes('id="usersTableBody"') || html.includes('Yönetici'));
});
