/**
 * @file src/services/mail.service.js
 * @description Harici E-Posta Servisi (Mailtrap Resmi SDK + Mailtrap SMTP/Nodemailer + Non-Blocking Fallback)
 * @see https://docs.mailtrap.io/integrations
 * @author Rumeysa Aydın
 */

import crypto from 'crypto';
import dotenv from 'dotenv';
import { MailtrapClient } from 'mailtrap';
import nodemailer from 'nodemailer';

dotenv.config();

const DEFAULT_FROM = 'CONNEXT Alumni <hello@demomailtrap.co>';

function isTestEnvironment() {
  return (
    process.env.NODE_ENV === 'test' ||
    process.execArgv.includes('--test') ||
    process.argv.includes('--test') ||
    Boolean(process.env.NODE_TEST_CONTEXT) ||
    (Boolean(process.argv[1]) && /[\\/]test[\\/].+\.test\.[jt]s$/.test(process.argv[1]))
  );
}

/**
 * "CONNEXT Alumni <noreply@alumni.edu>" biçimindeki e-posta adresini { name, email } nesnesine dönüştürür
 */
export function parseAddress(input) {
  const raw = String(input || DEFAULT_FROM).trim();
  const match = raw.match(/^"?([^"<]+)"?\s*<([^>]+)>$/);
  if (match) {
    return {
      name: match[1].trim(),
      email: match[2].trim()
    };
  }
  return { email: raw };
}

/**
 * Çevresel değişkenlerden Mailtrap SDK yapılandırmasını okur
 */
export function getMailtrapConfig(overrides = {}) {
  const rawToken = String(
    overrides.token ??
      process.env.MAILTRAP_API_TOKEN ??
      process.env.MAILTRAP_TOKEN ??
      process.env.MAILTRAP_API_KEY ??
      ''
  ).trim();
  const token = /^<[^>]+>$/.test(rawToken) ? '' : rawToken;

  const rawSandboxId =
    overrides.sandboxId ??
    process.env.MAILTRAP_SANDBOX_ID ??
    process.env.MAILTRAP_TEST_INBOX_ID ??
    process.env.MAILTRAP_INBOX_ID;

  const parsedSandboxId = rawSandboxId !== undefined && rawSandboxId !== '' ? parseInt(String(rawSandboxId), 10) : undefined;
  const sandboxId = parsedSandboxId && !Number.isNaN(parsedSandboxId) ? parsedSandboxId : undefined;

  const sandboxFlag =
    overrides.sandbox ??
    (process.env.MAILTRAP_USE_SANDBOX !== undefined
      ? process.env.MAILTRAP_USE_SANDBOX === 'true'
      : process.env.MAILTRAP_SANDBOX !== undefined
        ? process.env.MAILTRAP_SANDBOX === 'true'
        : Boolean(sandboxId));

  return {
    token,
    sandbox: Boolean(sandboxFlag),
    sandboxId,
    from: overrides.from ?? process.env.MAIL_FROM ?? DEFAULT_FROM,
    category: overrides.category ?? process.env.MAILTRAP_CATEGORY ?? 'CONNEXT Alumni Notification'
  };
}

/**
 * Çevresel değişkenlerden SMTP (Mailtrap SMTP / Nodemailer) yapılandırmasını okur
 */
export function getSmtpConfig(overrides = {}) {
  const port = parseInt(String(overrides.port ?? process.env.SMTP_PORT ?? '2525'), 10);
  return {
    host: String(overrides.host ?? process.env.SMTP_HOST ?? '').trim(),
    port: Number.isNaN(port) ? 2525 : port,
    secure: overrides.secure ?? (process.env.SMTP_SECURE === 'true' || port === 465),
    user: String(overrides.user ?? process.env.SMTP_USER ?? '').trim(),
    pass: String(overrides.pass ?? process.env.SMTP_PASS ?? '').trim(),
    from: overrides.from ?? process.env.MAIL_FROM ?? DEFAULT_FROM
  };
}

