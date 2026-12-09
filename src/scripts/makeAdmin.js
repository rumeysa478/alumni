/**
 * @file src/scripts/makeAdmin.js
 * @description Kullanıcı hesabına ADMIN rolü atayan veya hesabı oluşturan CLI betiği
 * @example npm run make-admin -- rumeysa.aydin@ogr.iu.edu.tr
 * @author Rumeysa Aydın
 */

import 'dotenv/config';
import bcrypt from 'bcryptjs';
import prisma from '../database/prisma.js';
import userModel from '../models/user.model.js';
import mailService from '../services/mail.service.js';

const APP_BASE_URL = String(
  process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5000'
).replace(/\/+$/, '');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function makeAdmin() {
  const args = process.argv.slice(2);
  const emailArg = args[0];

  if (!emailArg || !emailArg.trim()) {
    console.error(`
==============================================================
❌ HATA: Lütfen bir e-posta adresi belirtin.
==============================================================
Kullanım:
  npm run make-admin -- <kullanici_epostasi>

Örnekler:
  npm run make-admin -- rumeysa.aydin@ogr.iu.edu.tr
  npm run make-admin -- rumeysa.aydin@alumni.edu
==============================================================
`);
    process.exit(1);
  }

  const email = emailArg.trim().toLowerCase();

  if (!EMAIL_REGEX.test(email)) {
    console.error(`
==============================================================
❌ HATA: Geçersiz e-posta biçimi ('${email}').
Lütfen geçerli bir e-posta adresi giriniz.
==============================================================
`);
    process.exit(1);
  }

  console.log(`🔍 '${email}' kullanıcısı kontrol ediliyor...`);

  let targetUser = null;

  // 1. Prisma ORM üzerinden kontrol (PostgreSQL aktif ise)
  try {
    if (prisma && prisma.user) {
      targetUser = await prisma.user.findUnique({ where: { email } });
    }
  } catch {
    // Prisma bağlantısı yoksa yerel kalıcı depolamaya geçilir
  }

  // 2. Persistent Model üzerinden kontrol (data/users.json)
  if (!targetUser) {
    targetUser = await userModel.getByEmail(email);
  }

  // -------------------------------------------------------------
  // DURUM A: Kullanıcı sistemde mevcut -> Rolünü ADMIN olarak güncelle
  // -------------------------------------------------------------
  if (targetUser) {
    let updatedUser = null;

    // Persistent storage güncellemesi
    try {
      updatedUser = await userModel.patch(targetUser.id, {
        role: 'ADMIN',
        is_active: true,
        is_verified: true,
        verification_status: 'VERIFIED'
      });
    } catch (err) {
      console.warn('⚠️  Model güncelleme uyarısı:', err.message);
    }

    // Prisma varsa DB'de de güncelle
    try {
      if (prisma && prisma.user) {
        await prisma.user.update({
          where: { email },
          data: { role: 'ADMIN', isActive: true, isVerified: true }
        });
      }
    } catch {
      // ignore
    }

    const finalUser = updatedUser || targetUser;
    const name = finalUser.fullName || finalUser.full_name || `${finalUser.first_name || ''} ${finalUser.last_name || ''}`.trim() || 'Kullanıcı';

    await mailService.sendRoleAssignedEmail({
      to: finalUser.email,
      fullName: name,
      oldRole: targetUser.role,
      newRole: 'ADMIN',
      assignedBy: 'CLI (npm run make-admin)'
    });

    console.log(`
==============================================================
👑 CONNEXT YÖNETİCİ ATAMA ARACI (MAKE-ADMIN CLI)
==============================================================
✅ BAŞARILI: Mevcut kullanıcı ADMIN rolüne terfi ettirildi!
   • Kullanıcı ID : ${finalUser.id}
   • Ad Soyad     : ${name}
   • E-Posta      : ${finalUser.email}
   • Güncel Rol   : ADMIN
   • Bölüm        : ${finalUser.department || 'Belirtilmemiş'}
   • Depolama     : data/users.json (Kalıcı Yerel Depolama)
==============================================================
🎉 Kullanıcı artık ${APP_BASE_URL}/admin paneline erişebilir.
`);
    process.exit(0);
  }

  // -------------------------------------------------------------
  // DURUM B: Kullanıcı sistemde henüz kayıtlı değil -> Otomatik oluştur ve ADMIN yap
  // -------------------------------------------------------------
  console.log(`ℹ️  '${email}' adresiyle kayıtlı kullanıcı bulunamadı.`);
  console.log(`✨ Yeni bir yönetici hesabı oluşturuluyor ve ADMIN rolü atanıyor...`);

  try {
    const rawName = email.split('@')[0].replace(/[._-]/g, ' ');
    const nameParts = rawName.split(/\s+/).filter(Boolean);
    const firstName = nameParts[0] ? nameParts[0].charAt(0).toUpperCase() + nameParts[0].slice(1) : 'Sistem';
    const lastName = nameParts[1] ? nameParts[1].charAt(0).toUpperCase() + nameParts[1].slice(1) : 'Yöneticisi';
    const fullName = `${firstName} ${lastName}`;
    const defaultPassword = 'Password123!';
    const passwordHash = await bcrypt.hash(defaultPassword, 10);
    const nowIso = new Date().toISOString();

    const createdUser = await userModel.create({
      email,
      password: defaultPassword,
      password_hash: passwordHash,
      first_name: firstName,
      last_name: lastName,
      full_name: fullName,
      fullName: fullName,
      role: 'ADMIN',
      department: 'Rektörlük / Bilgi İşlem Daire Başkanlığı',
      graduation_year: 2024,
      graduationYear: 2024,
      verification_status: 'VERIFIED',
      verificationStatus: 'VERIFIED',
      is_verified: true,
      is_active: true,
      isActive: true,
      kvkk_accepted: true,
      kvkkAccepted: true,
      kvkk_accepted_at: nowIso
    });

    console.log(`
==============================================================
👑 CONNEXT YÖNETİCİ ATAMA ARACI (MAKE-ADMIN CLI)
==============================================================
✅ BAŞARILI: Yeni yönetici hesabı oluşturuldu ve ADMIN rolü atandı!
   • Kullanıcı ID : ${createdUser.id}
   • Ad Soyad     : ${fullName}
   • E-Posta      : ${createdUser.email}
   • Geçici Şifre : ${defaultPassword}
   • Güncel Rol   : ADMIN
   • Bölüm        : ${createdUser.department}
   • Depolama     : data/users.json (Kalıcı Yerel Depolama)
--------------------------------------------------------------
💡 Bu e-posta ve şifreyle hemen giriş yapabilirsiniz:
   👉 Giriş Sayfası  : ${APP_BASE_URL}/login
   👉 Yönetici Paneli: ${APP_BASE_URL}/admin
==============================================================
`);
    process.exit(0);
  } catch (err) {
    console.error('❌ Kullanıcı oluşturulurken hata:', err.message);
    process.exit(1);
  }
}

makeAdmin().catch((err) => {
  console.error('❌ Beklenmeyen bir hata oluştu:', err);
  process.exit(1);
});
