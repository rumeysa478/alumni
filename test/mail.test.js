/**
 * @file test/mail.test.js
 * @description MailService (IMailService Adapter Pattern & Non-Blocking Fallback) Birim Testleri
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import {
  ConsoleMailAdapter,
  SmtpMailAdapter,
  MailService,
  registerMailEventHandlers
} from '../src/services/mail.service.js';

test('ConsoleMailAdapter logs welcome email safely without SMTP credentials', async () => {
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

test('SmtpMailAdapter falls back cleanly to ConsoleMailAdapter when SMTP config is absent', async () => {
  const smtpAdapter = new SmtpMailAdapter({ host: '', user: '', pass: '' });
  assert.equal(smtpAdapter.isConfigured(), false);

  const result = await smtpAdapter.sendRoleAssignedEmail({
    to: 'admin@alumni.edu',
    fullName: 'Admin Kullanıcı',
    oldRole: 'ALUMNI',
    newRole: 'ADMIN',
    assignedBy: 'CLI'
  });

  assert.equal(result.success, true);
  assert.equal(result.provider, 'console');
  assert.equal(result.fallback, true);
  assert.match(result.subject, /Yetki Güncellemesi/i);
});

test('MailService swallows unexpected adapter exceptions so domain workflows remain non-blocking', async () => {
  const failingAdapter = {
    sendMail: async () => {
      throw new Error('Simulated SMTP timeout');
    },
    sendWelcomeEmail: async () => {
      throw new Error('Simulated SMTP timeout');
    }
  };

  const service = new MailService(failingAdapter);
  const res1 = await service.sendMail({ to: 'test@alumni.edu', subject: 'Test' });
  assert.equal(res1.success, false);
  assert.equal(res1.fallback, true);
  assert.equal(res1.error, 'Simulated SMTP timeout');

  const res2 = await service.sendWelcomeEmail({
    to: 'test@alumni.edu',
    fullName: 'Test User',
    role: 'STUDENT'
  });
  assert.equal(res2.success, false);
  assert.equal(res2.fallback, true);
});

test('registerMailEventHandlers triggers welcome email on UserRegistered domain event', async () => {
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

  // Microtask queue flush for async fire-and-forget listener
  await new Promise((resolve) => setTimeout(resolve, 10));

  const matched = adapter.sentLog.find((entry) => entry.to === 'event.test@alumni.edu');
  assert.ok(matched, 'Welcome email should be recorded by ConsoleMailAdapter');
  assert.equal(matched.fallback, true);
});
