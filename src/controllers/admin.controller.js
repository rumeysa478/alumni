/**
 * @file src/controllers/admin.controller.js
 * @description Yönetici Paneli Kontrolcüsü (Admin Panel Controller)
 * @author Rumeysa Aydın
 */

import prisma from '../database/prisma.js';
import userModel from '../models/user.model.js';
import alumniProfileModel from '../models/alumniProfile.model.js';
import domainEventBus, { RoleAssignedEvent } from '../events/domainEvents.js';
import mailService from '../services/mail.service.js';

export const AdminController = {
  /**
   * Özet İstatistikler ve Metrikler
   * GET /api/admin/stats
   */
  getStats: async (req, res) => {
    try {
      let allUsers = [];

      try {
        if (prisma && prisma.user) {
          allUsers = await prisma.user.findMany({
            select: {
              id: true,
              role: true,
              department: true,
              isVerified: true,
              isActive: true
            }
          });
        }
      } catch (err) {
        // Prisma fallback
      }

      if (!allUsers || allUsers.length === 0) {
        allUsers = await userModel.getAll();
      }

      const totalUsers = allUsers.length;
      const roles = {
        STUDENT: 0,
        ALUMNI: 0,
        ADMIN: 0
      };

      const departmentMap = {};
      let verifiedCount = 0;
      let activeCount = 0;

      allUsers.forEach((u) => {
        const role = String(u.role || '').toUpperCase();
        if (roles[role] !== undefined) {
          roles[role]++;
        }

        const dept = (u.department || 'Belirtilmemiş').trim();
        if (dept) {
          departmentMap[dept] = (departmentMap[dept] || 0) + 1;
        }

        const isVerified = u.isVerified !== undefined ? u.isVerified : (u.is_verified !== undefined ? u.is_verified : false);
        if (isVerified) verifiedCount++;

        const isActive = u.isActive !== undefined ? u.isActive : (u.is_active !== undefined ? u.is_active : true);
        if (isActive) activeCount++;
      });

      const departments = Object.entries(departmentMap)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count);

      return res.status(200).json({
        success: true,
        data: {
          totalUsers,
          roles,
          departments,
          verifiedCount,
          activeCount
        }
      });
    } catch (error) {
      console.error('Admin getStats hatası:', error);
      return res.status(500).json({
        success: false,
        error: 'Internal Server Error',
        message: 'İstatistikler alınırken sunucu hatası oluştu.'
      });
    }
  },

  /**
   * Arama ve Filtreleme Destekli Kullanıcı Listesi
   * GET /api/admin/users
   */
  getUsers: async (req, res) => {
    try {
      const { search, role, department, graduationYear } = req.query;

      let users = [];

      try {
        if (prisma && prisma.user) {
          const where = {};

          if (role) {
            where.role = String(role).toUpperCase();
          }

          if (department) {
            where.department = { contains: String(department), mode: 'insensitive' };
          }

          if (graduationYear) {
            where.graduationYear = parseInt(String(graduationYear), 10);
          }

          if (search) {
            const q = String(search).trim();
            where.OR = [
              { fullName: { contains: q, mode: 'insensitive' } },
              { firstName: { contains: q, mode: 'insensitive' } },
              { lastName: { contains: q, mode: 'insensitive' } },
              { email: { contains: q, mode: 'insensitive' } }
            ];
          }

          const dbUsers = await prisma.user.findMany({
            where,
            include: { profile: true },
            orderBy: { id: 'asc' }
          });

          if (dbUsers && dbUsers.length > 0) {
            users = dbUsers.map((u) => ({
              id: u.id,
              fullName: u.fullName || `${u.firstName || ''} ${u.lastName || ''}`.trim(),
              firstName: u.firstName,
              lastName: u.lastName,
              email: u.email,
              role: u.role,
              department: u.department,
              graduationYear: u.graduationYear,
              studentNumber: u.studentNumber,
              isVerified: u.isVerified,
              isActive: u.isActive,
              currentCompany: u.profile?.currentCompany || null,
              currentPosition: u.profile?.currentPosition || u.profile?.currentTitle || null,
              linkedinUrl: u.profile?.linkedinUrl || u.linkedinUrl || null,
              createdAt: u.createdAt
            }));
          }
        }
      } catch (err) {
        // Prisma fallback
      }

      if (!users || users.length === 0) {
        const filters = {};
        if (search) filters.search = search;
        if (role) filters.role = role;
        if (department) filters.department = department;

        const memoryUsers = await userModel.getAll(filters);

        users = await Promise.all(
          memoryUsers.map(async (u) => {
            let profile = null;
            try {
              profile = await alumniProfileModel.getByUserId(u.id);
            } catch {
              // ignore
            }

            return {
              id: u.id,
              fullName: u.fullName || u.full_name || `${u.first_name || ''} ${u.last_name || ''}`.trim(),
              firstName: u.first_name,
              lastName: u.last_name,
              email: u.email,
              role: u.role,
              department: u.department,
              graduationYear: u.graduation_year || u.graduationYear,
              studentNumber: u.student_number || u.studentNumber,
              isVerified: u.is_verified !== undefined ? u.is_verified : true,
              isActive: u.is_active !== undefined ? u.is_active : true,
              currentCompany: profile?.current_company || profile?.currentCompany || null,
              currentPosition: profile?.current_position || profile?.current_title || profile?.currentPosition || null,
              linkedinUrl: profile?.linkedin_url || profile?.linkedinUrl || u.linkedin_url || null,
              createdAt: u.created_at
            };
          })
        );

        if (graduationYear) {
          const gy = parseInt(String(graduationYear), 10);
          users = users.filter((u) => u.graduationYear === gy);
        }
      }

      return res.status(200).json({
        success: true,
        count: users.length,
        users
      });
    } catch (error) {
      console.error('Admin getUsers hatası:', error);
      return res.status(500).json({
        success: false,
        error: 'Internal Server Error',
        message: 'Kullanıcı listesi alınırken hata oluştu.'
      });
    }
  },

  /**
   * Kullanıcı Bilgilerini ve Rolünü Güncelleme
   * PATCH /api/admin/users/:id
   */
  updateUser: async (req, res) => {
    try {
      const targetId = parseInt(req.params.id, 10);
      const adminId = parseInt(req.user?.id || req.user?.userId, 10);

      if (isNaN(targetId)) {
        return res.status(400).json({
          success: false,
          error: 'Bad Request',
          message: 'Geçersiz kullanıcı kimliği (ID).'
        });
      }

      // 1. Hedef Kullanıcıyı Bul
      let targetUser = await userModel.getById(targetId);
      if (!targetUser) {
        return res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Kullanıcı bulunamadı.'
        });
      }

      const payload = req.body || {};
      const newRole = payload.role ? String(payload.role).toUpperCase().trim() : undefined;

      // 2. Güvenlik Değişmezi (Admin Invariant):
      // Tek kalan yöneticinin ADMIN rolü kaldırılamaz (Self-demotion & Last Admin Safeguard)
      if (targetUser.role === 'ADMIN' && newRole && newRole !== 'ADMIN') {
        const allUsers = await userModel.getAll();
        const activeAdmins = allUsers.filter(
          (u) => u.role === 'ADMIN' && (u.is_active !== false && u.isActive !== false)
        );

        if (activeAdmins.length <= 1) {
          return res.status(400).json({
            success: false,
            error: 'Bad Request',
            message: 'Sistemde en az 1 aktif yönetici bulunmalıdır. Son yöneticinin yetkisi kaldırılamaz.'
          });
        }
      }

      // 3. E-Posta Çakışma Kontrolü
      if (payload.email) {
        const cleanEmail = String(payload.email).trim().toLowerCase();
        if (cleanEmail !== targetUser.email.toLowerCase()) {
          const existingWithEmail = await userModel.getByEmail(cleanEmail);
          if (existingWithEmail && existingWithEmail.id !== targetId) {
            return res.status(409).json({
              success: false,
              error: 'Conflict',
              message: 'Bu e-posta adresi başka bir kullanıcı tarafından kullanılıyor.'
            });
          }
        }
      }

      // 4. İsim Ayrıştırma
      let fn = payload.firstName || payload.first_name;
      let ln = payload.lastName || payload.last_name;
      const fnInput = payload.fullName || payload.full_name;
      if (fnInput) {
        const parts = String(fnInput).trim().split(/\s+/);
        fn = parts[0] || '';
        ln = parts.slice(1).join(' ') || '';
      }

      const updateData = {};
      if (payload.email) updateData.email = String(payload.email).trim().toLowerCase();
      if (newRole) updateData.role = newRole;
      if (fn !== undefined) updateData.first_name = fn;
      if (ln !== undefined) updateData.last_name = ln;
      if (fnInput !== undefined) updateData.fullName = fnInput;
      if (payload.department !== undefined) updateData.department = String(payload.department).trim();
      if (payload.graduationYear !== undefined || payload.graduation_year !== undefined) {
        const gy = payload.graduationYear !== undefined ? payload.graduationYear : payload.graduation_year;
        updateData.graduation_year = parseInt(gy, 10) || null;
      }
      if (payload.studentNumber !== undefined || payload.student_number !== undefined) {
        updateData.student_number = payload.studentNumber || payload.student_number || null;
      }
      if (payload.isActive !== undefined || payload.is_active !== undefined) {
        const act = payload.isActive !== undefined ? payload.isActive : payload.is_active;
        updateData.is_active = Boolean(act);
      }

      // 5. User Model ve Veritabanı Güncellemesi
      const updatedUser = await userModel.patch(targetId, updateData);

      // Prisma üzerinden de güncelleme dene
      try {
        if (prisma && prisma.user) {
          await prisma.user.update({
            where: { id: targetId },
            data: {
              ...(updateData.email && { email: updateData.email }),
              ...(updateData.role && { role: updateData.role }),
              ...(updateData.first_name && { firstName: updateData.first_name }),
              ...(updateData.last_name && { lastName: updateData.last_name }),
              ...(updateData.fullName && { fullName: updateData.fullName }),
              ...(updateData.department && { department: updateData.department }),
              ...(updateData.graduation_year !== undefined && { graduationYear: updateData.graduation_year }),
              ...(updateData.student_number !== undefined && { studentNumber: updateData.student_number }),
              ...(updateData.is_active !== undefined && { isActive: updateData.is_active })
            }
          });
        }
      } catch {
        // ignore
      }

      // 6. Profil Bilgilerini Güncelleme (currentCompany, currentPosition, linkedinUrl)
      const company = payload.currentCompany || payload.current_company;
      const position = payload.currentPosition || payload.current_position || payload.currentTitle;
      const linkedin = payload.linkedinUrl || payload.linkedin_url;

      let profile = null;
      try {
        profile = await alumniProfileModel.getByUserId(targetId);
        if (company !== undefined || position !== undefined || linkedin !== undefined) {
          if (profile) {
            profile = await alumniProfileModel.updateByUserId(targetId, {
              ...(company !== undefined && { current_company: company }),
              ...(position !== undefined && { current_title: position }),
              ...(linkedin !== undefined && { linkedin_url: linkedin })
            });
          } else {
            profile = await alumniProfileModel.create({
              user_id: targetId,
              current_company: company || '',
              current_title: position || '',
              linkedin_url: linkedin || ''
            });
          }
        }
      } catch {
        // ignore
      }

      // 6.5 Rol Değişikliği Olduysa RoleAssigned Domain Event Yayınla (Mailtrap bildirimini tetikler)
      if (newRole && newRole !== targetUser.role) {
        domainEventBus.publish(
          new RoleAssignedEvent(
            {
              userId: updatedUser.id,
              email: updatedUser.email,
              fullName:
                updatedUser.fullName ||
                updatedUser.full_name ||
                `${updatedUser.first_name || ''} ${updatedUser.last_name || ''}`.trim(),
              oldRole: targetUser.role,
              newRole,
              assignedBy: req.user?.email || `Admin #${adminId}`
            },
            { source: 'api/admin/users/:id' }
          )
        );
      }

      // 7. Sanitized Yanıt
      const sanitizedUser = {
        id: updatedUser.id,
        fullName: updatedUser.fullName || updatedUser.full_name || `${updatedUser.first_name || ''} ${updatedUser.last_name || ''}`.trim(),
        firstName: updatedUser.first_name,
        lastName: updatedUser.last_name,
        email: updatedUser.email,
        role: updatedUser.role,
        department: updatedUser.department,
        graduationYear: updatedUser.graduation_year || updatedUser.graduationYear,
        studentNumber: updatedUser.student_number || updatedUser.studentNumber,
        isVerified: updatedUser.is_verified,
        isActive: updatedUser.is_active !== undefined ? updatedUser.is_active : true,
        currentCompany: profile?.current_company || profile?.currentCompany || null,
        currentPosition: profile?.current_position || profile?.current_title || profile?.currentPosition || null,
        linkedinUrl: profile?.linkedin_url || profile?.linkedinUrl || updatedUser.linkedin_url || null
      };

      return res.status(200).json({
        success: true,
        message: 'Kullanıcı başarıyla güncellendi.',
        user: sanitizedUser
      });
    } catch (error) {
      console.error('Admin updateUser hatası:', error);
      return res.status(500).json({
        success: false,
        error: 'Internal Server Error',
        message: 'Kullanıcı güncellenirken sunucu hatası oluştu.'
      });
    }
  },

  /**
   * Kullanıcı Hesabını Silme
   * DELETE /api/admin/users/:id
   */
  deleteUser: async (req, res) => {
    try {
      const targetId = parseInt(req.params.id, 10);
      const adminId = parseInt(req.user?.id || req.user?.userId, 10);

      if (isNaN(targetId)) {
        return res.status(400).json({
          success: false,
          error: 'Bad Request',
          message: 'Geçersiz kullanıcı kimliği (ID).'
        });
      }

      // 1. Kendi Hesabını Silme Engeli (Self-deletion prevention)
      if (targetId === adminId) {
        return res.status(400).json({
          success: false,
          error: 'Bad Request',
          message: 'Kendi yönetici hesabınızı silemezsiniz.'
        });
      }

      // 2. Hedef Kullanıcıyı Bul
      const targetUser = await userModel.getById(targetId);
      if (!targetUser) {
        return res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Silinmek istenen kullanıcı bulunamadı.'
        });
      }

      // 3. Son Yönetici Silinemez Engeli (Last Admin Invariant)
      if (targetUser.role === 'ADMIN') {
        const allUsers = await userModel.getAll();
        const adminCount = allUsers.filter((u) => u.role === 'ADMIN').length;
        if (adminCount <= 1) {
          return res.status(400).json({
            success: false,
            error: 'Bad Request',
            message: 'Sistemdeki son yönetici hesabı silinemez.'
          });
        }
      }

      // 4. Veritabanından ve Modelden Silme
      try {
        if (prisma && prisma.user) {
          await prisma.user.delete({ where: { id: targetId } });
        }
      } catch {
        // ignore
      }

      await userModel.delete(targetId);

      return res.status(200).json({
        success: true,
        message: 'Kullanıcı hesabı başarıyla silindi.'
      });
    } catch (error) {
      console.error('Admin deleteUser hatası:', error);
      return res.status(500).json({
        success: false,
        error: 'Internal Server Error',
        message: 'Kullanıcı silinirken sunucu hatası oluştu.'
      });
    }
  },

  /**
   * Mailtrap / E-Posta Entegrasyonu Test Gönderimi
   * POST /api/admin/mail/test
   */
  sendTestMail: async (req, res) => {
    try {
      const to = String(req.body?.to || req.user?.email || '').trim();
      if (!to) {
        return res.status(400).json({
          success: false,
          error: 'Bad Request',
          message: 'Alıcı e-posta adresi (to) zorunludur.'
        });
      }

      const subject = String(req.body?.subject || 'CONNEXT Mailtrap Entegrasyon Testi').trim();
      const text = String(
        req.body?.text ||
          `Merhaba,\n\nBu mesaj CONNEXT Mezun Takip Sistemi Mailtrap servisi (${mailService.getProviderName()}) tarafından başarıyla iletilmiştir.`
      ).trim();

      const result = await mailService.sendMail({
        to,
        subject,
        text,
        category: 'Mailtrap Integration Test'
      });

      return res.status(200).json({
        success: result.success,
        provider: result.provider,
        sandbox: Boolean(result.sandbox),
        fallback: Boolean(result.fallback),
        message: result.fallback
          ? 'Mailtrap kimlik bilgileri tanımlı olmadığından güvenli fallback (ConsoleMailAdapter) kullanıldı.'
          : 'Test e-postası Mailtrap üzerinden başarıyla gönderildi.',
        data: result
      });
    } catch (error) {
      console.error('Admin sendTestMail hatası:', error);
      return res.status(500).json({
        success: false,
        error: 'Internal Server Error',
        message: 'Test e-postası gönderilirken hata oluştu.'
      });
    }
  }
};

export default AdminController;
