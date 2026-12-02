/**
 * @file src/services/mail.service.d.ts
 * @description IMailService arayüzü ve e-posta servis adaptörü TypeScript tanımları
 */

export interface MailMessage {
  to: string | string[];
  subject: string;
  text?: string;
  html?: string;
  from?: string;
}

export interface MailResult {
  success: boolean;
  provider: 'smtp' | 'console';
  messageId: string;
  fallback: boolean;
  to: string;
  subject: string;
  timestamp: string;
  error?: string;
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
  sendWelcomeEmail(params: {
    to: string;
    fullName: string;
    role: string;
    department?: string;
  }): Promise<MailResult>;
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
  sendWelcomeEmail(params: {
    to: string;
    fullName: string;
    role: string;
    department?: string;
  }): Promise<MailResult>;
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

export declare class SmtpMailAdapter implements IMailService {
  constructor(config?: Partial<SmtpConfig>);
  sendMail(message: MailMessage): Promise<MailResult>;
  sendWelcomeEmail(params: {
    to: string;
    fullName: string;
    role: string;
    department?: string;
  }): Promise<MailResult>;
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

export declare class MailService implements IMailService {
  constructor(adapter?: IMailService);
  getProviderName(): 'smtp' | 'console';
  sendMail(message: MailMessage): Promise<MailResult>;
  sendWelcomeEmail(params: {
    to: string;
    fullName: string;
    role: string;
    department?: string;
  }): Promise<MailResult>;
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

export declare function registerMailEventHandlers(eventBus: {
  subscribe: (eventType: string, handler: (event: any) => void) => void;
}): void;

export declare const mailService: MailService;
export default mailService;
