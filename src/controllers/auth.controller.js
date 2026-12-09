/**
 * @file src/controllers/auth.controller.js
 * @description Kimlik Doğrulama, Kayıt, Giriş ve Çıkış Kontrolcüsü (Auth Controller)
 * @author Rumeysa Aydın
 */

import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import prisma from '../database/prisma.js';
import userModel from '../models/user.model.js';
import alumniProfileModel from '../models/alumniProfile.model.js';
import domainEventBus, { UserRegisteredEvent } from '../events/domainEvents.js';
import { generateAuthToken, AUTH_COOKIE_NAME } from '../middleware/auth.middleware.js';
import mailService from '../services/mail.service.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const AuthController = {
  /**
   * Doğrudan Aktif Hesap Kullanıcı Kaydı (KVKK Korumalı)
   * POST /api/auth/register
   */
  register: async (req, res) => {
    try {
      const payload = { ...req.query, ...req.body };

      // 1. Alanları esnek şekilde ayıkla
      const fullName = (payload.fullName || payload.full_name || payload.name || `${payload.first_name || ''} ${payload.last_name || ''}`.trim()).trim();
      const email = (payload.email || payload.mail || '').trim().toLowerCase();
      const password = payload.password || payload.sifre;
      const confirmPassword = payload.confirmPassword || payload.passwordConfirmation || payload.sifre_tekrar;
      const role = String(payload.role || payload.rol || 'STUDENT').toUpperCase().trim();
      const department = (payload.department || payload.bolum || '').trim();
      
      const graduationYearRaw = payload.graduationYear ?? payload.graduation_year ?? payload.mezuniyet_yili ?? payload.beklenen_mezuniyet;
      const studentNumber = (payload.studentNumber || payload.student_number || payload.studentId || payload.ogrenci_no || '').trim() || null;
      const linkedinUrl = (payload.linkedinUrl || payload.linkedin_url || payload.linkedin || '').trim() || null;
      const currentCompany = (payload.currentCompany || payload.current_company || payload.sirket || '').trim() || null;
      const currentPosition = (payload.currentPosition || payload.current_position || payload.pozisyon || payload.current_title || '').trim() || null;

      const kvkkAccepted = payload.kvkkAccepted === true || payload.kvkk_accepted === true ||
                           payload.kvkkAccepted === 'true' || payload.kvkk_accepted === 'true' ||
                           payload.kvkkAccepted === 'on' || payload.kvkk_accepted === 'on';

      // 2. KVKK Onay Kontrolü (Strict Domain Invariant)
      if (!kvkkAccepted) {
        return res.status(400).json({
          success: false,
          error: 'Bad Request',
          message: 'KVKK Açık Rıza ve Aydınlatma Metni kabul edilmelidir.'
        });
      }

      // 3. Temel Alan Doğrulamaları
      if (!fullName) {
        return res.status(400).json({
          success: false,
          error: 'Bad Request',
          message: 'Ad Soyad (fullName) alanı zorunludur.'
        });
      }

      if (!email || !EMAIL_REGEX.test(email)) {
        return res.status(400).json({
          success: false,
          error: 'Bad Request',
          message: 'Geçerli bir e-posta adresi giriniz.'
        });
      }

      if (!password || String(password).length < 6) {
        return res.status(400).json({
          success: false,
          error: 'Bad Request',
          message: 'Şifre en az 6 karakterden oluşmalıdır.'
        });
      }

      if (confirmPassword !== undefined && confirmPassword !== null && password !== confirmPassword) {
        return res.status(400).json({
          success: false,
          error: 'Bad Request',
          message: 'Şifreler birbiriyle uyuşmuyor.'
        });
      }

      if (!department) {
        return res.status(400).json({
          success: false,
          error: 'Bad Request',
          message: 'Bölüm (department) seçimi zorunludur.'
        });
      }

      if (role !== 'STUDENT' && role !== 'ALUMNI') {
        return res.status(400).json({
          success: false,
          error: 'Bad Request',
          message: 'Kayıt için geçerli rol STUDENT (Öğrenci) veya ALUMNI (Mezun) olmalıdır.'
        });
      }

      // 4. Rol Bazlı Dinamik Kurallar (Dynamic Role Rules)
      const currentYear = new Date().getFullYear();
      const graduationYear = graduationYearRaw !== undefined && graduationYearRaw !== null ? parseInt(graduationYearRaw, 10) : null;

      if (role === 'STUDENT') {
        if (!graduationYear || isNaN(graduationYear)) {
          return res.status(400).json({
            success: false,
            error: 'Bad Request',
            message: 'Öğrenci kaydı için beklenen mezuniyet yılı (graduationYear) zorunludur.'
          });
        }
        if (graduationYear < currentYear) {
          return res.status(400).json({
            success: false,
            error: 'Bad Request',
            message: `Öğrenci rolü için beklenen mezuniyet yılı ${currentYear} veya daha ileri bir yıl olmalıdır. Mezun olduysanız lütfen 'Mezun' seçeneğini işaretleyiniz.`
          });
        }
      } else if (role === 'ALUMNI') {
        if (!graduationYear || isNaN(graduationYear)) {
          return res.status(400).json({
            success: false,
            error: 'Bad Request',
            message: 'Mezun kaydı için mezuniyet yılı (graduationYear) zorunludur.'
          });
        }
        if (graduationYear < 1950 || graduationYear > currentYear + 1) {
          return res.status(400).json({
            success: false,
            error: 'Bad Request',
            message: `Geçersiz mezuniyet yılı. Mezuniyet yılı 1950 ile ${currentYear + 1} arasında olmalıdır.`
          });
        }
      }

      // 5. Mükerrer E-Posta Kontrolü (Conflict Prevention)
      const existingUserByEmail = await userModel.getByEmail(email);
      if (existingUserByEmail) {
        return res.status(409).json({
          success: false,
          error: 'Conflict',
          message: 'Bu e-posta adresiyle kayıtlı bir kullanıcı zaten mevcut.'
        });
      }

      // 6. Güvenli Şifre Özetleme (bcrypt Hash)
      const saltRounds = 10;
      const passwordHash = await bcrypt.hash(String(password).trim(), saltRounds);

      // Ad ve Soyadı ayrıştır
      const nameParts = fullName.split(/\s+/);
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || firstName;
      const nowIso = new Date().toISOString();

      // 7. Kullanıcıyı Doğrudan Aktif ve Doğrulanmış Durumda Oluştur
      const newUser = await userModel.create({
        email,
        password: passwordHash,
        password_hash: passwordHash,
        first_name: firstName,
        last_name: lastName,
        full_name: fullName,
        role,
        department,
        graduation_year: graduationYear,
        student_number: studentNumber,
        verification_status: 'VERIFIED',
        is_verified: true,
        verified_at: nowIso,
        kvkk_accepted: true,
        kvkk_accepted_at: nowIso,
        linkedin_url: linkedinUrl,
        is_active: true
      });

      // 8. Mezun İse Opsiyonel Profil Bilgilerini Kaydet
      if (role === 'ALUMNI' && (currentCompany || currentPosition || linkedinUrl)) {
        try {
          await alumniProfileModel.create({
            user_id: newUser.id,
            current_company: currentCompany || '',
            current_position: currentPosition || '',
            current_title: currentPosition || '',
            linkedin_url: linkedinUrl || ''
          });
        } catch (profileErr) {
          console.warn('[AUTH REGISTRATION] Profil oluşturma atlandı/uyarı:', profileErr.message);
        }
      }

      // 9. Domain Event Yayınla: UserRegistered
      const eventPayload = {
        userId: newUser.id,
        email: newUser.email,
        fullName: newUser.full_name || fullName,
        role: newUser.role,
        department: newUser.department,
        graduationYear: newUser.graduation_year,
        studentNumber: newUser.student_number,
        verificationStatus: 'VERIFIED',
        isVerified: true,
        kvkkAccepted: true,
        kvkkAcceptedAt: nowIso,
        occurredOn: nowIso
      };

      domainEventBus.publish(new UserRegisteredEvent(eventPayload, {
        source: 'api/auth/register',
        ip: req.ip || req.socket.remoteAddress
      }));

      // 9.5 Hoş Geldiniz E-Postasını Non-Blocking (try/catch) Olarak Gönder
      try {
        void mailService
          .sendWelcomeEmail(newUser.email, newUser.full_name || fullName, newUser.role)
          .catch((mailErr) => {
            console.warn('[AUTH REGISTRATION] Hoş geldin e-postası gönderilemedi:', mailErr?.message || mailErr);
          });
      } catch (mailErr) {
        console.warn('[AUTH REGISTRATION] Hoş geldin e-postası atlandı:', mailErr?.message || mailErr);
      }

      // 10. Başarılı Yanıt (201 Created) - Doğrudan Aktif Hesap
      return res.status(201).json({
        success: true,
        message: 'Kullanıcı kaydınız başarıyla tamamlandı. Hesabınız aktif edilmiştir.',
        data: {
          id: newUser.id,
          email: newUser.email,
          fullName: newUser.full_name || fullName,
          firstName: newUser.first_name,
          lastName: newUser.last_name,
          role: newUser.role,
          department: newUser.department,
          graduationYear: newUser.graduation_year,
          studentNumber: newUser.student_number,
          verificationStatus: 'VERIFIED',
          isVerified: true,
          isActive: true,
          kvkkAccepted: true,
          kvkkAcceptedAt: nowIso,
          linkedinUrl: newUser.linkedin_url,
          createdAt: newUser.created_at || nowIso
        }
      });

    } catch (error) {
      console.error('Kayıt API hatası (Auth register):', error);

      if (error.code === 409) {
        return res.status(409).json({
          success: false,
          error: 'Conflict',
          message: error.message || 'Bu kullanıcıyla daha önce kayıt yapılmış.'
        });
      }

      return res.status(500).json({
        success: false,
        error: 'Internal Server Error',
        message: 'Kullanıcı kaydı oluşturulurken beklenmedik bir sunucu hatası oluştu.'
      });
    }
  },

  /**
   * Kullanıcı Girişi (Login)
   * POST /api/auth/login
   */
  login: async (req, res) => {
    try {
      const payload = { ...req.query, ...req.body };
      const email = (payload.email || payload.mail || '').trim().toLowerCase();
      const password = payload.password || payload.sifre;
      const rememberMe = payload.rememberMe === true || payload.remember_me === true ||
                         payload.rememberMe === 'true' || payload.remember_me === 'true' ||
                         payload.rememberMe === 'on' || payload.remember_me === 'on';

      // 1. Girdi Validasyonu
      if (!email || !password) {
        return res.status(400).json({
          success: false,
          error: 'Bad Request',
          message: 'E-posta ve şifre alanları zorunludur.'
        });
      }

      // 2. Kullanıcıyı Bul
      const user = await userModel.getByEmail(email);
      if (!user) {
        // Güvenlik: Kullanıcı numaralandırmasını (enumeration) önlemek için jenerik hata
        return res.status(401).json({
          success: false,
          error: 'Unauthorized',
          message: 'E-posta veya şifre hatalı.'
        });
      }

      // 3. Şifre Doğrulaması (bcrypt.compare)
      const storedPassword = user.password_hash || user.password || '';
      let isPasswordValid = false;

      if (storedPassword.startsWith('$2a$') || storedPassword.startsWith('$2b$') || storedPassword.startsWith('$2y$')) {
        isPasswordValid = await bcrypt.compare(String(password).trim(), storedPassword);
      } else {
        // In-memory demo/seed düz metin şifre geriye dönük uyumluluk kontrolü
        isPasswordValid = String(password).trim() === storedPassword;
      }

      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          error: 'Unauthorized',
          message: 'E-posta veya şifre hatalı.'
        });
      }

      // 4. JWT Token Oluşturma
      const token = generateAuthToken(user, rememberMe);

      // 5. HTTP-Only Güvenli Çerez (Cookie) Ayarı
      const isHttpsRequest =
        Boolean(req.secure) || req.headers['x-forwarded-proto'] === 'https';
      const maxAge = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
      res.cookie(AUTH_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: isHttpsRequest,
        maxAge
      });

      // 6. Sanitized Profil Verisi ile Başarılı Yanıt
      const sanitizedUser = {
        id: user.id,
        fullName: user.full_name || user.fullName || `${user.first_name || ''} ${user.last_name || ''}`.trim(),
        firstName: user.first_name,
        lastName: user.last_name,
        email: user.email,
        role: user.role,
        department: user.department,
        graduationYear: user.graduation_year,
        studentNumber: user.student_number,
        isVerified: user.is_verified,
        verificationStatus: user.verification_status,
        cvUrl: user.cv_url || user.cvUrl || null,
        avatarUrl: user.avatar_url || user.avatarUrl || null,
        isActive: user.is_active !== undefined ? user.is_active : true
      };

      return res.status(200).json({
        success: true,
        message: 'Giriş başarılı.',
        token,
        user: sanitizedUser
      });

    } catch (error) {
      console.error('Giriş API hatası (Auth login):', error);
      return res.status(500).json({
        success: false,
        error: 'Internal Server Error',
        message: 'Giriş işlemi sırasında beklenmedik bir sunucu hatası oluştu.'
      });
    }
  },

  /**
   * Kullanıcı Çıkışı (Logout)
   * POST /api/auth/logout
   */
  logout: (req, res) => {
    try {
      res.clearCookie(AUTH_COOKIE_NAME, {
        httpOnly: true,
        sameSite: 'lax',
        secure: Boolean(req.secure) || req.headers['x-forwarded-proto'] === 'https'
      });

      return res.status(200).json({
        success: true,
        message: 'Oturum başarıyla kapatıldı.'
      });
    } catch (error) {
      console.error('Çıkış API hatası (Auth logout):', error);
      return res.status(500).json({
        success: false,
        error: 'Internal Server Error',
        message: 'Çıkış işlemi sırasında bir hata oluştu.'
      });
    }
  },

  /**
   * Aktif Oturumdaki Kullanıcı Profilini Döner (Me)
   * GET /api/auth/me
   */
  me: async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: 'Unauthorized',
          message: 'Aktif bir oturum bulunamadı veya süresi dolmuş.'
        });
      }

      const user = await userModel.getById(req.user.userId || req.user.id);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Kullanıcı hesabı bulunamadı.'
        });
      }

      const sanitizedUser = {
        id: user.id,
        fullName: user.full_name || user.fullName || `${user.first_name || ''} ${user.last_name || ''}`.trim(),
        firstName: user.first_name,
        lastName: user.last_name,
        email: user.email,
        role: user.role,
        department: user.department,
        graduationYear: user.graduation_year,
        studentNumber: user.student_number,
        isVerified: user.is_verified,
        verificationStatus: user.verification_status,
        cvUrl: user.cv_url || user.cvUrl || null,
        avatarUrl: user.avatar_url || user.avatarUrl || null,
        isActive: user.is_active !== undefined ? user.is_active : true
      };

      return res.status(200).json({
        success: true,
        user: sanitizedUser
      });

    } catch (error) {
      console.error('Kullanıcı Oturum Bilgisi Hatası (Auth me):', error);
      return res.status(500).json({
        success: false,
        error: 'Internal Server Error',
        message: 'Oturum bilgileri alınırken bir sunucu hatası oluştu.'
      });
    }
  },

  /**
   * Şifre Sıfırlama Talebi (Forgot Password)
   * POST /api/auth/forgot-password
   */
  forgotPassword: async (req, res) => {
    const GENERIC_MESSAGE = 'Eğer bu e-posta adresi sistemimizde kayıtlıysa şifre sıfırlama bağlantısı gönderildi.';

    try {
      const payload = { ...req.query, ...req.body };
      const email = String(payload.email || payload.mail || '').trim().toLowerCase();

      if (email && EMAIL_REGEX.test(email)) {
        const user = await userModel.getByEmail(email);

        if (user) {
          const resetToken = crypto.randomBytes(32).toString('hex');
          const resetExpires = new Date(Date.now() + 60 * 60 * 1000).toISOString();

          await userModel.patch(user.id, {
            reset_password_token: resetToken,
            resetPasswordToken: resetToken,
            reset_password_expires: resetExpires,
            resetPasswordExpires: resetExpires
          });

          try {
            if (prisma && prisma.user) {
              await prisma.user.update({
                where: { id: parseInt(user.id, 10) },
                data: {
                  resetPasswordToken: resetToken,
                  resetPasswordExpires: new Date(resetExpires)
                }
              });
            }
          } catch {
            // Prisma bağlantısı aktif değilse yerel kalıcı model kullanılmaya devam eder
          }

          const appUrl = String(
            process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5000'
          ).replace(/\/+$/, '');
          const resetUrl = `${appUrl}/reset-password?token=${encodeURIComponent(resetToken)}`;
          const fullName =
            user.full_name ||
            user.fullName ||
            `${user.first_name || ''} ${user.last_name || ''}`.trim() ||
            'Kullanıcı';

          try {
            void mailService
              .sendPasswordResetEmail(user.email, fullName, resetUrl)
              .catch((mailErr) => {
                console.warn('[FORGOT PASSWORD] Şifre sıfırlama e-postası gönderilemedi:', mailErr?.message || mailErr);
              });
          } catch (mailErr) {
            console.warn('[FORGOT PASSWORD] E-posta gönderimi atlandı:', mailErr?.message || mailErr);
          }
        }
      }

      return res.status(200).json({
        success: true,
        message: GENERIC_MESSAGE
      });
    } catch (error) {
      console.error('Şifremi Unuttum API hatası:', error);
      return res.status(200).json({
        success: true,
        message: GENERIC_MESSAGE
      });
    }
  },

  /**
   * Token ile Yeni Şifre Belirleme (Reset Password)
   * POST /api/auth/reset-password
   */
  resetPassword: async (req, res) => {
    try {
      const payload = { ...req.query, ...req.body };
      const token = String(payload.token || '').trim();
      const newPassword = payload.newPassword || payload.password || payload.sifre || '';
      const confirmPassword = payload.confirmPassword || payload.confirm_password || payload.newPasswordConfirm;

      if (!token) {
        return res.status(400).json({
          success: false,
          error: 'Bad Request',
          message: 'Şifre sıfırlama belirteci (token) zorunludur.'
        });
      }

      if (!newPassword || String(newPassword).trim().length < 8) {
        return res.status(400).json({
          success: false,
          error: 'Bad Request',
          message: 'Yeni şifre en az 8 karakterden oluşmalıdır.'
        });
      }

      if (
        confirmPassword !== undefined &&
        confirmPassword !== null &&
        String(confirmPassword).trim() !== String(newPassword).trim()
      ) {
        return res.status(400).json({
          success: false,
          error: 'Bad Request',
          message: 'Şifreler birbiriyle uyuşmuyor.'
        });
      }

      let user = await userModel.getByResetToken(token);
      if (!user) {
        try {
          if (prisma && prisma.user) {
            user = await prisma.user.findFirst({ where: { resetPasswordToken: token } });
          }
        } catch {
          // ignore
        }
      }

      const rawExpires = user?.reset_password_expires || user?.resetPasswordExpires;
      const expiresAtMs = rawExpires ? new Date(rawExpires).getTime() : 0;

      if (!user || !expiresAtMs || Number.isNaN(expiresAtMs) || expiresAtMs <= Date.now()) {
        return res.status(400).json({
          success: false,
          error: 'Bad Request',
          message: 'Geçersiz veya süresi dolmuş şifre sıfırlama bağlantısı.'
        });
      }

      const passwordHash = await bcrypt.hash(String(newPassword).trim(), 10);

      await userModel.patch(user.id, {
        password_hash: passwordHash,
        password: passwordHash,
        reset_password_token: null,
        resetPasswordToken: null,
        reset_password_expires: null,
        resetPasswordExpires: null
      });

      try {
        if (prisma && prisma.user) {
          await prisma.user.update({
            where: { id: parseInt(user.id, 10) },
            data: {
              passwordHash,
              resetPasswordToken: null,
              resetPasswordExpires: null
            }
          });
        }
      } catch {
        // ignore
      }

      return res.status(200).json({
        success: true,
        message: 'Şifreniz başarıyla güncellendi. Yeni şifrenizle giriş yapabilirsiniz.'
      });
    } catch (error) {
      console.error('Şifre Sıfırlama API hatası:', error);
      return res.status(500).json({
        success: false,
        error: 'Internal Server Error',
        message: 'Şifre sıfırlanırken beklenmedik bir sunucu hatası oluştu.'
      });
    }
  }
};

export default AuthController;
