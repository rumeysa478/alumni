/**
 * @file src/controllers/apiUserController.js
 * @description REST API Kontrolcüsü (JSON yanıt dönen ApiUserController - DB Connected)
 */

import crypto from 'crypto';
import userModel from '../models/user.model.js';
import alumniProfileModel from '../models/alumniProfile.model.js';
import prisma from '../database/prisma.js';
import storageService from '../services/storage.service.js';
import cvParserService from '../services/cvParser.service.js';
import buildUserProfileContext from '../services/userProfileContext.js';

/**
 * Gelen istek gövdesi veya query parametrelerinden alanları esnek şekilde ayıklar
 */
const extractUserFields = (req) => {
  const payload = { ...req.query, ...req.body };

  const email = payload.email ?? payload.mail ?? payload['e-mail'] ?? payload.e_mail;
  const password = payload.password ?? payload.pass ?? payload.sifre;
  const firstName = payload.first_name ?? payload.firstName ?? payload.name ?? payload.isim;
  const lastName = payload.last_name ?? payload.lastName ?? payload.surname ?? payload.soyisim;
  const role = payload.role ?? payload.rol;
  const department = payload.department ?? payload.bolum;
  const gradYear = payload.graduation_year ?? payload.graduationYear ?? payload.mezuniyet_yili;
  const isVerified = payload.is_verified ?? payload.isVerified;

  return {
    email,
    password,
    first_name: firstName,
    last_name: lastName,
    role,
    department,
    graduation_year: gradYear,
    is_verified: isVerified
  };
};

