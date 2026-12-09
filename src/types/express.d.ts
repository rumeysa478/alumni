import { Role } from '@prisma/client';

export type UserRole = Role;

export interface AuthenticatedUser {
  /**
   * Kullanıcının tekil kimliği (String representation)
   */
  id: string;

  /**
   * Doğrulanmış e-posta adresi
   */
  email: string;

  /**
   * Sistem rolü (STUDENT, ALUMNI, ADMIN)
   */
  role: Role;

  /**
   * Sayısal veya alternatif ID desteği (Geriye dönük uyumluluk)
   */
  userId?: number | string;

  /**
   * Kullanıcının tam adı
   */
  fullName?: string;

  /**
   * Kullanıcı aktiflik durumu
   */
  isActive?: boolean;

  /**
   * Akademik bölüm
   */
  department?: string | null;

  /**
   * Mezuniyet yılı (beklenen veya fiili)
   */
  graduationYear?: number | null;

  /**
   * Öğrenci numarası
   */
  studentNumber?: string | null;

  /**
   * Doğrulama statüsü
   */
  isVerified?: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export {};
