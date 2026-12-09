/**
 * @file src/middleware/auth.middleware.ts
 * @description JWT Kimlik Doğrulama ve Rol Tabanlı Yetkilendirme (RBAC) Middleware Katmanı
 * @author Rumeysa Aydın
 */

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import prisma from '../database/prisma.js';
import userModel from '../models/user.model.js';
import { AuthenticatedUser, JwtTokenPayload } from '../types/auth.types.js';

export const JWT_SECRET: string = process.env.JWT_SECRET || 'connext-jwt-secret-key-2026-super-secure';
export const AUTH_COOKIE_NAME: string = 'connext_token';

/**
 * Kullanıcı için JWT Token üretir
 */
export function generateAuthToken(
  user: {
    id?: number | string;
    userId?: number | string;
    email: string;
    role: Role | string;
    full_name?: string;
    fullName?: string;
    first_name?: string;
    last_name?: string;
    department?: string;
    graduation_year?: number;
    graduationYear?: number;
  },
  rememberMe: boolean = false
): string {
  const payload: JwtTokenPayload = {
    userId: user.id || user.userId,
    id: user.id || user.userId,
    email: user.email,
    role: user.role as Role,
    fullName: user.full_name || user.fullName || `${user.first_name || ''} ${user.last_name || ''}`.trim(),
    department: user.department,
    graduationYear: user.graduation_year || user.graduationYear
  };

  const expiresIn = rememberMe ? '30d' : '24h';
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
}

/**
 * Token doğrular ve çözülmüş yükü döner
 */
export function verifyAuthToken(token: string): JwtTokenPayload | null {
  try {
    if (!token) return null;
    return jwt.verify(token, JWT_SECRET) as JwtTokenPayload;
  } catch {
    return null;
  }
}

/**
 * 1. Global Non-blocking Token Decoder (Sayfa yüklemelerinde currentUser tespiti)
 */
export function authenticateToken(req: Request, res: Response, next: NextFunction): void {
  try {
    let token: string | null = null;

    if (req.cookies && req.cookies[AUTH_COOKIE_NAME]) {
      token = req.cookies[AUTH_COOKIE_NAME];
    }

    if (!token && req.headers.authorization) {
      const parts = req.headers.authorization.split(' ');
      if (parts.length === 2 && parts[0].toLowerCase() === 'bearer') {
        token = parts[1];
      }
    }

    if (token) {
      const decoded = verifyAuthToken(token);
      if (decoded) {
        const userObj: AuthenticatedUser = {
          id: String(decoded.id || decoded.userId),
          userId: decoded.userId || decoded.id,
          email: decoded.email,
          role: decoded.role,
          fullName: decoded.fullName,
          department: decoded.department,
          graduationYear: decoded.graduationYear
        };
        req.user = userObj;
        res.locals.currentUser = userObj;
      } else {
        req.user = undefined;
        res.locals.currentUser = null;
      }
    } else {
      req.user = undefined;
      res.locals.currentUser = null;
    }
  } catch {
    req.user = undefined;
    res.locals.currentUser = null;
  }

  next();
}

/**
 * 2. Authentication Middleware (`authenticate`)
 * - Cookie veya Authorization Bearer token'dan JWT doğrulaması yapar.
 * - PostgreSQL/Prisma (ve model fallback) üzerinden kullanıcının aktifliğini teyit eder.
 * - Başarısız durumda 401 Unauthorized döner.
 */
