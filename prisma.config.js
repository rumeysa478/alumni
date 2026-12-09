// prisma.config.js
import dotenv from 'dotenv';
dotenv.config();

export default {
  datasource: {
    url: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/alumni_db?schema=public'
  }
};
