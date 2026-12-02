/**
 * @file src/services/mail.service.js
 * @description Harici E-Posta Servisi (Adapter Pattern: SMTP/Nodemailer + Güvenli Non-Blocking Fallback)
 * @author Rumeysa Aydın
 */

import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Çevresel değişkenlerden SMTP yapılandırmasını okur
 */
export function getSmtpConfig(overrides = {}) {
  const port = parseInt(String(overrides.port ?? process.env.SMTP_PORT ?? '587'), 10);
  return {
    host: overrides.host ?? process.env.SMTP_HOST ?? '',
    port: Number.isNaN(port) ? 587 : port,
    secure: overrides.secure ?? (process.env.SMTP_SECURE === 'true' || port === 465),
    user: overrides.user ?? process.env.SMTP_USER ?? '',
    pass: overrides.pass ?? process.env.SMTP_PASS ?? '',
    from: overrides.from ?? process.env.MAIL_FROM ?? 'CONNEXT Alumni <noreply@alumni.edu>'
  };
}

function buildMessageId(domain = 'alumni.edu') {
  const id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  return `<${id}@${domain}>`;
}

function normalizeRecipients(to) {
  return Array.isArray(to) ? to.join(', ') : String(to || '');
}

/**
 * Geliştirme, test ve SMTP bilgisi tanımlanmayan ortamlar için
 * bloklamayan (non-blocking) konsol/günlük tabanlı yedek adaptör (Fallback Adapter)
 */
export class ConsoleMailAdapter {
  constructor() {
    this.sentLog = [];
  }

  clearLog() {
    this.sentLog = [];
  }

  async sendMail({ to, subject, text, html, from }) {
    const cfg = getSmtpConfig();
    const recipient = normalizeRecipients(to);
    const result = {
      success: true,
      provider: 'console',
      messageId: buildMessageId('console.alumni.local'),
      fallback: true,
      to: recipient,
      from: from || cfg.from,
      subject: String(subject || '(Konu Yok)'),
      timestamp: new Date().toISOString()
    };

    this.sentLog.push({ ...result, text, html });

    if (process.env.NODE_ENV !== 'test') {
      console.info(
        `[MAIL SERVICE - FALLBACK] To: ${result.to} | Subject: "${result.subject}" | MessageID: ${result.messageId}`
      );
    }

    return result;
  }

  async sendWelcomeEmail({ to, fullName, role, department }) {
    const roleLabel = role === 'ALUMNI' ? 'Mezun' : role === 'ADMIN' ? 'Yönetici' : 'Öğrenci';
    return this.sendMail({
      to,
      subject: 'CONNEXT Mezun Takip Sistemine Hoş Geldiniz',
      text: `Merhaba ${fullName},\n\nİstanbul Üniversitesi CONNEXT Mezun Ağı'na ${roleLabel} (${department || 'Genel'}) olarak kaydınız başarıyla tamamlandı.`,
      html: `<p>Merhaba <strong>${fullName}</strong>,</p><p>İstanbul Üniversitesi CONNEXT Mezun Ağı'na <strong>${roleLabel}</strong> (${department || 'Genel'}) olarak kaydınız başarıyla tamamlandı.</p>`
    });
  }

  async sendRoleAssignedEmail({ to, fullName, oldRole, newRole, assignedBy }) {
    return this.sendMail({
      to,
      subject: 'CONNEXT Hesap Yetki Güncellemesi',
      text: `Merhaba ${fullName},\n\nHesap rolünüz ${oldRole ? `${oldRole} -> ` : ''}${newRole} olarak güncellendi.${assignedBy ? ` İşlemi gerçekleştiren: ${assignedBy}` : ''}`,
      html: `<p>Merhaba <strong>${fullName}</strong>,</p><p>Hesap rolünüz <strong>${oldRole ? `${oldRole} &rarr; ` : ''}${newRole}</strong> olarak güncellendi.</p>`
    });
  }

  async sendApplicationStatusEmail({ to, fullName, jobTitle, company, status }) {
    return this.sendMail({
      to,
      subject: `Başvuru Durumu Güncellendi: ${jobTitle} (${company})`,
      text: `Merhaba ${fullName},\n\n${company} - ${jobTitle} ilanı için başvurunuzun durumu "${status}" olarak güncellenmiştir.`,
      html: `<p>Merhaba <strong>${fullName}</strong>,</p><p><strong>${company} - ${jobTitle}</strong> ilanı için başvurunuzun durumu <strong>${status}</strong> olarak güncellenmiştir.</p>`
    });
  }

  async sendAnnouncementEmail({ to, title, category, summary }) {
    return this.sendMail({
      to,
      subject: `[CONNEXT Duyuru${category ? ` - ${category}` : ''}] ${title}`,
      text: `${title}\n\n${summary || 'Detayları görüntülemek için CONNEXT Duyurular sayfasını ziyaret edebilirsiniz.'}`,
      html: `<h3>${title}</h3><p>${summary || 'Detayları görüntülemek için CONNEXT Duyurular sayfasını ziyaret edebilirsiniz.'}</p>`
    });
  }
}

/**
 * Üretim ortamı için SMTP (Nodemailer uyumlu) E-posta Adaptörü.
 * Nodemailer kurulu değilse veya gönderim hata verirse uygulamayı çökertmeden ConsoleMailAdapter fallback'ine düşer.
 */