export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void | Response> {
  try {
    let token: string | null = null;

    // 1. HTTP-Only Cookie kontrolü
    if (req.cookies && req.cookies[AUTH_COOKIE_NAME]) {
      token = req.cookies[AUTH_COOKIE_NAME];
    }

    // 2. Authorization Header (Bearer token) kontrolü
    if (!token && req.headers.authorization) {
      const parts = req.headers.authorization.split(' ');
      if (parts.length === 2 && parts[0].toLowerCase() === 'bearer') {
        token = parts[1];
      }
    }

    // Token yoksa 401 ("Oturum açmanız gerekiyor")
    if (!token) {
      const isApi = req.originalUrl?.startsWith('/api') || !req.accepts?.('html');
      if (isApi) {
        return res.status(401).json({
          success: false,
          error: 'Unauthorized',
          message: 'Oturum açmanız gerekiyor'
        });
      }
      const returnUrl = encodeURIComponent(req.originalUrl || '/');
      return res.redirect(`/login?error=Lütfen+önce+giriş+yapınız&redirect=${returnUrl}`);
    }

    // Token geçersiz veya süresi dolmuşsa 401 ("Geçersiz veya süresi dolmuş oturum")
    const decoded = verifyAuthToken(token);
    if (!decoded) {
      const isApi = req.originalUrl?.startsWith('/api') || !req.accepts?.('html');
      if (isApi) {
        return res.status(401).json({
          success: false,
          error: 'Unauthorized',
          message: 'Geçersiz veya süresi dolmuş oturum'
        });
      }
      return res.redirect('/login?error=Oturumunuz+sonlandı,+lütfen+tekrar+giriş+yapınız');
    }

    // Kullanıcının veritabanında (Prisma) veya model deposunda varlığını ve aktifliğini kontrol et
    let user: any = null;
    const rawId = decoded.userId || decoded.id;

    try {
      const numericId = parseInt(String(rawId), 10);
      if (prisma && prisma.user && !isNaN(numericId)) {
        user = await prisma.user.findUnique({
          where: { id: numericId }
        });
      }
    } catch {
      // Prisma bağlantısı yoksa (örn. test in-memory modu) fallback devam eder
    }

    if (!user && userModel && rawId !== undefined) {
      user = await userModel.getById(rawId);
    }

    if (user) {
      const isActive = user.isActive !== undefined ? user.isActive : (user.is_active !== undefined ? user.is_active : true);
      if (!isActive) {
        return res.status(401).json({
          success: false,
          error: 'Unauthorized',
          message: 'Geçersiz veya süresi dolmuş oturum'
        });
      }
    } else if (!decoded.email || !decoded.role) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Geçersiz veya süresi dolmuş oturum'
      });
    }

    const effectiveUser = user || decoded;
    const authenticatedUser: AuthenticatedUser = {
      id: String(effectiveUser.id || rawId),
      userId: effectiveUser.id || rawId,
      email: effectiveUser.email || decoded.email,
      role: (effectiveUser.role || decoded.role) as Role,
      fullName: effectiveUser.fullName || effectiveUser.full_name || decoded.fullName || '',
      department: effectiveUser.department || decoded.department || null,
      graduationYear: effectiveUser.graduationYear || effectiveUser.graduation_year || decoded.graduationYear || null,
      studentNumber: effectiveUser.studentNumber || effectiveUser.student_number || decoded.studentNumber || null,
      isVerified: effectiveUser.isVerified !== undefined ? effectiveUser.isVerified : (effectiveUser.is_verified !== undefined ? effectiveUser.is_verified : true),
      isActive: true
    };

    req.user = authenticatedUser;
    res.locals.currentUser = authenticatedUser;
    next();
  } catch {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized',
      message: 'Geçersiz veya süresi dolmuş oturum'
    });
  }
}

/**
 * 3. Role-Based Authorization Middleware (`authorizeRoles`)
 * - Kullanıcının yetkili sistem rollerinden birine sahip olup olmadığını denetler.
 * - Yetersiz yetkide 403 Forbidden ("Bu işlem için yetkiniz bulunmamaktadır") döner.
 */
export function authorizeRoles(...roles: (Role | string | (Role | string)[])[]) {
  const allowedRoles = roles.flat().map(r => String(r).toUpperCase());

  return (req: Request, res: Response, next: NextFunction): void | Response => {
    if (!req.user) {
      const isApi = req.originalUrl?.startsWith('/api') || !req.accepts?.('html');
      if (isApi) {
        return res.status(401).json({
          success: false,
          error: 'Unauthorized',
          message: 'Oturum açmanız gerekiyor'
        });
      }
      return res.redirect('/login');
    }

    const userRole = String(req.user.role).toUpperCase();

    if (!allowedRoles.includes(userRole)) {
      const isApi = req.originalUrl?.startsWith('/api') || !req.accepts?.('html');
      if (isApi) {
        return res.status(403).json({
          success: false,
          error: 'Forbidden',
          message: 'Bu işlem için yetkiniz bulunmamaktadır'
        });
      }
      return res.redirect('/404?reason=Yetkisiz+erişim');
    }

    next();
  };
}

// Geriye dönük uyumluluk takma adları (Backwards Compatibility Aliases)
export const requireAuth = authenticate;
export const requireRole = authorizeRoles;

export default {
  JWT_SECRET,
  AUTH_COOKIE_NAME,
  generateAuthToken,
  verifyAuthToken,
  authenticateToken,
  authenticate,
  authorizeRoles,
  requireAuth,
  requireRole
};