function buildMessageId(domain = 'alumni.edu') {
  const id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  return `<${id}@${domain}>`;
}

function normalizeRecipients(to) {
  return Array.isArray(to) ? to.map((e) => String(e).trim()).filter(Boolean).join(', ') : String(to || '').trim();
}

function buildEmeraldEmailHtml({ eyebrow, title, bodyHtml, ctaLabel, ctaUrl, footerNote }) {
  const ctaBlock =
    ctaUrl && ctaLabel
      ? `<div style="margin:24px 0 8px;">
          <a href="${ctaUrl}" style="display:inline-block; background:#006B54; color:#FFFFFF; text-decoration:none; font-weight:700; font-size:14px; padding:12px 26px; border-radius:100px;">${ctaLabel}</a>
        </div>`
      : '';

  return `
  <div style="font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#F0FAF5; padding:28px 16px; color:#0C1F1A;">
    <div style="max-width:560px; margin:0 auto; background:#FFFFFF; border:1px solid #C6E6D8; border-radius:18px; overflow:hidden;">
      <div style="background:#006B54; color:#FFFFFF; padding:20px 24px;">
        <div style="font-size:11px; letter-spacing:1.2px; text-transform:uppercase; opacity:0.88; font-family:monospace;">${eyebrow}</div>
        <div style="font-size:20px; font-weight:700; margin-top:4px;">CONNEXT · İstanbul University Alumni Network</div>
      </div>
      <div style="padding:26px 24px;">
        <h2 style="margin:0 0 12px 0; font-size:19px; color:#0C1F1A;">${title}</h2>
        <div style="font-size:14px; line-height:1.65; color:#2B423C;">${bodyHtml}</div>
        ${ctaBlock}
        <hr style="border:none; border-top:1px solid #E2F1EA; margin:22px 0 14px;" />
        <p style="margin:0; font-size:12px; color:#4A615B;">${footerNote || 'Bu e-posta CONNEXT — İstanbul University Alumni Network tarafından otomatik gönderilmiştir.'}</p>
      </div>
    </div>
  </div>`.trim();
}

/**
 * Geliştirme, test ve yapılandırma yapılmayan ortamlar için
 * bloklamayan (non-blocking) konsol/günlük tabanlı yedek adaptör (Fallback Adapter)
 */
export class ConsoleMailAdapter {
  constructor() {
    this.sentLog = [];
  }

  clearLog() {
    this.sentLog = [];
  }

  async sendMail({ to, subject, text, html, from, category }) {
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
      category: category || 'Transactional',
      timestamp: new Date().toISOString()
    };

    this.sentLog.push({ ...result, text, html });

    if (!isTestEnvironment()) {
      console.info(
        `[MAIL SERVICE - FALLBACK] To: ${result.to} | Subject: "${result.subject}" | MessageID: ${result.messageId}`
      );
    }

