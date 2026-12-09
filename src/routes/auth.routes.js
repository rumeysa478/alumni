/**
 * @file src/routes/auth.routes.js
 * @description Kimlik Doğrulama, Kayıt, Giriş ve Çıkış Rotaları (/api/auth)
 * @author Rumeysa Aydın
 */

import { Router } from 'express';
import multer from 'multer';
import AuthController from '../controllers/auth.controller.js';
import { authenticate, authorizeRoles } from '../middleware/auth.middleware.js';

const upload = multer();
const router = Router();

// POST /api/auth/register - Yeni Kullanıcı Kaydı (Doğrudan Aktif Hesap & KVKK Kontrolü)
router.post('/register', upload.none(), AuthController.register);

// POST /api/auth/login - Kullanıcı Girişi (JWT & Cookie)
router.post('/login', upload.none(), AuthController.login);

// POST /api/auth/logout - Kullanıcı Çıkışı (Cookie Temizleme)
router.post('/logout', upload.none(), AuthController.logout);

// POST /api/auth/forgot-password - Şifre Sıfırlama Bağlantısı Gönderme (Mailtrap)
router.post('/forgot-password', upload.none(), AuthController.forgotPassword);

// POST /api/auth/reset-password - Token Doğrulama ve Şifre Yenileme
router.post('/reset-password', upload.none(), AuthController.resetPassword);

// GET /api/auth/me - Aktif Oturum Profil Bilgileri (Authenticated Guard)
router.get('/me', authenticate, AuthController.me);

// GET /api/auth/protected - Genel Korumalı Rota (Authentication Guard)
router.get('/protected', authenticate, (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Korumalı alana başarıyla erişildi.',
    user: req.user
  });
});

// --- RBAC (Role-Based Access Control) Matrisi Rotaları (ddd.md Bölüm 4) ---

// 1. Yalnızca Sistem Yöneticisi Erişimi (Admin Only Guard)
router.get('/admin-only', authenticate, authorizeRoles('ADMIN'), (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Yönetici paneli yetkili erişimi sağlandı.',
    user: req.user
  });
});

// 2. Yalnızca Mezun Erişimi (Alumni Only Guard - Mentörlük Havuzu)
router.get('/alumni-only', authenticate, authorizeRoles('ALUMNI'), (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Mezun ayrıcalıklı alanına erişildi.',
    user: req.user
  });
});

// 3. Yalnızca Öğrenci Erişimi (Student Only Guard)
router.get('/student-only', authenticate, authorizeRoles('STUDENT'), (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Öğrenci alanına erişildi.',
    user: req.user
  });
});

// 4. İlan Yayınlama Yetkisi (Mezun ve Yönetici: ALUMNI | ADMIN)
router.get('/career-posters', authenticate, authorizeRoles('ALUMNI', 'ADMIN'), (req, res) => {
  res.status(200).json({
    success: true,
    message: 'İş ve staj ilanı yayınlama yetkisi doğrulandı.',
    user: req.user
  });
});

// 5. İlanlara Başvuru Yapma Yetkisi (Öğrenci ve Mezun: STUDENT | ALUMNI)
router.get('/applicants', authenticate, authorizeRoles('STUDENT', 'ALUMNI'), (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Aday başvuru yapma yetkisi doğrulandı.',
    user: req.user
  });
});

export default router;