export const ApiUserController = {
  /**
   * Tüm kullanıcıları listeleme
   * GET /api/users
   */
  getUsers: async (req, res) => {
    try {
      const search = req.query.search || req.query.q;
      const role = req.query.role;
      const department = req.query.department;

      const users = await userModel.getAll({ search, role, department });

      return res.status(200).json({
        success: true,
        count: users.length,
        data: users
      });
    } catch (error) {
      console.error('API Kullanıcı listesi hatası:', error);
      return res.status(500).json({
        success: false,
        error: 'Internal Server Error',
        message: 'Kullanıcılar listelenirken bir hata oluştu.'
      });
    }
  },

  /**
   * ID'ye göre tekil kullanıcı getirme
   * GET /api/users/:id
   */
  getUserById: async (req, res) => {
    try {
      const userId = parseInt(req.params.id, 10);
      if (isNaN(userId)) {
        return res.status(400).json({
          success: false,
          error: 'Bad Request',
          message: 'Geçersiz kullanıcı ID formatı.'
        });
      }

      const user = await userModel.getById(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'Not Found',
          message: `ID ${userId} olan kullanıcı bulunamadı.`
        });
      }

      const profileContext = await buildUserProfileContext(user);

      return res.status(200).json({
        success: true,
        data: {
          ...user,
          cvUrl: profileContext.cvUrl,
          skills: profileContext.skills,
          educations: profileContext.educations,
          experiences: profileContext.experiences,
          bio: profileContext.bio,
          linkedinUrl: profileContext.linkedinUrl,
          referralJobs: profileContext.referralJobs,
          events: profileContext.events
        }
      });
    } catch (error) {
      console.error('API Kullanıcı getirme hatası:', error);
      return res.status(500).json({
        success: false,
        error: 'Internal Server Error',
        message: 'Kullanıcı getirilirken bir hata oluştu.'
      });
    }
  },

  /**
   * Yeni kullanıcı oluşturma
   * POST /api/users
   */
  createUser: async (req, res) => {
    try {
      const fields = extractUserFields(req);
      const { email, password, first_name, last_name, role = 'ALUMNI', department, graduation_year } = fields;

      if (!email || !String(email).trim()) {
        return res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'E-posta (email) alanı zorunludur.'
        });
      }

      if (!password || !String(password).trim()) {
        return res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Şifre (password) alanı zorunludur.'
        });
      }

      const newUser = await userModel.create({
        email,
        password,
        first_name,
        last_name,
        role,
        department,
        graduation_year
      });

      console.log(`[REST API] Kullanıcı oluşturuldu: ID ${newUser.id}`);
      return res.status(201).json({
        success: true,
        message: 'Kullanıcı başarıyla oluşturuldu.',
        data: newUser
      });
    } catch (error) {
      if (error.code === 409) {
        return res.status(409).json({
          success: false,
          error: 'Conflict',
          message: error.message
        });
      }
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: error.message
      });
    }
  },

  /**
   * Kullanıcı tam güncelleme (PUT)
   * PUT /api/users/:id
   */
  updateUser: async (req, res) => {
    try {
      const userId = parseInt(req.params.id, 10);
      if (isNaN(userId)) {
        return res.status(400).json({
          success: false,
          error: 'Bad Request',
          message: 'Geçersiz kullanıcı ID formatı.'
        });
      }

      const fields = extractUserFields(req);
      const updatedUser = await userModel.update(userId, fields);

      if (!updatedUser) {
        return res.status(404).json({
          success: false,
          error: 'Not Found',
          message: `ID ${userId} olan kullanıcı bulunamadı.`
        });
      }

      console.log(`[REST API] Kullanıcı güncellendi (PUT): ID ${userId}`);
      return res.status(200).json({
        success: true,
        message: `ID ${userId} olan kullanıcı başarıyla güncellendi (PUT).`,
        data: updatedUser
      });
    } catch (error) {
      if (error.code === 409) {
        return res.status(409).json({
          success: false,
          error: 'Conflict',
          message: error.message
        });
      }
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: error.message
      });
    }
  },

  /**
   * Kullanıcı kısmi güncelleme (PATCH)
   * PATCH /api/users/:id
   */
  patchUser: async (req, res) => {
    try {
      const userId = parseInt(req.params.id, 10);
      if (isNaN(userId)) {
        return res.status(400).json({
          success: false,
          error: 'Bad Request',
          message: 'Geçersiz kullanıcı ID formatı.'
        });
      }

      const fields = extractUserFields(req);
      const updatedUser = await userModel.patch(userId, fields);

      if (!updatedUser) {
        return res.status(404).json({
          success: false,
          error: 'Not Found',
          message: `ID ${userId} olan kullanıcı bulunamadı.`
        });
      }

      console.log(`[REST API] Kullanıcı güncellendi (PATCH): ID ${userId}`);
      return res.status(200).json({
        success: true,
        message: `ID ${userId} olan kullanıcı başarıyla güncellendi (PATCH).`,
        data: updatedUser
      });
    } catch (error) {
      if (error.code === 409) {
        return res.status(409).json({
          success: false,
          error: 'Conflict',
          message: error.message
        });
      }
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: error.message
      });
    }
  },

  /**
   * Kullanıcı silme (DELETE)
   * DELETE /api/users/:id
   */
  deleteUser: async (req, res) => {
    try {
      const userId = parseInt(req.params.id, 10);
      if (isNaN(userId)) {
        return res.status(400).json({
          success: false,
          error: 'Bad Request',
          message: 'Geçersiz kullanıcı ID formatı.'
        });
      }

      const deletedUser = await userModel.delete(userId);
      if (!deletedUser) {
        return res.status(404).json({
          success: false,
          error: 'Not Found',
          message: `ID ${userId} olan kullanıcı bulunamadı.`
        });
      }

      console.log(`[REST API] Kullanıcı silindi: ID ${userId}`);
      return res.status(200).json({
        success: true,
        message: `ID ${userId} olan kullanıcı başarıyla silindi.`,
        data: deletedUser
      });
    } catch (error) {
      console.error('API Kullanıcı silme hatası:', error);
      return res.status(500).json({
        success: false,
        error: 'Internal Server Error',
        message: 'Kullanıcı silinirken bir hata oluştu.'
      });
    }
  },

  /**
   * Giriş yapmış kullanıcının kendi profil bilgilerini güncellemesi
   * PATCH /api/users/me
   */
  updateMe: async (req, res) => {
    try {
      const userId = req.user?.id || req.user?.userId;
      if (!userId) {
        return res.status(401).json({
          success: false,
          error: 'Unauthorized',
          message: 'Oturum açmanız gerekiyor'
        });
      }

      const payload = req.body || {};
      const patchData = {};
      if (payload.fullName !== undefined || payload.full_name !== undefined) {
        patchData.fullName = String(payload.fullName ?? payload.full_name).trim();
      }
      if (payload.department !== undefined) patchData.department = String(payload.department).trim();
      if (payload.graduationYear !== undefined || payload.graduation_year !== undefined) {
        const gy = payload.graduationYear ?? payload.graduation_year;
        patchData.graduation_year = parseInt(gy, 10) || null;
      }
      if (payload.studentNumber !== undefined || payload.student_number !== undefined) {
        patchData.student_number = String(payload.studentNumber ?? payload.student_number).trim() || null;
      }
      if (payload.linkedinUrl !== undefined || payload.linkedin_url !== undefined) {
        patchData.linkedin_url = String(payload.linkedinUrl ?? payload.linkedin_url).trim() || null;
      }
      if (payload.bio !== undefined) {
        patchData.bio = String(payload.bio).trim() || null;
      }
      if (Array.isArray(payload.skills)) {
        patchData.skills = payload.skills.map((s) => String(s).trim()).filter(Boolean);
      }

      const updatedUser = await userModel.patch(userId, patchData);
      if (!updatedUser) {
        return res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Kullanıcı bulunamadı.'
        });
      }

      const company = payload.currentCompany ?? payload.current_company;
      const position = payload.currentPosition ?? payload.current_position ?? payload.currentTitle;
      const linkedin = payload.linkedinUrl ?? payload.linkedin_url;

      if (company !== undefined || position !== undefined || linkedin !== undefined) {
        try {
          const existingProfile = await alumniProfileModel.getByUserId(userId);
          if (existingProfile) {
            await alumniProfileModel.updateByUserId(userId, {
              ...(company !== undefined && { current_company: String(company).trim() }),
              ...(position !== undefined && { current_title: String(position).trim() }),
              ...(linkedin !== undefined && { linkedin_url: String(linkedin).trim() })
            });
          } else {
            await alumniProfileModel.create({
              user_id: userId,
              current_company: company ? String(company).trim() : '',
              current_title: position ? String(position).trim() : '',
              linkedin_url: linkedin ? String(linkedin).trim() : ''
            });
          }
        } catch {
          // ignore profile sync fallback
        }
      }

      return res.status(200).json({
        success: true,
        message: 'Profil bilgileriniz başarıyla güncellendi.',
        user: {
          id: updatedUser.id,
          fullName: updatedUser.fullName || updatedUser.full_name,
          email: updatedUser.email,
          role: updatedUser.role,
          department: updatedUser.department,
          graduationYear: updatedUser.graduation_year || updatedUser.graduationYear,
          studentNumber: updatedUser.student_number || updatedUser.studentNumber,
          linkedinUrl: updatedUser.linkedin_url || updatedUser.linkedinUrl,
          cvUrl: updatedUser.cv_url || updatedUser.cvUrl || null,
          avatarUrl: updatedUser.avatar_url || updatedUser.avatarUrl || null
        }
      });
    } catch (error) {
      console.error('API updateMe hatası:', error);
      return res.status(500).json({
        success: false,
        error: 'Internal Server Error',
        message: error.message || 'Profil güncellenirken sunucu hatası oluştu.'
      });
    }
  },

  /**
   * Giriş yapmış kullanıcının Varsayılan CV (PDF) dosyasını yüklemesi
   * POST /api/users/me/cv
   */
  uploadMyCv: async (req, res) => {
    try {
      const userId = req.user?.id || req.user?.userId;
      if (!userId) {
        return res.status(401).json({
          success: false,
          error: 'Unauthorized',
          message: 'Oturum açmanız gerekiyor'
        });
      }

      if (!req.file || !req.file.buffer) {
        return res.status(400).json({
          success: false,
          error: 'Bad Request',
          message: 'Lütfen yüklemek için bir PDF (.pdf) dosyası seçiniz.'
        });
      }

      const [uploadResult, parsedSuggestions] = await Promise.all([
        storageService.uploadPdf(req.file, 'connext/resumes'),
        cvParserService.parseResumeBuffer(req.file.buffer).catch(() => null)
      ]);

      const updatedUser = await userModel.patch(userId, {
        cv_url: uploadResult.url,
        cvUrl: uploadResult.url
      });

      try {
        if (prisma && prisma.user) {
          await prisma.user.update({
            where: { id: parseInt(userId, 10) },
            data: { cvUrl: uploadResult.url }
          });
        }
      } catch {
        // ignore Prisma sync if local storage mode is active
      }

      return res.status(200).json({
        success: true,
        message: 'Varsayılan CV (PDF) dosyanız başarıyla yüklendi ve analiz edildi.',
        cvUrl: uploadResult.url,
        provider: uploadResult.provider,
        fallback: uploadResult.fallback,
        parsedSuggestions,
        user: updatedUser
          ? {
              id: updatedUser.id,
              fullName: updatedUser.fullName || updatedUser.full_name,
              email: updatedUser.email,
              role: updatedUser.role,
              cvUrl: uploadResult.url
            }
          : null
      });
    } catch (error) {
      console.error('API uploadMyCv hatası:', error);
      return res.status(500).json({
        success: false,
        error: 'Internal Server Error',
        message: error.message || 'CV yüklenirken sunucu hatası oluştu.'
      });
    }
  },

  /**
   * Giriş yapmış kullanıcının profil fotoğrafını (Avatar) yüklemesi
   * POST /api/users/me/avatar
   */
  uploadMyAvatar: async (req, res) => {
    try {
      const userId = req.user?.id || req.user?.userId;
      if (!userId) {
        return res.status(401).json({
          success: false,
          error: 'Unauthorized',
          message: 'Oturum açmanız gerekiyor'
        });
      }

      if (!req.file || !req.file.buffer) {
        return res.status(400).json({
          success: false,
          error: 'Bad Request',
          message: 'Lütfen yüklemek için JPEG, PNG veya WebP görseli seçiniz.'
        });
      }

      const uploadResult = await storageService.uploadAvatar(req.file, 'connext/avatars');
      await userModel.patch(userId, {
        avatar_url: uploadResult.url,
        avatarUrl: uploadResult.url
      });

      try {
        if (prisma && prisma.user) {
          await prisma.user.update({
            where: { id: parseInt(userId, 10) },
            data: { avatarUrl: uploadResult.url }
          });
        }
      } catch {
        // ignore
      }

      return res.status(200).json({
        success: true,
        message: 'Profil fotoğrafınız başarıyla güncellendi.',
        avatarUrl: uploadResult.url,
        provider: uploadResult.provider,
        fallback: uploadResult.fallback
      });
    } catch (error) {
      console.error('API uploadMyAvatar hatası:', error);
      return res.status(500).json({
        success: false,
        error: 'Internal Server Error',
        message: error.message || 'Profil fotoğrafı yüklenirken sunucu hatası oluştu.'
      });
    }
  },

  /**
   * CV'den tespit edilip kullanıcı tarafından onaylanan bilgileri profile senkronize eder
   * PATCH /api/users/me/profile-sync
   */
  syncProfileFromCv: async (req, res) => {
    try {
      const userId = req.user?.id || req.user?.userId;
      if (!userId) {
        return res.status(401).json({ success: false, error: 'Unauthorized', message: 'Oturum açmanız gerekiyor' });
      }

      const existing = await userModel.getById(userId);
      if (!existing) {
        return res.status(404).json({ success: false, error: 'Not Found', message: 'Kullanıcı bulunamadı.' });
      }

      const payload = req.body || {};
      const patchData = {};

      if (payload.fullName && String(payload.fullName).trim()) {
        patchData.fullName = String(payload.fullName).trim();
      }
      if (payload.department && String(payload.department).trim()) {
        patchData.department = String(payload.department).trim();
      }
      if (payload.graduationYear !== undefined && payload.graduationYear !== null && payload.graduationYear !== '') {
        const gy = parseInt(payload.graduationYear, 10);
        if (!Number.isNaN(gy)) patchData.graduation_year = gy;
      }
      if (payload.linkedinUrl !== undefined) {
        patchData.linkedin_url = String(payload.linkedinUrl || '').trim() || null;
      }
      if (payload.bio !== undefined) {
        patchData.bio = String(payload.bio || '').trim() || null;
      }

      if (payload.skills !== undefined) {
        const rawSkills = Array.isArray(payload.skills)
          ? payload.skills
          : String(payload.skills || '').split(',').map((s) => s.trim()).filter(Boolean);
        patchData.skills = Array.from(new Set(rawSkills));
      }

      if (Array.isArray(payload.educations)) {
        patchData.educations = payload.educations.map((ed) => ({
          id: ed.id || `edu-${crypto.randomUUID().slice(0, 8)}`,
          institution: String(ed.institution || '').trim(),
          degree: String(ed.degree || 'Lisans').trim(),
          department: String(ed.department || '').trim(),
          startYear: ed.startYear ? parseInt(ed.startYear, 10) || null : null,
          endYear: ed.endYear ? parseInt(ed.endYear, 10) || null : null,
          gpa: ed.gpa ? String(ed.gpa).trim() : null
        }));
      }

      if (Array.isArray(payload.experiences)) {
        patchData.experiences = payload.experiences.map((ex) => ({
          id: ex.id || `exp-${crypto.randomUUID().slice(0, 8)}`,
          company: String(ex.company || '').trim(),
          position: String(ex.position || '').trim(),
          startDate: String(ex.startDate || '').trim(),
          endDate: String(ex.endDate || 'Devam Ediyor').trim(),
          description: ex.description ? String(ex.description).trim() : null
        }));
      }

      const updatedUser = await userModel.patch(userId, patchData);

      const company = payload.currentCompany ?? payload.current_company;
      const position = payload.currentPosition ?? payload.current_position;
      if (company !== undefined || position !== undefined || payload.bio !== undefined || payload.linkedinUrl !== undefined) {
        try {
          const existingProfile = await alumniProfileModel.getByUserId(userId);
          const profilePayload = {
            ...(company !== undefined && { current_company: String(company || '').trim() }),
            ...(position !== undefined && { current_title: String(position || '').trim() }),
            ...(payload.bio !== undefined && { bio: String(payload.bio || '').trim() }),
            ...(payload.linkedinUrl !== undefined && { linkedin_url: String(payload.linkedinUrl || '').trim() })
          };
          if (existingProfile) {
            await alumniProfileModel.updateByUserId(userId, profilePayload);
          } else {
            await alumniProfileModel.create({ user_id: userId, ...profilePayload });
          }
        } catch {
          // ignore
        }
      }

      return res.status(200).json({
        success: true,
        message: 'CV verileri profilinize başarıyla aktarıldı.',
        user: {
          id: updatedUser.id,
          fullName: updatedUser.fullName || updatedUser.full_name,
          email: updatedUser.email,
          role: updatedUser.role,
          department: updatedUser.department,
          graduationYear: updatedUser.graduation_year || updatedUser.graduationYear,
          linkedinUrl: updatedUser.linkedin_url || updatedUser.linkedinUrl,
          cvUrl: updatedUser.cv_url || updatedUser.cvUrl || null,
          bio: updatedUser.bio || null,
          skills: updatedUser.skills || [],
          educations: updatedUser.educations || [],
          experiences: updatedUser.experiences || []
        }
      });
    } catch (error) {
      console.error('API syncProfileFromCv hatası:', error);
      return res.status(500).json({
        success: false,
        error: 'Internal Server Error',
        message: error.message || 'CV bilgileri profile aktarılamadı.'
      });
    }
  },

  /** POST /api/users/me/educations */
  addEducation: async (req, res) => {
    try {
      const userId = req.user?.id || req.user?.userId;
      const user = await userModel.getById(userId);
      if (!user) return res.status(404).json({ success: false, message: 'Kullanıcı bulunamadı.' });

      const { institution, degree, department, startYear, endYear, gpa } = req.body || {};
      if (!institution || !String(institution).trim()) {
        return res.status(400).json({ success: false, message: 'Kurum / Üniversite adı zorunludur.' });
      }

      const item = {
        id: `edu-${crypto.randomUUID().slice(0, 8)}`,
        institution: String(institution).trim(),
        degree: String(degree || 'Lisans').trim(),
        department: String(department || '').trim(),
        startYear: startYear ? parseInt(startYear, 10) || null : null,
        endYear: endYear ? parseInt(endYear, 10) || null : null,
        gpa: gpa ? String(gpa).trim() : null
      };

      const educations = [...(Array.isArray(user.educations) ? user.educations : []), item];
      await userModel.patch(userId, { educations });
      return res.status(201).json({ success: true, data: item, educations });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /** PATCH /api/users/me/educations/:eduId */
  updateEducation: async (req, res) => {
    try {
      const userId = req.user?.id || req.user?.userId;
      const user = await userModel.getById(userId);
      if (!user) return res.status(404).json({ success: false, message: 'Kullanıcı bulunamadı.' });

      const educations = Array.isArray(user.educations) ? [...user.educations] : [];
      const idx = educations.findIndex((e) => e.id === req.params.eduId);
      if (idx === -1) return res.status(404).json({ success: false, message: 'Eğitim kaydı bulunamadı.' });

      const { institution, degree, department, startYear, endYear, gpa } = req.body || {};
      educations[idx] = {
        ...educations[idx],
        ...(institution !== undefined && { institution: String(institution).trim() }),
        ...(degree !== undefined && { degree: String(degree).trim() }),
        ...(department !== undefined && { department: String(department).trim() }),
        ...(startYear !== undefined && { startYear: startYear ? parseInt(startYear, 10) || null : null }),
        ...(endYear !== undefined && { endYear: endYear ? parseInt(endYear, 10) || null : null }),
        ...(gpa !== undefined && { gpa: gpa ? String(gpa).trim() : null })
      };

      await userModel.patch(userId, { educations });
      return res.status(200).json({ success: true, data: educations[idx], educations });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /** DELETE /api/users/me/educations/:eduId */
  deleteEducation: async (req, res) => {
    try {
      const userId = req.user?.id || req.user?.userId;
      const user = await userModel.getById(userId);
      if (!user) return res.status(404).json({ success: false, message: 'Kullanıcı bulunamadı.' });

      const current = Array.isArray(user.educations) ? user.educations : [];
      if (!current.some((e) => e.id === req.params.eduId)) {
        return res.status(404).json({ success: false, message: 'Eğitim kaydı bulunamadı.' });
      }
      const educations = current.filter((e) => e.id !== req.params.eduId);
      await userModel.patch(userId, { educations });
      return res.status(200).json({ success: true, educations });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /** POST /api/users/me/experiences */
  addExperience: async (req, res) => {
    try {
      const userId = req.user?.id || req.user?.userId;
      const user = await userModel.getById(userId);
      if (!user) return res.status(404).json({ success: false, message: 'Kullanıcı bulunamadı.' });

      const { company, position, startDate, endDate, description } = req.body || {};
      if (!company || !position) {
        return res.status(400).json({ success: false, message: 'Şirket ve pozisyon alanları zorunludur.' });
      }

      const item = {
        id: `exp-${crypto.randomUUID().slice(0, 8)}`,
        company: String(company).trim(),
        position: String(position).trim(),
        startDate: String(startDate || '').trim(),
        endDate: String(endDate || 'Devam Ediyor').trim(),
        description: description ? String(description).trim() : null
      };

      const experiences = [...(Array.isArray(user.experiences) ? user.experiences : []), item];
      await userModel.patch(userId, { experiences });
      return res.status(201).json({ success: true, data: item, experiences });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /** PATCH /api/users/me/experiences/:expId */
  updateExperience: async (req, res) => {
    try {
      const userId = req.user?.id || req.user?.userId;
      const user = await userModel.getById(userId);
      if (!user) return res.status(404).json({ success: false, message: 'Kullanıcı bulunamadı.' });

      const experiences = Array.isArray(user.experiences) ? [...user.experiences] : [];
      const idx = experiences.findIndex((e) => e.id === req.params.expId);
      if (idx === -1) return res.status(404).json({ success: false, message: 'Deneyim kaydı bulunamadı.' });

      const { company, position, startDate, endDate, description } = req.body || {};
      experiences[idx] = {
        ...experiences[idx],
        ...(company !== undefined && { company: String(company).trim() }),
        ...(position !== undefined && { position: String(position).trim() }),
        ...(startDate !== undefined && { startDate: String(startDate).trim() }),
        ...(endDate !== undefined && { endDate: String(endDate).trim() || 'Devam Ediyor' }),
        ...(description !== undefined && { description: description ? String(description).trim() : null })
      };

      await userModel.patch(userId, { experiences });
      return res.status(200).json({ success: true, data: experiences[idx], experiences });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /** DELETE /api/users/me/experiences/:expId */
  deleteExperience: async (req, res) => {
    try {
      const userId = req.user?.id || req.user?.userId;
      const user = await userModel.getById(userId);
      if (!user) return res.status(404).json({ success: false, message: 'Kullanıcı bulunamadı.' });

      const current = Array.isArray(user.experiences) ? user.experiences : [];
      if (!current.some((e) => e.id === req.params.expId)) {
        return res.status(404).json({ success: false, message: 'Deneyim kaydı bulunamadı.' });
      }
      const experiences = current.filter((e) => e.id !== req.params.expId);
      await userModel.patch(userId, { experiences });
      return res.status(200).json({ success: true, experiences });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /** PUT /api/users/me/skills */
  updateSkills: async (req, res) => {
    try {
      const userId = req.user?.id || req.user?.userId;
      const user = await userModel.getById(userId);
      if (!user) return res.status(404).json({ success: false, message: 'Kullanıcı bulunamadı.' });

      const rawSkills = req.body?.skills;
      const skillsArray = Array.isArray(rawSkills)
        ? rawSkills
        : String(rawSkills || '').split(',').map((s) => s.trim()).filter(Boolean);
      const seenLower = new Set();
      const uniqueSkills = [];
      for (const s of skillsArray) {
        const clean = String(s).trim();
        if (!clean) continue;
        const lower = clean.toLowerCase();
        if (!seenLower.has(lower)) {
          seenLower.add(lower);
          uniqueSkills.push(clean);
        }
      }

      const patchData = { skills: uniqueSkills };
      if (req.body?.bio !== undefined) {
        patchData.bio = String(req.body.bio || '').trim() || null;
      }

      await userModel.patch(userId, patchData);
      return res.status(200).json({ success: true, skills: uniqueSkills, bio: patchData.bio ?? user.bio });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
};

export default ApiUserController;