    return result;
  }

  async sendWelcomeEmail(emailOrParams, fullNameArg, roleArg, departmentArg) {
    const params =
      typeof emailOrParams === 'object' && emailOrParams !== null
        ? emailOrParams
        : { to: emailOrParams, fullName: fullNameArg, role: roleArg, department: departmentArg };

    const { to, fullName = 'Değerli Üyemiz', role = 'STUDENT', department } = params;
    const normalizedRole = String(role).toUpperCase();
    const roleLabel =
      normalizedRole === 'ALUMNI' ? 'Mezun (ALUMNI)' : normalizedRole === 'ADMIN' ? 'Yönetici (ADMIN)' : 'Öğrenci (STUDENT)';
    const deptText = department ? ` (${department})` : '';
    const appUrl = String(
      process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5000'
    ).replace(/\/+$/, '');
    const loginUrl = `${appUrl}/login`;

    return this.sendMail({
      to,
      category: 'Welcome',
      subject: 'CONNEXT — İstanbul University Alumni Network’e Hoş Geldiniz',
      text: `Merhaba ${fullName},\n\nCONNEXT — İstanbul University Alumni Network platformuna ${roleLabel}${deptText} olarak kaydınız başarıyla tamamlandı.\n\nGiriş yapmak için: ${loginUrl}`,
      html: buildEmeraldEmailHtml({
        eyebrow: 'HESAP AKTİVASYONU',
        title: `Hoş Geldiniz, ${fullName}`,
        bodyHtml: `<p><strong>CONNEXT — İstanbul University Alumni Network</strong> platformuna <strong>${roleLabel}</strong>${deptText} rolü ile kaydınız başarıyla tamamlandı ve hesabınız aktif edildi.</p><p>Mezun rehberini inceleyebilir, kariyer ve staj ilanlarına erişebilir, duyuruları takip edebilirsiniz.</p>`,
        ctaLabel: 'Hesabınıza Giriş Yapın ↗',
        ctaUrl: loginUrl
      })
    });
  }

  async sendPasswordResetEmail(emailOrParams, fullNameArg, resetUrlArg) {
    const params =
      typeof emailOrParams === 'object' && emailOrParams !== null
        ? emailOrParams
        : { to: emailOrParams, fullName: fullNameArg, resetUrl: resetUrlArg };

    const { to, fullName = 'Kullanıcı', resetUrl } = params;

    return this.sendMail({
      to,
      category: 'PasswordReset',
      subject: 'CONNEXT Şifre Sıfırlama Talebi',
      text: `Merhaba ${fullName},\n\nCONNEXT hesabınız için şifre sıfırlama talebinde bulundunuz. Yeni şifrenizi belirlemek için aşağıdaki bağlantıya tıklayın (bu bağlantı 1 saat boyunca geçerlidir):\n\n${resetUrl}\n\nBu talebi siz oluşturmadıysanız bu e-postayı güvenle görmezden gelebilirsiniz.`,
      html: buildEmeraldEmailHtml({
        eyebrow: 'GÜVENLİK · ŞİFRE SIFIRLAMA',
        title: 'Şifrenizi Sıfırlayın',
        bodyHtml: `<p>Merhaba <strong>${fullName}</strong>,</p><p><strong>CONNEXT — İstanbul University Alumni Network</strong> hesabınız için bir şifre sıfırlama talebi aldık. Yeni şifrenizi belirlemek için aşağıdaki butona tıklayın:</p><p style="font-size:13px; color:#4A615B;">Bu bağlantı güvenlik nedeniyle yalnızca <strong>1 saat</strong> boyunca geçerlidir.</p><p style="font-size:12px; color:#4A615B; word-break:break-all;">Buton çalışmazsa bağlantıyı kopyalayın:<br/><a href="${resetUrl}" style="color:#006B54;">${resetUrl}</a></p>`,
        ctaLabel: 'Yeni Şifre Belirle →',
        ctaUrl: resetUrl,
        footerNote: 'Bu talebi siz oluşturmadıysanız şifreniz değiştirilmeyecektir; bu e-postayı görmezden gelebilirsiniz.'
      })
    });
  }

  async sendRoleAssignedEmail({ to, fullName, oldRole, newRole, assignedBy }) {
    return this.sendMail({
      to,
      category: 'RoleAssigned',
      subject: 'CONNEXT Hesap Yetki Güncellemesi',
      text: `Merhaba ${fullName},\n\nHesap rolünüz ${oldRole ? `${oldRole} -> ` : ''}${newRole} olarak güncellendi.${assignedBy ? ` İşlemi gerçekleştiren: ${assignedBy}` : ''}`,
      html: buildEmeraldEmailHtml({
        eyebrow: 'YETKİ GÜNCELLEMESİ',
        title: 'Hesap Rolünüz Güncellendi',
        bodyHtml: `<p>Merhaba <strong>${fullName}</strong>,</p><p>CONNEXT hesabınızın sistem rolü <strong>${oldRole ? `${oldRole} &rarr; ` : ''}${newRole}</strong> olarak güncellenmiştir.${assignedBy ? `<br/>İşlem kaynağı: <code>${assignedBy}</code>` : ''}</p>`
      })
    });
  }

  async sendApplicationStatusEmail({ to, fullName, jobTitle, company, status }) {
    return this.sendMail({
      to,
      category: 'ApplicationStatus',
      subject: `Başvuru Durumu Güncellendi: ${jobTitle} (${company})`,
      text: `Merhaba ${fullName},\n\n${company} - ${jobTitle} ilanı için başvurunuzun durumu "${status}" olarak güncellenmiştir.`,
      html: buildEmeraldEmailHtml({
        eyebrow: 'KARİYER BAŞVURUSU',
        title: 'Başvuru Durumu Güncellendi',
        bodyHtml: `<p>Merhaba <strong>${fullName}</strong>,</p><p><strong>${company}</strong> bünyesindeki <strong>${jobTitle}</strong> ilanına yaptığınız başvurunun güncel durumu: <strong>${status}</strong>.</p>`
      })
    });
  }

  async sendAnnouncementEmail({ to, title, category, summary }) {
    return this.sendMail({
      to,
      category: 'Announcement',
      subject: `[CONNEXT Duyuru${category ? ` - ${category}` : ''}] ${title}`,
      text: `${title}\n\n${summary || 'Detayları görüntülemek için CONNEXT Duyurular sayfasını ziyaret edebilirsiniz.'}`,
      html: buildEmeraldEmailHtml({
        eyebrow: `KURUMSAL DUYURU${category ? ` · ${category}` : ''}`,
        title,
        bodyHtml: `<p>${summary || 'Detayları görüntülemek için CONNEXT Duyurular sayfasını ziyaret edebilirsiniz.'}</p>`
      })
    });
  }
}

