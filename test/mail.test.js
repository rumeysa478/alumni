/**
 * @file test/mail.test.js
 * @description Mailtrap SDK, Mailtrap SMTP (Nodemailer), Fallback & Entegrasyon Testleri
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { EventEmitter } from 'node:events';
import app from '../src/app.js';
import userModel from '../src/models/user.model.js';
import { generateAuthToken } from '../src/middleware/auth.middleware.js';
import {
  ConsoleMailAdapter,
  MailtrapApiAdapter,
  SmtpMailAdapter,
  MailService,
  parseAddress,
  registerMailEventHandlers
} from '../src/services/mail.service.js';

function startTestServer() {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test('parseAddress extracts display name and email address cleanly', () => {
  assert.deepEqual(parseAddress('CONNEXT Alumni <hello@demomailtrap.co>'), {
    name: 'CONNEXT Alumni',
    email: 'hello@demomailtrap.co'
  });
  assert.deepEqual(parseAddress('noreply@alumni.edu'), {
    email: 'noreply@alumni.edu'
  });
});

test('ConsoleMailAdapter logs welcome email safely without Mailtrap credentials', async () => {
  const adapter = new ConsoleMailAdapter();
  const result = await adapter.sendWelcomeEmail({
    to: 'mezun@alumni.edu',
    fullName: 'Rumeysa Aydın',
    role: 'ALUMNI',
    department: 'Yönetim Bilişim Sistemleri'
  });

  assert.equal(result.success, true);
  assert.equal(result.provider, 'console');
  assert.equal(result.fallback, true);
  assert.equal(result.to, 'mezun@alumni.edu');
  assert.match(result.subject, /Hoş Geldiniz/i);
  assert.equal(adapter.sentLog.length, 1);
});

test('MailtrapApiAdapter formats payload for MailtrapClient and returns mailtrap-api result', async () => {
  const capturedPayloads = [];
  const mockClient = {
    send: async (payload) => {
      capturedPayloads.push(payload);
      return { success: true, message_ids: ['mt-msg-001'] };
    }
  };

  const adapter = new MailtrapApiAdapter(
    {
      token: 'test-mailtrap-token',
      sandbox: true,
      sandboxId: 123456,
      from: 'CONNEXT Alumni <hello@demomailtrap.co>',
      category: 'Alumni Test'
    },
    mockClient
  );

  assert.equal(adapter.isConfigured(), true);

  const result = await adapter.sendWelcomeEmail({
    to: 'student@ogr.iu.edu.tr',
    fullName: 'Ayşe Yılmaz',
    role: 'STUDENT',
    department: 'Bilgisayar Mühendisliği'
  });

  assert.equal(result.success, true);
  assert.equal(result.provider, 'mailtrap-api');
  assert.equal(result.fallback, false);
  assert.equal(result.sandbox, true);
  assert.equal(result.messageId, 'mt-msg-001');
  assert.equal(capturedPayloads.length, 1);
  assert.deepEqual(capturedPayloads[0].from, {
    name: 'CONNEXT Alumni',
    email: 'hello@demomailtrap.co'
  });
  assert.deepEqual(capturedPayloads[0].to, [{ email: 'student@ogr.iu.edu.tr' }]);
  assert.match(capturedPayloads[0].html, /#006B54/);
});

test('MailtrapApiAdapter falls back cleanly when unconfigured or when Mailtrap API fails', async () => {
  const unconfigured = new MailtrapApiAdapter({ token: '', sandbox: true, sandboxId: undefined });
  assert.equal(unconfigured.isConfigured(), false);
  const res1 = await unconfigured.sendMail({ to: 'test@alumni.edu', subject: 'Fallback Check', text: 'Hi' });
  assert.equal(res1.provider, 'console');
  assert.equal(res1.fallback, true);

  const failingAdapter = new MailtrapApiAdapter(
    { token: 'tok', sandbox: false, from: 'CONNEXT <hello@demomailtrap.co>' },
    {
      send: async () => {
        throw new Error('Mailtrap API 401 Unauthorized');
      }
    }
  );
  const res2 = await failingAdapter.sendMail({ to: 'test@alumni.edu', subject: 'Failover', text: 'Body' });
  assert.equal(res2.success, true);
  assert.equal(res2.provider, 'console');
  assert.equal(res2.fallback, true);
  assert.equal(res2.error, 'Mailtrap API 401 Unauthorized');
});

test('SmtpMailAdapter sends via Nodemailer transporter and falls back cleanly when unconfigured', async () => {
  const unconfiguredSmtp = new SmtpMailAdapter({ host: '', user: '', pass: '' });
  assert.equal(unconfiguredSmtp.isConfigured(), false);
  const fallbackRes = await unconfiguredSmtp.sendRoleAssignedEmail({
    to: 'admin@alumni.edu',
    fullName: 'Admin Kullanıcı',
    oldRole: 'ALUMNI',
    newRole: 'ADMIN',
    assignedBy: 'CLI'
  });
  assert.equal(fallbackRes.provider, 'console');
  assert.equal(fallbackRes.fallback, true);

  const sentViaSmtp = [];
  const mockTransporter = {
    sendMail: async (mail) => {
      sentViaSmtp.push(mail);
      return { messageId: '<smtp-msg-99@sandbox.smtp.mailtrap.io>' };
    }
  };

  const smtpAdapter = new SmtpMailAdapter(
    {
      host: 'sandbox.smtp.mailtrap.io',
      port: 2525,
      user: 'mt-user',
      pass: 'mt-pass',
      from: 'CONNEXT <hello@demomailtrap.co>'
    },
    mockTransporter
  );
  const smtpRes = await smtpAdapter.sendApplicationStatusEmail({
    to: 'candidate@alumni.edu',
    fullName: 'Mehmet Demir',
    jobTitle: 'Backend Developer',
    company: 'Tech Corp',
    status: 'ACCEPTED'
  });

  assert.equal(smtpRes.success, true);
  assert.equal(smtpRes.provider, 'smtp');
  assert.equal(smtpRes.fallback, false);
  assert.equal(smtpRes.messageId, '<smtp-msg-99@sandbox.smtp.mailtrap.io>');
  assert.equal(sentViaSmtp.length, 1);
});

test('MailService swallows unexpected adapter exceptions so domain workflows remain non-blocking', async () => {
  const failingAdapter = {
    sendMail: async () => {
      throw new Error('Simulated Mailtrap timeout');
    },
    sendWelcomeEmail: async () => {
      throw new Error('Simulated Mailtrap timeout');
    }
  };

  const service = new MailService(failingAdapter);
  const res1 = await service.sendMail({ to: 'test@alumni.edu', subject: 'Test' });
  assert.equal(res1.success, false);
  assert.equal(res1.fallback, true);
  assert.equal(res1.error, 'Simulated Mailtrap timeout');

  const res2 = await service.sendWelcomeEmail({
    to: 'test@alumni.edu',
    fullName: 'Test User',
    role: 'STUDENT'
  });
  assert.equal(res2.success, false);
  assert.equal(res2.fallback, true);
});

test('registerMailEventHandlers triggers emails on UserRegistered and RoleAssigned domain events', async () => {
  const adapter = new ConsoleMailAdapter();
  const service = new MailService(adapter);
  const emitter = new EventEmitter();
  const mockEventBus = {
    subscribe: (eventType, handler) => emitter.on(eventType, handler),
    publish: (event) => emitter.emit(event.eventType, event)
  };

  registerMailEventHandlers(mockEventBus, service);

  mockEventBus.publish({
    eventType: 'UserRegistered',
    payload: {
      userId: 999,
      email: 'event.test@alumni.edu',
      fullName: 'Event Test',
      role: 'STUDENT',
      department: 'Bilgisayar Mühendisliği'
    }
  });

  mockEventBus.publish({
    eventType: 'RoleAssigned',
    payload: {
      userId: 999,
      email: 'role.test@alumni.edu',
      fullName: 'Role Test',
      oldRole: 'STUDENT',
      newRole: 'ALUMNI',
      assignedBy: 'admin@alumni.edu'
    }
  });

  await new Promise((resolve) => setTimeout(resolve, 10));

  assert.ok(adapter.sentLog.find((entry) => entry.to === 'event.test@alumni.edu'));
  assert.ok(adapter.sentLog.find((entry) => entry.to === 'role.test@alumni.edu'));
});

test('POST /api/admin/mail/test enforces ADMIN role and dispatches test email via MailService', async () => {
  userModel.reset();
  const { server, baseUrl } = await startTestServer();

  try {
    // 1. Unauthenticated -> 401
    const unauthRes = await fetch(`${baseUrl}/api/admin/mail/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: 'test@alumni.edu' })
    });
    assert.equal(unauthRes.status, 401);

    // 2. Non-admin (STUDENT) -> 403
    const studentToken = generateAuthToken({
      id: 2,
      email: 'student@alumni.edu',
      role: 'STUDENT'
    });
    const studentRes = await fetch(`${baseUrl}/api/admin/mail/test`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`
      },
      body: JSON.stringify({ to: 'test@alumni.edu' })
    });
    assert.equal(studentRes.status, 403);

    // 3. Authenticated ADMIN -> 200
    const adminUser = await userModel.create({
      first_name: 'Mail',
      last_name: 'Admin',
      email: 'mail.admin@alumni.edu',
      password: 'Password123!',
      role: 'ADMIN',
      department: 'Bilgi İşlem',
      graduation_year: 2020,
      is_active: true
    });
    const adminToken = generateAuthToken({
      id: adminUser.id,
      email: adminUser.email,
      role: 'ADMIN'
    });
    const adminRes = await fetch(`${baseUrl}/api/admin/mail/test`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        to: 'inbox@demomailtrap.co',
        subject: 'Mailtrap Test'
      })
    });
    assert.equal(adminRes.status, 200);
    const json = await adminRes.json();
    assert.equal(json.success, true);
    assert.equal(json.provider, 'console');
    assert.equal(json.fallback, true);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
