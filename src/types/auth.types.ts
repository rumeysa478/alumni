/**
 * @file src/types/auth.types.ts
 * @description Authentication & RBAC TypeScript Type Definitions
 * @author Rumeysa Aydın
 */

import { Role } from '@prisma/client';

export { Role };

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: Role;
  userId?: number | string;
  fullName?: string;
  isActive?: boolean;
  department?: string | null;
  graduationYear?: number | null;
  studentNumber?: string | null;
  isVerified?: boolean;
}

export interface JwtTokenPayload {
  userId?: number | string;
  id?: number | string;
  email: string;
  role: Role;
  fullName?: string;
  department?: string | null;
  graduationYear?: number | null;
  studentNumber?: string | null;
  isVerified?: boolean;
  iat?: number;
  exp?: number;
}
