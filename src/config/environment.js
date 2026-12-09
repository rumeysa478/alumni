import dotenv from 'dotenv';

dotenv.config();

const resolvedPort = parseInt(process.env.PORT || '5000', 10);
const hasExplicitPostgresConfig = Boolean(process.env.DATABASE_URL || process.env.DB_HOST);

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: resolvedPort,
  appUrl: String(
    process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || `http://localhost:${resolvedPort}`
  ).replace(/\/+$/, ''),
  useLocalStorage:
    process.env.USE_LOCAL_STORAGE === 'true' ||
    process.env.LOCAL_STORAGE === 'true' ||
    (process.env.NODE_ENV === 'production' && !hasExplicitPostgresConfig),
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    name: process.env.DB_NAME || 'alumni_db',
    url: process.env.DATABASE_URL,
    ssl:
      process.env.DB_SSL === 'true' ||
      Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.includes('render.com'))
  },
  jwt: {
    secret: process.env.JWT_SECRET || process.env.SESSION_SECRET || 'default_jwt_secret',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  },
  mail: {
    mailtrapToken:
      process.env.MAILTRAP_API_TOKEN || process.env.MAILTRAP_TOKEN || process.env.MAILTRAP_API_KEY || '',
    mailtrapSandbox: process.env.MAILTRAP_USE_SANDBOX === 'true' || process.env.MAILTRAP_SANDBOX === 'true',
    mailtrapSandboxId:
      process.env.MAILTRAP_INBOX_ID || process.env.MAILTRAP_SANDBOX_ID || process.env.MAILTRAP_TEST_INBOX_ID || '',
    mailtrapCategory: process.env.MAILTRAP_CATEGORY || 'CONNEXT Alumni Notification',
    host: process.env.SMTP_HOST || '',
    port: parseInt(process.env.SMTP_PORT || '2525', 10),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM || 'CONNEXT Alumni <hello@demomailtrap.co>'
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || ''
  }
};
