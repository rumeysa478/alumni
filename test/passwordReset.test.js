/**
 * @file test/passwordReset.test.js
 * @description Kayıt Hoş Geldiniz E-postası ve Uçtan Uca Şifre Sıfırlama (Forgot/Reset Password) Testleri
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../src/app.js';
import userModel from '../src/models/user.model.js';
import mailService from '../src/services/mail.service.js';

function startTestServer() {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test('POST /api/auth/register triggers MailService.sendWelcomeEmail asynchronously and remains non-blocking on mail failure', async () => {
  userModel.reset();
  const { server, baseUrl } = await startTestServer();
  const originalSendWelcome = mailService.sendWelcomeEmail.bind(mailService);
  const sentCalls = [];

  try {
    // 1. Capture welcome email call
    mailService.sendWelcomeEmail = async (...args) => {
      sentCalls.push(args);
      return originalSendWelcome(...args);
    };

    const res1 = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Emre Kaya',
        email: 'emre.welcome@ogr.iu.edu.tr',
        password: 'Password123!',
        confirmPassword: 'Password123!',
        role: 'STUDENT',
        department: 'Bilgisayar Mühendisliği',
        graduationYear: 2028,
        kvkkAccepted: true
      })
    });

    assert.equal(res1.status, 201);
    await new Promise((resolve) => setTimeout(resolve, 15));
    assert.equal(sentCalls.length, 1);
    assert.equal(sentCalls[0][0], 'emre.welcome@ogr.iu.edu.tr');
    assert.equal(sentCalls[0][1], 'Emre Kaya');
    assert.equal(sentCalls[0][2], 'STUDENT');

    // 2. Non-blocking check: registration still returns 201 even if MailService rejects
    mailService.sendWelcomeEmail = async () => {
      throw new Error('Mailtrap temporary outage');
    };

    const res2 = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Deniz Aksoy',
        email: 'deniz.nonblock@alumni.iu.edu.tr',
        password: 'Password123!',
        confirmPassword: 'Password123!',
        role: 'ALUMNI',
        department: 'Yönetim Bilişim Sistemleri',
        graduationYear: 2023,
        kvkkAccepted: true
      })
    });

    assert.equal(res2.status, 201);
  } finally {
    mailService.sendWelcomeEmail = originalSendWelcome;
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Password reset full flow: forgot-password generates 1h token & emails link, reset-password updates hash and allows login', async () => {
  userModel.reset();
  const { server, baseUrl } = await startTestServer();
  const originalSendReset = mailService.sendPasswordResetEmail.bind(mailService);
  const resetEmails = [];

  try {
    mailService.sendPasswordResetEmail = async (...args) => {
      resetEmails.push(args);
      return originalSendReset(...args);
    };

    // Create a user to test reset
    await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Selin Demir',
        email: 'selin.reset@alumni.iu.edu.tr',
        password: 'OldPassword123!',
        confirmPassword: 'OldPassword123!',
        role: 'ALUMNI',
        department: 'Endüstri Mühendisliği',
        graduationYear: 2022,
        kvkkAccepted: true
      })
    });

    // 1. Non-existent email returns exact generic 200 OK (no enumeration)
    const unknownRes = await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'not.registered@alumni.iu.edu.tr' })
    });
    assert.equal(unknownRes.status, 200);
    const unknownData = await unknownRes.json();
    assert.equal(unknownData.success, true);
    assert.match(unknownData.message, /şifre sıfırlama bağlantısı gönderildi/i);
    assert.equal(resetEmails.length, 0);

    // 2. Existing user receives reset email with /reset-password?token=...
    const forgotRes = await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'selin.reset@alumni.iu.edu.tr' })
    });
    assert.equal(forgotRes.status, 200);
    const forgotData = await forgotRes.json();
    assert.equal(forgotData.message, unknownData.message);

    await new Promise((resolve) => setTimeout(resolve, 15));
    assert.equal(resetEmails.length, 1);
    const [toEmail, fullName, resetUrl] = resetEmails[0];
    assert.equal(toEmail, 'selin.reset@alumni.iu.edu.tr');
    assert.equal(fullName, 'Selin Demir');
    assert.match(resetUrl, /\/reset-password\?token=[a-f0-9]{64}/);

    const parsedToken = new URL(resetUrl).searchParams.get('token');
    assert.ok(parsedToken && parsedToken.length === 64);

    // Verify 1h expiry saved on user record
    const userRecord = await userModel.getByEmail('selin.reset@alumni.iu.edu.tr');
    assert.equal(userRecord.reset_password_token, parsedToken);
    assert.ok(new Date(userRecord.reset_password_expires).getTime() > Date.now() + 50 * 60 * 1000);

    // 3. Reject password shorter than 8 characters
    const shortRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: parsedToken, newPassword: '1234567' })
    });
    assert.equal(shortRes.status, 400);

    // 4. Reject invalid token
    const badTokenRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: 'invalid-token-value', newPassword: 'NewSecurePassword123!' })
    });
    assert.equal(badTokenRes.status, 400);

    // 5. Succeed with valid token
    const resetRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: parsedToken,
        newPassword: 'NewSecurePassword123!',
        confirmPassword: 'NewSecurePassword123!'
      })
    });
    assert.equal(resetRes.status, 200);

    // Verify token cleared
    const updatedUser = await userModel.getByEmail('selin.reset@alumni.iu.edu.tr');
    assert.equal(updatedUser.reset_password_token, null);
    assert.equal(updatedUser.reset_password_expires, null);

    // 6. Old password fails, new password succeeds on login
    const oldLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'selin.reset@alumni.iu.edu.tr', password: 'OldPassword123!' })
    });
    assert.equal(oldLoginRes.status, 401);

    const newLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'selin.reset@alumni.iu.edu.tr', password: 'NewSecurePassword123!' })
    });
    assert.equal(newLoginRes.status, 200);

    // 7. Reject expired token
    await userModel.patch(updatedUser.id, {
      reset_password_token: 'expired-token-123',
      reset_password_expires: new Date(Date.now() - 60 * 1000).toISOString()
    });
    const expiredRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: 'expired-token-123', newPassword: 'AnotherPassword123!' })
    });
    assert.equal(expiredRes.status, 400);
  } finally {
    mailService.sendPasswordResetEmail = originalSendReset;
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Forgot Password and Reset Password Emerald Glassmorphism UI pages render cleanly', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const loginHtml = await (await fetch(`${baseUrl}/login`, { headers: { Accept: 'text/html' } })).text();
    assert.ok(loginHtml.includes('/forgot-password'));
    assert.ok(loginHtml.includes('Şifremi Unuttum'));

    const forgotRes = await fetch(`${baseUrl}/forgot-password`, { headers: { Accept: 'text/html' } });
    assert.equal(forgotRes.status, 200);
    const forgotHtml = await forgotRes.text();
    assert.ok(forgotHtml.includes('forgotPasswordForm'));
    assert.ok(forgotHtml.includes('#006B54'));

    const resetRes = await fetch(`${baseUrl}/reset-password?token=sampletoken123`, { headers: { Accept: 'text/html' } });
    assert.equal(resetRes.status, 200);
    const resetHtml = await resetRes.text();
    assert.ok(resetHtml.includes('resetPasswordForm'));
    assert.ok(resetHtml.includes('sampletoken123'));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
