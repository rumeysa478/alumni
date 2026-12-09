/**
 * @file test/rbac.test.js
 * @description Authentication and Role-Based Authorization (RBAC) Middleware Test Suite
 * @author Rumeysa Aydın
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import userModel from '../src/models/user.model.js';
import {
  authenticate,
  authorizeRoles,
  generateAuthToken,
  AUTH_COOKIE_NAME,
  JWT_SECRET
} from '../src/middleware/auth.middleware.js';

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

// 1. authenticate - Token Eksikliği (Missing Token -> 401 "Oturum açmanız gerekiyor")
test('authenticate rejects requests when token is missing with 401 "Oturum açmanız gerekiyor"', async () => {
  const res = await fetch(`${baseUrl}/api/auth/protected`);
  const data = await res.json();

  assert.equal(res.status, 401);
  assert.equal(data.success, false);
  assert.equal(data.error, 'Unauthorized');
  assert.equal(data.message, 'Oturum açmanız gerekiyor');
});

// 2. authenticate - Geçersiz veya Süresi Dolmuş Token (Invalid/Expired -> 401 "Geçersiz veya süresi dolmuş oturum")
test('authenticate rejects invalid token with 401 "Geçersiz veya süresi dolmuş oturum"', async () => {
  const res = await fetch(`${baseUrl}/api/auth/protected`, {
    headers: { 'Authorization': 'Bearer invalid.token.payload.signature' }
  });
  const data = await res.json();

  assert.equal(res.status, 401);
  assert.equal(data.success, false);
  assert.equal(data.error, 'Unauthorized');
  assert.equal(data.message, 'Geçersiz veya süresi dolmuş oturum');
});

test('authenticate rejects expired token with 401 "Geçersiz veya süresi dolmuş oturum"', async () => {
  const expiredToken = jwt.sign(
    { userId: 1, email: 'rumeysa.aydin@alumni.edu', role: 'ALUMNI' },
    JWT_SECRET,
    { expiresIn: '-1s' }
  );

  const res = await fetch(`${baseUrl}/api/auth/protected`, {
    headers: { 'Authorization': `Bearer ${expiredToken}` }
  });
  const data = await res.json();

  assert.equal(res.status, 401);
  assert.equal(data.success, false);
  assert.equal(data.message, 'Geçersiz veya süresi dolmuş oturum');
});

// 3. authenticate - Bearer Header ile Geçerli Kimlik Doğrulama & req.user Alanları
test('authenticate succeeds with valid Bearer token and attaches strongly typed req.user (id: string)', async () => {
  const alumniUser = await userModel.getById(1); // Rumeysa Aydın (ALUMNI)
  const token = generateAuthToken(alumniUser);

  const res = await fetch(`${baseUrl}/api/auth/protected`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const data = await res.json();

  assert.equal(res.status, 200);
  assert.equal(data.success, true);
  assert.equal(typeof data.user.id, 'string', 'req.user.id string tipinde olmalıdır');
  assert.equal(data.user.id, '1');
  assert.equal(data.user.email, alumniUser.email);
  assert.equal(data.user.role, 'ALUMNI');
});

// 4. authenticate - HTTP-Only Cookie ile Geçerli Kimlik Doğrulama
test('authenticate succeeds with valid HTTP-only cookie connext_token', async () => {
  const studentUser = await userModel.getById(2); // Ahmet Yılmaz (STUDENT)
  const token = generateAuthToken(studentUser);

  const res = await fetch(`${baseUrl}/api/auth/protected`, {
    headers: { 'Cookie': `${AUTH_COOKIE_NAME}=${token}` }
  });
  const data = await res.json();

  assert.equal(res.status, 200);
  assert.equal(data.success, true);
  assert.equal(data.user.id, '2');
  assert.equal(data.user.email, studentUser.email);
  assert.equal(data.user.role, 'STUDENT');
});

// 5. authenticate - Aktif Olmayan Kullanıcı Teyidi (isActive === false -> 401)
test('authenticate rejects inactive user with 401 "Geçersiz veya süresi dolmuş oturum"', async () => {
  // Geçici inaktif kullanıcı oluştur
  const inactiveUser = await userModel.create({
    email: 'inactive.user@alumni.edu',
    password: 'password123',
    first_name: 'Pasif',
    last_name: 'Kullanıcı',
    role: 'ALUMNI',
    is_active: false
  });

  const token = generateAuthToken(inactiveUser);
  const res = await fetch(`${baseUrl}/api/auth/protected`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const data = await res.json();

  assert.equal(res.status, 401);
  assert.equal(data.success, false);
  assert.equal(data.message, 'Geçersiz veya süresi dolmuş oturum');
});

// 6. authorizeRoles - ADMIN Rol Koruması (Admin Only)
test('authorizeRoles("ADMIN") blocks non-admin users with 403 "Bu işlem için yetkiniz bulunmamaktadır"', async () => {
  const studentUser = await userModel.getById(2); // STUDENT
  const studentToken = generateAuthToken(studentUser);

  const res = await fetch(`${baseUrl}/api/auth/admin-only`, {
    headers: { 'Authorization': `Bearer ${studentToken}` }
  });
  const data = await res.json();

  assert.equal(res.status, 403);
  assert.equal(data.success, false);
  assert.equal(data.error, 'Forbidden');
  assert.equal(data.message, 'Bu işlem için yetkiniz bulunmamaktadır');
});

test('authorizeRoles("ADMIN") allows ADMIN users with 200 OK', async () => {
  const adminUser = await userModel.getById(3); // Zeynep Kaya (ADMIN)
  const adminToken = generateAuthToken(adminUser);

  const res = await fetch(`${baseUrl}/api/auth/admin-only`, {
    headers: { 'Authorization': `Bearer ${adminToken}` }
  });
  const data = await res.json();

  assert.equal(res.status, 200);
  assert.equal(data.success, true);
  assert.equal(data.user.role, 'ADMIN');
  assert.match(data.message, /yönetici/i);
});

// 7. authorizeRoles - ALUMNI Rol Koruması (Alumni Only)
test('authorizeRoles("ALUMNI") blocks STUDENT users with 403 and allows ALUMNI users with 200', async () => {
  const studentUser = await userModel.getById(2); // STUDENT
  const studentToken = generateAuthToken(studentUser);

  const blockedRes = await fetch(`${baseUrl}/api/auth/alumni-only`, {
    headers: { 'Authorization': `Bearer ${studentToken}` }
  });
  assert.equal(blockedRes.status, 403);
  const blockedData = await blockedRes.json();
  assert.equal(blockedData.message, 'Bu işlem için yetkiniz bulunmamaktadır');

  const alumniUser = await userModel.getById(1); // ALUMNI
  const alumniToken = generateAuthToken(alumniUser);

  const allowedRes = await fetch(`${baseUrl}/api/auth/alumni-only`, {
    headers: { 'Authorization': `Bearer ${alumniToken}` }
  });
  assert.equal(allowedRes.status, 200);
  const allowedData = await allowedRes.json();
  assert.equal(allowedData.user.role, 'ALUMNI');
});

// 8. authorizeRoles - Çoklu Rol İzni: ALUMNI | ADMIN (Career Posters)
test('authorizeRoles("ALUMNI", "ADMIN") allows both ALUMNI and ADMIN, rejects STUDENT', async () => {
  const studentUser = await userModel.getById(2);
  const alumniUser = await userModel.getById(1);
  const adminUser = await userModel.getById(3);

  // 1. STUDENT denemesi -> 403
  const resStudent = await fetch(`${baseUrl}/api/auth/career-posters`, {
    headers: { 'Authorization': `Bearer ${generateAuthToken(studentUser)}` }
  });
  assert.equal(resStudent.status, 403);

  // 2. ALUMNI denemesi -> 200
  const resAlumni = await fetch(`${baseUrl}/api/auth/career-posters`, {
    headers: { 'Authorization': `Bearer ${generateAuthToken(alumniUser)}` }
  });
  assert.equal(resAlumni.status, 200);

  // 3. ADMIN denemesi -> 200
  const resAdmin = await fetch(`${baseUrl}/api/auth/career-posters`, {
    headers: { 'Authorization': `Bearer ${generateAuthToken(adminUser)}` }
  });
  assert.equal(resAdmin.status, 200);
});

// 9. authorizeRoles - Çoklu Rol İzni: STUDENT | ALUMNI (Applicants)
test('authorizeRoles("STUDENT", "ALUMNI") allows STUDENT and ALUMNI, rejects ADMIN', async () => {
  const studentUser = await userModel.getById(2);
  const alumniUser = await userModel.getById(1);
  const adminUser = await userModel.getById(3);

  // 1. STUDENT -> 200
  const resStudent = await fetch(`${baseUrl}/api/auth/applicants`, {
    headers: { 'Authorization': `Bearer ${generateAuthToken(studentUser)}` }
  });
  assert.equal(resStudent.status, 200);

  // 2. ALUMNI -> 200
  const resAlumni = await fetch(`${baseUrl}/api/auth/applicants`, {
    headers: { 'Authorization': `Bearer ${generateAuthToken(alumniUser)}` }
  });
  assert.equal(resAlumni.status, 200);

  // 3. ADMIN -> 403
  const resAdmin = await fetch(`${baseUrl}/api/auth/applicants`, {
    headers: { 'Authorization': `Bearer ${generateAuthToken(adminUser)}` }
  });
  assert.equal(resAdmin.status, 403);
  const adminData = await resAdmin.json();
  assert.equal(adminData.message, 'Bu işlem için yetkiniz bulunmamaktadır');
});