/**
 * Resmi Mailtrap Node.js SDK (`mailtrap`) kullanan API Adaptörü.
 * Hem Mailtrap Email Testing Sandbox hem de Live Email Sending API modlarını destekler.
 */
export class MailtrapApiAdapter extends ConsoleMailAdapter {
  constructor(configOverrides = {}, clientOverride = null) {
    super();
    this.config = getMailtrapConfig(configOverrides);
    this.client = clientOverride;
  }

  isConfigured() {
    if (this.client) return true;
    if (!this.config.token) return false;
    if (this.config.sandbox && !this.config.sandboxId) return false;
    return true;
  }

  getClient() {
    if (this.client) return this.client;
    if (!this.isConfigured()) return null;

    const clientConfig = {
      token: this.config.token
    };

    if (this.config.sandbox) {
      clientConfig.sandbox = true;
      clientConfig.testInboxId = this.config.sandboxId;
    }

    this.client = new MailtrapClient(clientConfig);
    return this.client;
  }

  async sendMail({ to, subject, text, html, from, category }) {
    const recipientStr = normalizeRecipients(to);
    const recipients = recipientStr
      .split(',')
      .map((email) => email.trim())
      .filter(Boolean)
      .map((email) => ({ email }));

    if (!this.isConfigured() || recipients.length === 0) {
      return super.sendMail({ to, subject, text, html, from, category });
    }

    try {
      const client = this.getClient();
      if (!client) {
        return super.sendMail({ to, subject, text, html, from, category });
      }

      const payload = {
        from: parseAddress(from || this.config.from),
        to: recipients,
        subject: String(subject || '(Konu Yok)'),
        ...(text ? { text } : {}),
        ...(html ? { html } : {}),
        ...(category || this.config.category ? { category: category || this.config.category } : {})
      };

      const response = await client.send(payload);
      const messageId =
        Array.isArray(response?.message_ids) && response.message_ids.length > 0
          ? response.message_ids[0]
          : buildMessageId('mailtrap.io');

      const result = {
        success: Boolean(response?.success ?? true),
        provider: 'mailtrap-api',
        messageId,
        fallback: false,
        sandbox: this.config.sandbox,
        to: recipientStr,
        from: from || this.config.from,
        subject: payload.subject,
        timestamp: new Date().toISOString()
      };

      this.sentLog.push(result);
      return result;
    } catch (error) {
      console.warn(`[MAILTRAP API FALLBACK] Mailtrap gönderimi başarısız (${error.message}), log fallback kullanılıyor.`);
      const fallbackResult = await super.sendMail({ to, subject, text, html, from, category });
      return {
        ...fallbackResult,
        error: error.message
      };
    }
  }
}