export class SmtpMailAdapter extends ConsoleMailAdapter {
  constructor(configOverrides = {}) {
    super();
    this.config = getSmtpConfig(configOverrides);
    this.transporter = null;
  }

  isConfigured() {
    return Boolean(this.config.host && this.config.user && this.config.pass);
  }

  async getTransporter() {
    if (this.transporter) return this.transporter;
    if (!this.isConfigured()) return null;

    try {
      const nodemailerModule = await import('nodemailer');
      const nodemailer = nodemailerModule.default || nodemailerModule;
      this.transporter = nodemailer.createTransport({
        host: this.config.host,
        port: this.config.port,
        secure: this.config.secure,
        auth: {
          user: this.config.user,
          pass: this.config.pass
        }
      });
      return this.transporter;
    } catch {
      return null;
    }
  }

  async sendMail({ to, subject, text, html, from }) {
    const recipient = normalizeRecipients(to);

    if (!this.isConfigured()) {
      return super.sendMail({ to, subject, text, html, from });
    }

    try {
      const transporter = await this.getTransporter();
      if (!transporter) {
        return super.sendMail({ to, subject, text, html, from });
      }

      const info = await transporter.sendMail({
        from: from || this.config.from,
        to: recipient,
        subject,
        text,
        html
      });

      const result = {
        success: true,
        provider: 'smtp',
        messageId: info.messageId || buildMessageId('smtp.alumni.edu'),
        fallback: false,
        to: recipient,
        from: from || this.config.from,
        subject: String(subject || '(Konu Yok)'),
        timestamp: new Date().toISOString()
      };

      this.sentLog.push(result);
      return result;
    } catch (error) {
      console.warn(`[MAIL SERVICE - SMTP FALLBACK] SMTP gönderimi başarısız (${error.message}), log fallback kullanılıyor.`);
      const fallbackResult = await super.sendMail({ to, subject, text, html, from });
      return {
        ...fallbackResult,
        error: error.message
      };
    }
  }
}

/**
 * Uygulama katmanının kullandığı birleşik MailService (IMailService Facade)
 */
export class MailService {
  constructor(adapter = null) {
    if (adapter) {
      this.adapter = adapter;
    } else {
      const cfg = getSmtpConfig();
      const hasSmtp = Boolean(cfg.host && cfg.user && cfg.pass) && process.env.NODE_ENV !== 'test';
      this.adapter = hasSmtp ? new SmtpMailAdapter(cfg) : new ConsoleMailAdapter();
    }
  }

  getProviderName() {
    return this.adapter instanceof SmtpMailAdapter && this.adapter.isConfigured() ? 'smtp' : 'console';
  }

  async sendMail(message) {
    try {
      return await this.adapter.sendMail(message);
    } catch (error) {
      // Non-blocking invariant: mail hatası ana iş akışını asla durdurmamalıdır
      console.warn('[MAIL SERVICE] Beklenmeyen e-posta hatası (yutuldu):', error.message);
      return {
        success: false,
        provider: this.getProviderName(),
        messageId: buildMessageId('error.alumni.local'),
        fallback: true,
        to: normalizeRecipients(message?.to),
        subject: String(message?.subject || ''),
        timestamp: new Date().toISOString(),
        error: error.message
      };
    }
  }

  sendWelcomeEmail(params) {
    return this.adapter.sendWelcomeEmail(params).catch((error) => {
      console.warn('[MAIL SERVICE] Hoş geldin e-postası atlandı:', error.message);
      return {
        success: false,
        provider: this.getProviderName(),
        messageId: buildMessageId('error.alumni.local'),
        fallback: true,
        to: params?.to || '',
        subject: 'CONNEXT Mezun Takip Sistemine Hoş Geldiniz',
        timestamp: new Date().toISOString(),
        error: error.message
      };
    });
  }

  sendRoleAssignedEmail(params) {
    return this.adapter.sendRoleAssignedEmail(params);
  }

  sendApplicationStatusEmail(params) {
    return this.adapter.sendApplicationStatusEmail(params);
  }

  sendAnnouncementEmail(params) {
    return this.adapter.sendAnnouncementEmail(params);
  }
}

/**
 * DomainEventBus olaylarını non-blocking olarak MailService'e bağlar
 */
export function registerMailEventHandlers(eventBus, service = mailService) {
  if (!eventBus || typeof eventBus.subscribe !== 'function') return;

  eventBus.subscribe('UserRegistered', (event) => {
    const payload = event?.payload || {};
    if (!payload.email) return;
    void service.sendWelcomeEmail({
      to: payload.email,
      fullName: payload.fullName || 'Kullanıcı',
      role: payload.role || 'STUDENT',
      department: payload.department
    });
  });

  eventBus.subscribe('RoleAssigned', (event) => {
    const payload = event?.payload || {};
    if (!payload.email || !payload.newRole) return;
    void service.sendRoleAssignedEmail({
      to: payload.email,
      fullName: payload.fullName || 'Kullanıcı',
      oldRole: payload.oldRole,
      newRole: payload.newRole,
      assignedBy: payload.assignedBy
    });
  });
}

export const mailService = new MailService();
export default mailService;
