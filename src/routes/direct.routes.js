/**
 * @file src/routes/direct.routes.js
 * @description Doğrudan ve Genel Rotalar (Direct Routes: /, /about, /hello, /sum, /health)
 * @author Rumeysa Aydın
 */

import { Router } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { AUTH_COOKIE_NAME, authenticate } from '../middleware/auth.middleware.js';
import userModel from '../models/user.model.js';
import alumniProfileModel from '../models/alumniProfile.model.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../..');

const directRouter = Router();

/**
 * GET / - Ana Sayfa
 */
directRouter.get('/', (req, res) => {
  if (req.accepts('html')) {
    return res.sendFile(path.join(rootDir, 'public', 'index.html'));
  }
  res.status(200).json({
    message: 'Alumni Tracking System API is running',
    version: '1.0.0',
    developer: 'Rumeysa Aydın',
    pages: {
      users: '/users',
      announcements: '/announcements',
      jobs: '/jobs',
      applications: '/applications',
      events: '/events'
    },
    apiDocs: '/api/swagger',
    healthCheck: '/api/health'
  });
});

/**
 * GET /about - Proje Hakkında Sayfası
 */
directRouter.get('/about', (req, res) => {
  res.sendFile(path.join(rootDir, 'public', 'about.html'));
});

/**
 * GET /register & GET /auth/register - Kullanıcı Kayıt Sayfası (Full-Stack Registration UI)
 */
directRouter.get(['/register', '/auth/register'], (req, res) => {
  if (req.accepts('html')) {
    return res.render('auth/register', {
      title: 'Kayıt Ol | CONNEXT Alumni Kayıt Masası',
      successMessage: req.query.success || null,
      errorMessage: req.query.error || null,
      role: req.query.role || 'STUDENT'
    });
  }
  res.status(200).json({
    message: 'User Registration Portal',
    registerApi: 'POST /api/auth/register'
  });
});

/**
 * GET /login & GET /auth/login - Kullanıcı Giriş Sayfası (Full-Stack Login UI)
 */
directRouter.get(['/login', '/auth/login'], (req, res) => {
  if (req.accepts('html')) {
    return res.render('auth/login', {
      title: 'Giriş Yap | CONNEXT',
      successMessage: req.query.success || null,
      errorMessage: req.query.error || null,
      redirectUrl: req.query.redirect || '/users'
    });
  }
  res.status(200).json({
    message: 'User Login Portal',
    loginApi: 'POST /api/auth/login'
  });
});

/**
 * GET /logout - Web Oturum Kapatma ve Yönlendirme
 */
directRouter.get('/logout', (req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production'
  });
  const message = encodeURIComponent('Başarıyla çıkış yapıldı.');
  res.redirect(`/login?success=${message}`);
});

/**
 * GET /forgot-password - Şifremi Unuttum Sayfası
 */
directRouter.get('/forgot-password', (req, res) => {
  if (req.accepts('html')) {
    return res.render('auth/forgot-password', {
      title: 'Şifremi Unuttum | CONNEXT',
      successMessage: req.query.success || null,
      errorMessage: req.query.error || null
    });
  }
  res.status(200).json({
    message: 'Forgot Password Portal',
    forgotPasswordApi: 'POST /api/auth/forgot-password'
  });
});

/**
 * GET /reset-password - Yeni Şifre Belirleme Sayfası
 */
directRouter.get('/reset-password', (req, res) => {
  if (req.accepts('html')) {
    return res.render('auth/reset-password', {
      title: 'Şifre Sıfırla | CONNEXT',
      token: req.query.token || '',
      successMessage: req.query.success || null,
      errorMessage: req.query.error || null
    });
  }
  res.status(200).json({
    message: 'Reset Password Portal',
    resetPasswordApi: 'POST /api/auth/reset-password'
  });
});

/**
 * GET /profile - Giriş Yapmış Kullanıcının Profil & Varsayılan CV (PDF) Sayfası
 */
directRouter.get('/profile', authenticate, async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId;
    const user = await userModel.getById(userId);
    if (!user) {
      return res.redirect('/login?error=' + encodeURIComponent('Kullanıcı kaydı bulunamadı.'));
    }

    const profile = await alumniProfileModel.getByUserId(userId).catch(() => null);
    return res.render('profile/index', {
      title: 'Profilim & CV Yönetimi | CONNEXT',
      user,
      profile,
      currentUser: req.user,
      successMessage: req.query.success || null,
      errorMessage: req.query.error || null
    });
  } catch (error) {
    console.error('Profil sayfası render hatası:', error);
    return res.status(500).render('error', {
      title: 'Hata',
      message: 'Profil sayfası yüklenirken bir hata oluştu.'
    });
  }
});

/**
 * GET /admin - Yönetici Paneli Arayüzü (Admin Panel UI)
 * Rol Koruması: Sadece role === 'ADMIN' erişebilir.
 * Yetkisiz kullanıcıları /login veya / sayfasına yönlendirir.
 */
directRouter.get('/admin', (req, res) => {
  // 1. Giriş yapılmamışsa -> /login
  if (!req.user) {
    const returnUrl = encodeURIComponent('/admin');
    return res.redirect(`/login?error=Yönetici+paneline+erişmek+için+lütfen+giriş+yapınız&redirect=${returnUrl}`);
  }

  // 2. Rolü ADMIN değilse -> /
  const userRole = String(req.user.role || '').toUpperCase();
  if (userRole !== 'ADMIN') {
    return res.redirect('/?error=Yönetici+paneline+yalnızca+ADMIN+hesapları+erişebilir');
  }

  // 3. Admin ise -> render views/admin/index.ejs
  if (req.accepts('html')) {
    return res.render('admin/index', {
      title: 'Yönetici Paneli (Admin Panel)',
      currentUser: req.user
    });
  }

  res.status(200).json({
    message: 'Admin Panel Access Granted',
    user: req.user
  });
});

/**
 * GET /hello - Temel Selamlama Rotası
 */
directRouter.get('/hello', (req, res) => {
  res.send('Hello World');
});

/**
 * GET /hello/:name - Parametrik Selamlama Rotası
 */
directRouter.get('/hello/:name', (req, res) => {
  const { name } = req.params;
  const formattedName = name.charAt(0).toUpperCase() + name.slice(1);
  res.send(`Hello ${formattedName}!`);
});

/**
 * GET /sum/:number1/:number2 - Toplama İşlemi Rotası
 */
directRouter.get('/sum/:number1/:number2', (req, res) => {
  const num1 = Number(req.params.number1);
  const num2 = Number(req.params.number2);

  if (isNaN(num1) || isNaN(num2)) {
    return res.status(400).send('Lütfen geçerli sayılar giriniz');
  }

  const sum = num1 + num2;
  res.send(`toplam= ${sum}`);
});

/**
 * GET /health - Doğrudan Sağlık Kontrolü Rotası
 */
directRouter.get('/health', (req, res) => {
  res.status(200).json({
    status: 'UP',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

/**
 * GET /404 - Generic 404 Bulunamadı Sayfası
 */
directRouter.get('/404', (req, res) => {
  const invalidPath = req.query.path || req.originalUrl;
  const reason = req.query.reason || `İstenen '${invalidPath}' sayfası bu sunucuda bulunamadı.`;

  if (req.accepts('html')) {
    return res.status(404).render('404', {
      title: 'Sayfa Bulunamadı (404)',
      path: invalidPath,
      reason: reason
    });
  }

  return res.status(404).json({
    success: false,
    status: 404,
    error: 'Not Found',
    message: `Sayfa bulunamadı: ${invalidPath}`,
    reason: reason
  });
});

export default directRouter;
