/**
 * @file src/database/prisma.js
 * @description Prisma Client Singleton with Driver Adapter
 * @author Rumeysa Aydın
 */

import pkg from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { pool } from './connection.js';
import { config } from '../config/environment.js';

const { PrismaClient } = pkg;

let prismaInstance = null;

if (!config.useLocalStorage) {
  try {
    const adapter = new PrismaPg(pool);
    prismaInstance = new PrismaClient({ adapter });
  } catch {
    // Graceful fallback if database or adapter fails
    prismaInstance = null;
  }
}

export const prisma = prismaInstance;
export default prisma;