/**
 * Mailtrap SMTP (`sandbox.smtp.mailtrap.io` / `live.smtp.mailtrap.io`) ve genel SMTP sunucuları için
 * Nodemailer E-posta Adaptörü.
 */
export class SmtpMailAdapter extends ConsoleMailAdapter {
  constructor(configOverrides = {}, transporterOverride = null) {
    super();
    this.config = getSmtpConfig(configOverrides);
    this.transporter = transporterOverride;
  }

  isConfigured() {
    if (this.transporter) return true;
    return Boolean(this.config.host && this.config.user && this.config.pass);
  }

  getTransporter() {
    if (this.transporter) return this.transporter;
    if (!this.isConfigured()) return null;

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
  }

  async sendMail({ to, subject, text, html, from, category }) {
    const recipient = normalizeRecipients(to);

    if (!this.isConfigured() || !recipient) {
      return super.sendMail({ to, subject, text, html, from, category });
    }

    try {
      const transporter = this.getTransporter();
      if (!transporter) {
        return super.sendMail({ to, subject, text, html, from, category });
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
        messageId: info.messageId || buildMessageId('smtp.mailtrap.io'),
        fallback: false,
        to: recipient,
        from: from || this.config.from,
        subject: String(subject || '(Konu Yok)'),
        timestamp: new Date().toISOString()
      };

      this.sentLog.push(result);
      return result;
    } catch (error) {
      console.warn(`[MAILTRAP SMTP FALLBACK] SMTP gönderimi başarısız (${error.message}), log fallback kullanılıyor.`);
      const fallbackResult = await super.sendMail({ to, subject, text, html, from, category });
      return {
        ...fallbackResult,
        error: error.message
      };
    }
  }
}

/**
 * Uygulama katmanının kullandığı birleşik MailService (IMailService Facade)
 * Öncelik: Mailtrap API Token -> Mailtrap/Nodemailer SMTP -> ConsoleMailAdapter Fallback
 */
export class MailService {
  constructor(adapter = null) {
    if (adapter) {
      this.adapter = adapter;
    } else if (isTestEnvironment()) {
      this.adapter = new ConsoleMailAdapter();
    } else {
      const mailtrapCfg = getMailtrapConfig();
      const smtpCfg = getSmtpConfig();

      if (mailtrapCfg.token && (!mailtrapCfg.sandbox || mailtrapCfg.sandboxId)) {
        this.adapter = new MailtrapApiAdapter(mailtrapCfg);
      } else if (smtpCfg.host && smtpCfg.user && smtpCfg.pass) {
        this.adapter = new SmtpMailAdapter(smtpCfg);
      } else {
        this.adapter = new ConsoleMailAdapter();
      }
    }
  }

  getProviderName() {
    if (this.adapter instanceof MailtrapApiAdapter && this.adapter.isConfigured()) {
      return 'mailtrap-api';
    }
    if (this.adapter instanceof SmtpMailAdapter && this.adapter.isConfigured()) {
      return 'smtp';
    }
    return 'console';
  }

