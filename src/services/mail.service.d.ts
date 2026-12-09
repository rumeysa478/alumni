/**
 * @file src/services/mail.service.d.ts
 * @description IMailService arayüzü ve Mailtrap / SMTP e-posta adaptörleri TypeScript tanımları
 */

export interface MailMessage {
  to: string | string[];
  subject: string;
  text?: string;
  html?: string;
  from?: string;
  category?: string;
}

export interface MailResult {
  success: boolean;
  provider: 'mailtrap-api' | 'smtp' | 'console';
  messageId: string;
  fallback: boolean;
  sandbox?: boolean;
  to: string;
  subject: string;
  timestamp: string;
  error?: string;
}

export interface MailtrapConfig {
  token: string;
  sandbox: boolean;
  sandboxId?: number;
  from: string;
  category: string;
}

export interface SmtpConfig {
  host?: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
  from: string;
}

/**
 * E-posta sağlayıcılarından bağımsız Soyut Mail Servisi Sözleşmesi (Adapter Pattern)
 */
export interface IMailService {
  sendMail(message: MailMessage): Promise<MailResult>;
  sendWelcomeEmail(
    emailOrParams:
      | string
      | {
          to: string;
          fullName: string;
          role: string;
          department?: string;
        },
    fullName?: string,
    role?: string,
    department?: string
  ): Promise<MailResult>;
  sendPasswordResetEmail(
    emailOrParams:
      | string
      | {
          to: string;
          fullName: string;
          resetUrl: string;
        },
    fullName?: string,
    resetUrl?: string
  ): Promise<MailResult>;
  sendRoleAssignedEmail(params: {
    to: string;
    fullName: string;
    oldRole?: string;
    newRole: string;
    assignedBy?: string;
  }): Promise<MailResult>;
  sendApplicationStatusEmail(params: {
    to: string;
    fullName: string;
    jobTitle: string;
    company: string;
    status: string;
  }): Promise<MailResult>;
  sendAnnouncementEmail(params: {
    to: string | string[];
    title: string;
    category?: string;
    summary?: string;
  }): Promise<MailResult>;
}

export declare class ConsoleMailAdapter implements IMailService {
  readonly sentLog: MailResult[];
  clearLog(): void;
  sendMail(message: MailMessage): Promise<MailResult>;
  sendWelcomeEmail(
    emailOrParams:
      | string
      | {
          to: string;
          fullName: string;
          role: string;
          department?: string;
        },
    fullName?: string,
    role?: string,
    department?: string
  ): Promise<MailResult>;
  sendPasswordResetEmail(
    emailOrParams:
      | string
      | {
          to: string;
          fullName: string;
          resetUrl: string;
        },
    fullName?: string,
    resetUrl?: string
  ): Promise<MailResult>;
  sendRoleAssignedEmail(params: {
    to: string;
    fullName: string;
    oldRole?: string;
    newRole: string;
    assignedBy?: string;
  }): Promise<MailResult>;
  sendApplicationStatusEmail(params: {
    to: string;
    fullName: string;
    jobTitle: string;
    company: string;
    status: string;
  }): Promise<MailResult>;
  sendAnnouncementEmail(params: {
    to: string | string[];
    title: string;
    category?: string;
    summary?: string;
  }): Promise<MailResult>;
}

export declare class MailtrapApiAdapter extends ConsoleMailAdapter {
  constructor(config?: Partial<MailtrapConfig>, clientOverride?: { send: (mail: any) => Promise<any> });
  isConfigured(): boolean;
  sendMail(message: MailMessage): Promise<MailResult>;
}

export declare class SmtpMailAdapter extends ConsoleMailAdapter {
  constructor(config?: Partial<SmtpConfig>, transporterOverride?: { sendMail: (mail: any) => Promise<any> });
  isConfigured(): boolean;
  sendMail(message: MailMessage): Promise<MailResult>;
}

export declare class MailService implements IMailService {
  constructor(adapter?: IMailService);
  getProviderName(): 'mailtrap-api' | 'smtp' | 'console';
  sendMail(message: MailMessage): Promise<MailResult>;
  sendWelcomeEmail(
    emailOrParams:
      | string
      | {
          to: string;
          fullName: string;
          role: string;
          department?: string;
        },
    fullName?: string,
    role?: string,
    department?: string
  ): Promise<MailResult>;
  sendPasswordResetEmail(
    emailOrParams:
      | string
      | {
          to: string;
          fullName: string;
          resetUrl: string;
        },
    fullName?: string,
    resetUrl?: string
  ): Promise<MailResult>;
  sendRoleAssignedEmail(params: {
    to: string;
    fullName: string;
    oldRole?: string;
    newRole: string;
    assignedBy?: string;
  }): Promise<MailResult>;
  sendApplicationStatusEmail(params: {
    to: string;
    fullName: string;
    jobTitle: string;
    company: string;
    status: string;
  }): Promise<MailResult>;
  sendAnnouncementEmail(params: {
    to: string | string[];
    title: string;
    category?: string;
    summary?: string;
  }): Promise<MailResult>;
}

export declare function getMailtrapConfig(overrides?: Partial<MailtrapConfig>): MailtrapConfig;
export declare function getSmtpConfig(overrides?: Partial<SmtpConfig>): SmtpConfig;
export declare function parseAddress(input?: string): { name?: string; email: string };
export declare function registerMailEventHandlers(
  eventBus: { subscribe: (eventType: string, handler: (event: any) => void) => void },
  service?: MailService,
  options?: { handleUserRegistered?: boolean; handleRoleAssigned?: boolean }
): void;

export declare const mailService: MailService;
export default mailService;