  async sendMail(message) {
    try {
      return await this.adapter.sendMail(message);
    } catch (error) {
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

  sendWelcomeEmail(emailOrParams, fullNameArg, roleArg, departmentArg) {
    const recipient =
      typeof emailOrParams === 'object' && emailOrParams !== null ? emailOrParams?.to || '' : emailOrParams || '';
    return this.adapter.sendWelcomeEmail(emailOrParams, fullNameArg, roleArg, departmentArg).catch((error) => {
      console.warn('[MAIL SERVICE] Hoş geldin e-postası atlandı:', error.message);
      return {
        success: false,
        provider: this.getProviderName(),
        messageId: buildMessageId('error.alumni.local'),
        fallback: true,
        to: recipient,
        subject: 'CONNEXT — İstanbul University Alumni Network’e Hoş Geldiniz',
        timestamp: new Date().toISOString(),
        error: error.message
      };
    });
  }

  sendPasswordResetEmail(emailOrParams, fullNameArg, resetUrlArg) {
    const recipient =
      typeof emailOrParams === 'object' && emailOrParams !== null ? emailOrParams?.to || '' : emailOrParams || '';
    return this.adapter.sendPasswordResetEmail(emailOrParams, fullNameArg, resetUrlArg).catch((error) => {
      console.warn('[MAIL SERVICE] Şifre sıfırlama e-postası atlandı:', error.message);
      return {
        success: false,
        provider: this.getProviderName(),
        messageId: buildMessageId('error.alumni.local'),
        fallback: true,
        to: recipient,
        subject: 'CONNEXT Şifre Sıfırlama Talebi',
        timestamp: new Date().toISOString(),
        error: error.message
      };
    });
  }

  sendRoleAssignedEmail(params) {
    return this.adapter.sendRoleAssignedEmail(params).catch((error) => {
      console.warn('[MAIL SERVICE] Rol değişikliği e-postası atlandı:', error.message);
      return {
        success: false,
        provider: this.getProviderName(),
        messageId: buildMessageId('error.alumni.local'),
        fallback: true,
        to: params?.to || '',
        subject: 'CONNEXT Hesap Yetki Güncellemesi',
        timestamp: new Date().toISOString(),
        error: error.message
      };
    });
  }

  sendApplicationStatusEmail(params) {
    return this.adapter.sendApplicationStatusEmail(params).catch((error) => {
      console.warn('[MAIL SERVICE] Başvuru durumu e-postası atlandı:', error.message);
      return {
        success: false,
        provider: this.getProviderName(),
        messageId: buildMessageId('error.alumni.local'),
        fallback: true,
        to: params?.to || '',
        subject: 'Başvuru Durumu Güncellendi',
        timestamp: new Date().toISOString(),
        error: error.message
      };
    });
  }

  sendAnnouncementEmail(params) {
    return this.adapter.sendAnnouncementEmail(params).catch((error) => {
      console.warn('[MAIL SERVICE] Duyuru e-postası atlandı:', error.message);
      return {
        success: false,
        provider: this.getProviderName(),
        messageId: buildMessageId('error.alumni.local'),
        fallback: true,
        to: normalizeRecipients(params?.to),
        subject: params?.title || 'Duyuru',
        timestamp: new Date().toISOString(),
        error: error.message
      };
    });
  }
}

const registeredBuses = new WeakSet();

/**
 * DomainEventBus olaylarını non-blocking olarak MailService'e bağlar (idempotent)
 */
export function registerMailEventHandlers(
  eventBus,
  service = mailService,
  options = { handleUserRegistered: true, handleRoleAssigned: true }
) {
  if (!eventBus || typeof eventBus.subscribe !== 'function') return;
  if (service === mailService && registeredBuses.has(eventBus)) return;
  if (service === mailService) registeredBuses.add(eventBus);

  if (options.handleUserRegistered !== false) {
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
  }

  if (options.handleRoleAssigned !== false) {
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
}

export const mailService = new MailService();
export default mailService;
