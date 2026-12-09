/**
 * @file src/models/user.model.js
 * @description PostgreSQL Veritabanı ve In-Memory Hibrit Kullanıcı Modeli (Database Connected User Model)
 */

import fs from 'fs';
import path from 'path';
import pool from '../database/connection.js';
import { config } from '../config/environment.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_ROLES = ['STUDENT', 'ALUMNI', 'ADMIN'];

class UserModel {
  constructor() {
    this.dataDir = path.resolve(process.cwd(), 'data');
    this.filePath = path.join(this.dataDir, 'users.json');
    this.inMemoryUsers = [];
    this.nextId = 1;
    this.isTestEnv = process.env.NODE_ENV === 'test' ||
      process.execArgv.includes('--test') ||
      process.argv.includes('--test') ||
      Boolean(process.env.NODE_TEST_CONTEXT) ||
      (Boolean(process.argv[1]) && /[\\/]test[\\/].+\.test\.[jt]s$/.test(process.argv[1]));

    this.initStorage();
  }

  /**
   * Kalıcı depolama alanını (data/users.json) başlatır veya yükler
   */
  initStorage() {
    if (this.isTestEnv) {
      this.seedInitialData();
      return;
    }

    try {
      if (!fs.existsSync(this.dataDir)) {
        fs.mkdirSync(this.dataDir, { recursive: true });
      }

      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        if (raw && raw.trim()) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            this.inMemoryUsers = parsed;
            const maxId = this.inMemoryUsers.reduce((max, u) => Math.max(max, parseInt(u.id, 10) || 0), 0);
            this.nextId = Math.max(maxId + 1, 4);
            return;
          }
        }
      }

      // Dosya yoksa veya boşsa başlangıç verilerini yaz
      this.inMemoryUsers = [];
      this.nextId = 1;
      this.seedInitialData();
      this.saveToFile();
    } catch {
      this.inMemoryUsers = [];
      this.nextId = 1;
      this.seedInitialData();
    }
  }

  /**
   * data/users.json dosyasına verileri atomik olarak yazar
   */
  saveToFile() {
    if (this.isTestEnv) return;
    try {
      if (!fs.existsSync(this.dataDir)) {
        fs.mkdirSync(this.dataDir, { recursive: true });
      }
      const tempPath = `${this.filePath}.${Date.now()}.${Math.random().toString(36).substring(7)}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(this.inMemoryUsers, null, 2), 'utf8');
      fs.renameSync(tempPath, this.filePath);
    } catch {
      try {
        fs.writeFileSync(this.filePath, JSON.stringify(this.inMemoryUsers, null, 2), 'utf8');
      } catch (err) {
        console.warn('[USER MODEL] data/users.json dosyasına yazılamadı:', err.message);
      }
    }
  }

  /**
   * data/users.json dosyasından güncel verileri yükler
   */
  loadFromFile() {
    if (this.isTestEnv) return;
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        if (raw && raw.trim()) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            this.inMemoryUsers = parsed;
            const maxId = this.inMemoryUsers.reduce((max, u) => Math.max(max, parseInt(u.id, 10) || 0), 0);
            this.nextId = Math.max(maxId + 1, 4);
          }
        }
      }
    } catch {
      // Hata durumunda mevcut hafızadaki veriyi koru
    }
  }

  /**
   * Başlangıç in-memory örnek verilerini yükler
   */
  seedInitialData() {
    const seedUsers = [
      {
        id: 1,
        email: 'rumeysa.aydin@alumni.edu',
        password: 'password123',
        password_hash: '$2a$10$wT8K8J5oX7jM7QkM4kG4ueE9xJkR.q5f7m.Jm3H6y8h8y8h8y8h8y',
        first_name: 'Rumeysa',
        last_name: 'Aydın',
        full_name: 'Rumeysa Aydın',
        fullName: 'Rumeysa Aydın',
        role: 'ALUMNI',
        department: 'Yönetim Bilişim Sistemleri',
        graduation_year: 2024,
        graduationYear: 2024,
        student_number: null,
        studentNumber: null,
        verification_status: 'VERIFIED',
        verificationStatus: 'VERIFIED',
        is_verified: true,
        is_active: true,
        isActive: true,
        kvkk_accepted: true,
        kvkkAccepted: true,
        created_at: new Date().toISOString(),
        updated_at: null
      },
      {
        id: 2,
        email: 'ahmet.yilmaz@alumni.edu',
        password: 'password123',
        password_hash: '$2a$10$wT8K8J5oX7jM7QkM4kG4ueE9xJkR.q5f7m.Jm3H6y8h8y8h8y8h8y',
        first_name: 'Ahmet',
        last_name: 'Yılmaz',
        full_name: 'Ahmet Yılmaz',
        fullName: 'Ahmet Yılmaz',
        role: 'STUDENT',
        department: 'Bilgisayar Mühendisliği',
        graduation_year: 2026,
        graduationYear: 2026,
        student_number: '1301010045',
        studentNumber: '1301010045',
        verification_status: 'VERIFIED',
        verificationStatus: 'VERIFIED',
        is_verified: true,
        is_active: true,
        isActive: true,
        kvkk_accepted: true,
        kvkkAccepted: true,
        created_at: new Date().toISOString(),
        updated_at: null
      },
      {
        id: 3,
        email: 'zeynep.kaya@alumni.edu',
        password: 'password123',
        password_hash: '$2a$10$wT8K8J5oX7jM7QkM4kG4ueE9xJkR.q5f7m.Jm3H6y8h8y8h8y8h8y',
        first_name: 'Zeynep',
        last_name: 'Kaya',
        full_name: 'Zeynep Kaya',
        fullName: 'Zeynep Kaya',
        role: 'ADMIN',
        department: 'Yazılım Mühendisliği',
        graduation_year: 2022,
        graduationYear: 2022,
        student_number: null,
        studentNumber: null,
        verification_status: 'VERIFIED',
        verificationStatus: 'VERIFIED',
        is_verified: true,
        is_active: true,
        isActive: true,
        kvkk_accepted: true,
        kvkkAccepted: true,
        created_at: new Date().toISOString(),
        updated_at: null
      }
    ];

    this.inMemoryUsers = seedUsers;
    this.nextId = 4;
  }

  /**
   * Veritabanı satırını standart kullanıcı objesine dönüştürür
   */
  formatUserFromDb(row) {
    if (!row) return null;
    const fn = row.first_name || '';
    const ln = row.last_name || '';
    const fullName = row.full_name || `${fn} ${ln}`.trim();
    const vStatus = row.verification_status || (row.is_verified ? 'VERIFIED' : 'PENDING_VERIFICATION');

    return {
      id: row.id,
      email: row.email,
      password: row.password_hash || row.password || '',
      password_hash: row.password_hash,
      first_name: fn,
      last_name: ln,
      full_name: fullName,
      fullName: fullName,
      role: row.role,
      department: row.department || '',
      graduation_year: row.graduation_year ? parseInt(row.graduation_year, 10) : null,
      student_number: row.student_number || null,
      studentNumber: row.student_number || null,
      verification_status: vStatus,
      verificationStatus: vStatus,
      document_type: row.document_type || null,
      documentType: row.document_type || null,
      edevlet_barcode: row.edevlet_barcode || null,
      eDevletBarcode: row.edevlet_barcode || null,
      verified_at: row.verified_at ? new Date(row.verified_at).toISOString() : null,
      verified_by_admin_id: row.verified_by_admin_id || null,
      kvkk_accepted: Boolean(row.kvkk_accepted),
      kvkkAccepted: Boolean(row.kvkk_accepted),
      kvkk_accepted_at: row.kvkk_accepted_at ? new Date(row.kvkk_accepted_at).toISOString() : null,
      linkedin_url: row.linkedin_url || null,
      linkedinUrl: row.linkedin_url || null,
      cv_url: row.cv_url || null,
      cvUrl: row.cv_url || null,
      avatar_url: row.avatar_url || null,
      avatarUrl: row.avatar_url || null,
      bio: row.bio || null,
      skills: Array.isArray(row.skills) ? row.skills : [],
      educations: Array.isArray(row.educations) ? row.educations : [],
      experiences: Array.isArray(row.experiences) ? row.experiences : [],
      reset_password_token: row.reset_password_token || null,
      resetPasswordToken: row.reset_password_token || null,
      reset_password_expires: row.reset_password_expires ? new Date(row.reset_password_expires).toISOString() : null,
      resetPasswordExpires: row.reset_password_expires ? new Date(row.reset_password_expires).toISOString() : null,
      is_active: row.is_active !== undefined ? Boolean(row.is_active) : true,
      isActive: row.is_active !== undefined ? Boolean(row.is_active) : true,
      is_verified: Boolean(row.is_verified || vStatus === 'VERIFIED'),
      created_at: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
      updated_at: row.updated_at ? new Date(row.updated_at).toISOString() : null
    };
  }

  /**
   * Tüm kullanıcıları döner (PostgreSQL DB -> In-Memory Fallback)
   * @param {Object} filters
   * @returns {Promise<Array>}
   */
  async getAll(filters = {}) {
    if (config.useLocalStorage) {
      return this.getAllInMemory(filters);
    }
    try {
      let queryText = 'SELECT * FROM users WHERE 1=1';
      const params = [];

      if (filters.search) {
        params.push(`%${String(filters.search).toLowerCase().trim()}%`);
        queryText += ` AND (LOWER(first_name) LIKE $${params.length} OR LOWER(last_name) LIKE $${params.length} OR LOWER(email) LIKE $${params.length} OR LOWER(department) LIKE $${params.length})`;
      }

      if (filters.role) {
        params.push(String(filters.role).toUpperCase().trim());
        queryText += ` AND role = $${params.length}`;
      }

      if (filters.department) {
        params.push(`%${String(filters.department).toLowerCase().trim()}%`);
        queryText += ` AND LOWER(department) LIKE $${params.length}`;
      }

      queryText += ' ORDER BY id ASC';

      const res = await pool.query(queryText, params);
      return res.rows.map(r => this.formatUserFromDb(r));
    } catch {
      return this.getAllInMemory(filters);
    }
  }

  /**
   * ID'ye göre tekil kullanıcı bulur (PostgreSQL DB -> In-Memory Fallback)
   * @param {number|string} id
   * @returns {Promise<Object|null>}
   */
  async getById(id) {
    const numericId = parseInt(id, 10);
    if (isNaN(numericId)) return null;

    if (config.useLocalStorage) {
      return this.getByIdInMemory(numericId);
    }

    try {
      const res = await pool.query('SELECT * FROM users WHERE id = $1', [numericId]);
      if (res.rows.length === 0) return null;
      return this.formatUserFromDb(res.rows[0]);
    } catch {
      return this.getByIdInMemory(numericId);
    }
  }

  /**
   * E-posta adresine göre kullanıcı bulur
   * @param {string} email
   * @returns {Promise<Object|null>}
   */
  async getByEmail(email) {
    if (!email) return null;
    const cleanEmail = String(email).trim().toLowerCase();

    if (config.useLocalStorage) {
      return this.getByEmailInMemory(cleanEmail);
    }

    try {
      const res = await pool.query('SELECT * FROM users WHERE LOWER(email) = LOWER($1)', [cleanEmail]);
      if (res.rows.length === 0) return null;
      return this.formatUserFromDb(res.rows[0]);
    } catch {
      return this.getByEmailInMemory(cleanEmail);
    }
  }

  /**
   * Şifre sıfırlama token'ına göre kullanıcı bulur
   * @param {string} token
   * @returns {Promise<Object|null>}
   */
  async getByResetToken(token) {
    if (!token || !String(token).trim()) return null;
    const cleanToken = String(token).trim();

    if (config.useLocalStorage) {
      this.loadFromFile();
      return (
        this.inMemoryUsers.find(
          (u) => (u.reset_password_token || u.resetPasswordToken) === cleanToken
        ) || null
      );
    }

    try {
      const res = await pool.query('SELECT * FROM users WHERE reset_password_token = $1 LIMIT 1', [cleanToken]);
      if (res.rows.length === 0) return null;
      return this.formatUserFromDb(res.rows[0]);
    } catch {
      this.loadFromFile();
      return (
        this.inMemoryUsers.find(
          (u) => (u.reset_password_token || u.resetPasswordToken) === cleanToken
        ) || null
      );
    }
  }

  /**
   * e-Devlet barkod numarasına göre kullanıcı bulur
   * @param {string} barcode
   * @returns {Promise<Object|null>}
   */
  async getByBarcode(barcode) {
    if (!barcode) return null;
    const clean = String(barcode).trim().toUpperCase();

    if (config.useLocalStorage) {
      this.loadFromFile();
      return this.inMemoryUsers.find(
        u => u.edevlet_barcode && u.edevlet_barcode.toUpperCase() === clean
      ) || null;
    }

    try {
      const res = await pool.query('SELECT * FROM users WHERE UPPER(edevlet_barcode) = $1 LIMIT 1', [clean]);
      if (res.rows.length === 0) return null;
      return this.formatUserFromDb(res.rows[0]);
    } catch {
      return this.inMemoryUsers.find(
        u => u.edevlet_barcode && u.edevlet_barcode.toUpperCase() === clean
      ) || null;
    }
  }

  /**
   * Yeni kullanıcı oluşturur (Create - C)
   * @param {Object} userData
   * @returns {Promise<Object>}
   */
  async create(userData) {
    if (config.useLocalStorage) {
      return this.createInMemory(userData);
    }
    const {
      email,
      password,
      first_name = '',
      last_name = '',
      full_name,
      fullName,
      role = 'ALUMNI',
      department = '',
      graduation_year = null,
      graduationYear,
      student_number,
      studentNumber,
      verification_status,
      verificationStatus,
      document_type,
      documentType,
      edevlet_barcode,
      eDevletBarcode,
      verified_at,
      verified_by_admin_id,
      kvkk_accepted,
      kvkkAccepted,
      kvkk_accepted_at,
      linkedin_url,
      linkedinUrl,
      is_verified = true
    } = userData;

    if (!email || !String(email).trim()) {
      throw new Error('E-posta (email) alanı zorunludur.');
    }

    const cleanEmail = String(email).trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      throw new Error('Geçerli bir e-posta adresi giriniz.');
    }

    const userRole = String(role).toUpperCase().trim();
    if (!VALID_ROLES.includes(userRole)) {
      throw new Error(`Geçersiz rol. Kabul edilen roller: ${VALID_ROLES.join(', ')}`);
    }

    let fn = first_name ? String(first_name).trim() : '';
    let ln = last_name ? String(last_name).trim() : '';
    const fnInput = full_name || fullName;
    if (!fn && !ln && fnInput) {
      const parts = String(fnInput).trim().split(/\s+/);
      fn = parts[0] || '';
      ln = parts.slice(1).join(' ') || '';
    }
    const computedFullName = fnInput ? String(fnInput).trim() : `${fn} ${ln}`.trim();

    const gradYear = graduation_year !== undefined && graduation_year !== null
      ? (parseInt(graduation_year, 10) || null)
      : (graduationYear !== undefined && graduationYear !== null ? (parseInt(graduationYear, 10) || null) : null);

    const barcode = edevlet_barcode || eDevletBarcode ? String(edevlet_barcode || eDevletBarcode).trim().toUpperCase() : null;
    const vStatus = verification_status || verificationStatus || 'VERIFIED';
    const docType = document_type || documentType || null;
    const kvkkBool = Boolean(kvkk_accepted === true || kvkkAccepted === true || kvkk_accepted === 'true' || kvkkAccepted === 'true');
    const kvkkTime = kvkkBool ? (kvkk_accepted_at ? new Date(kvkk_accepted_at) : new Date()) : null;
    const stdNo = student_number || studentNumber || null;
    const lkUrl = linkedin_url || linkedinUrl || null;

    try {
      const existingUser = await this.getByEmail(cleanEmail);
      if (existingUser) {
        const err = new Error('Bu e-posta adresiyle kayıtlı bir kullanıcı zaten mevcut.');
        err.code = 409;
        throw err;
      }

      if (barcode) {
        const existingBarcode = await this.getByBarcode(barcode);
        if (existingBarcode) {
          const err = new Error('Bu e-Devlet barkod numarasıyla daha önce kayıt yapılmış.');
          err.code = 409;
          throw err;
        }
      }

      // 1. Genişletilmiş şema ile eklemeyi dene
      try {
        const res = await pool.query(
          `INSERT INTO users (
            email, password_hash, first_name, last_name, full_name, role, department, graduation_year,
            student_number, verification_status, document_type, edevlet_barcode, verified_at,
            verified_by_admin_id, kvkk_accepted, kvkk_accepted_at, linkedin_url, is_verified
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
          RETURNING *`,
          [
            cleanEmail,
            password ? String(password).trim() : 'secret123',
            fn,
            ln,
            computedFullName,
            userRole,
            department ? String(department).trim() : '',
            gradYear,
            stdNo,
            vStatus,
            docType,
            barcode,
            verified_at || null,
            verified_by_admin_id || null,
            kvkkBool,
            kvkkTime,
            lkUrl,
            Boolean(is_verified === true || is_verified === 'true' || is_verified === 'on' || vStatus === 'VERIFIED')
          ]
        );
        const created = this.formatUserFromDb(res.rows[0]);
        this.inMemoryUsers.push(created);
        return created;
      } catch (colErr) {
        // Kolon henüz veritabanında yoksa temel sütunlarla kaydet
        if (colErr.code === '42703') {
          const res = await pool.query(
            `INSERT INTO users (email, password_hash, first_name, last_name, role, department, graduation_year, is_verified)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING *`,
            [
              cleanEmail,
              password ? String(password).trim() : 'secret123',
              fn,
              ln,
              userRole,
              department ? String(department).trim() : '',
              gradYear,
              Boolean(is_verified === true || is_verified === 'true' || is_verified === 'on' || vStatus === 'VERIFIED')
            ]
          );
          const created = this.formatUserFromDb(res.rows[0]);
          created.full_name = computedFullName;
          created.fullName = computedFullName;
          created.student_number = stdNo;
          created.verification_status = vStatus;
          created.document_type = docType;
          created.edevlet_barcode = barcode;
          created.kvkk_accepted = kvkkBool;
          created.linkedin_url = lkUrl;
          this.inMemoryUsers.push(created);
          return created;
        }
        throw colErr;
      }
    } catch (err) {
      if (err.code === 409 || err.code === '23505') {
        const conflictErr = new Error(err.message || 'Bu e-posta adresiyle kayıtlı bir kullanıcı zaten mevcut.');
        conflictErr.code = 409;
        throw conflictErr;
      }
      return this.createInMemory(userData);
    }
  }

  /**
   * Kullanıcıyı tam günceller (Update - U)
   * @param {number|string} id
   * @param {Object} updateData
   * @returns {Promise<Object|null>}
   */
  async update(id, updateData) {
    const numericId = parseInt(id, 10);
    if (isNaN(numericId)) return null;

    if (config.useLocalStorage) {
      return this.updateInMemory(numericId, updateData);
    }

    try {
      const existing = await this.getById(numericId);
      if (!existing) return null;

      const {
        email,
        password,
        first_name,
        last_name,
        role,
        department,
        graduation_year,
        is_verified
      } = updateData;

      let cleanEmail = existing.email;
      if (email !== undefined && email !== null) {
        cleanEmail = String(email).trim().toLowerCase();
        if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
          throw new Error('Geçerli bir e-posta adresi giriniz.');
        }
        const userByMail = await this.getByEmail(cleanEmail);
        if (userByMail && userByMail.id !== numericId) {
          const err = new Error('Bu e-posta adresi başka bir kullanıcı tarafından kullanılıyor.');
          err.code = 409;
          throw err;
        }
      }

      let userRole = existing.role;
      if (role !== undefined && role !== null) {
        userRole = String(role).toUpperCase().trim();
        if (!VALID_ROLES.includes(userRole)) {
          throw new Error(`Geçersiz rol. Kabul edilen roller: ${VALID_ROLES.join(', ')}`);
        }
      }

      const pass = password !== undefined && password !== null && String(password).trim()
        ? String(password).trim()
        : existing.password;
      const fn = first_name !== undefined ? String(first_name).trim() : '';
      const ln = last_name !== undefined ? String(last_name).trim() : '';
      const dep = department !== undefined ? String(department).trim() : '';
      const gy = graduation_year !== undefined ? (parseInt(graduation_year, 10) || null) : null;
      const ver = is_verified !== undefined ? Boolean(is_verified === true || is_verified === 'true' || is_verified === 'on') : existing.is_verified;

      const res = await pool.query(
        `UPDATE users
         SET email = $1, password_hash = $2, first_name = $3, last_name = $4, role = $5, department = $6, graduation_year = $7, is_verified = $8, updated_at = CURRENT_TIMESTAMP
         WHERE id = $9
         RETURNING *`,
        [cleanEmail, pass, fn, ln, userRole, dep, gy, ver, numericId]
      );
      if (res.rows.length === 0) return null;
      const updated = this.formatUserFromDb(res.rows[0]);
      const idx = this.inMemoryUsers.findIndex(u => u.id === numericId);
      if (idx !== -1) this.inMemoryUsers[idx] = updated;
      return updated;
    } catch (err) {
      if (err.code === 409 || err.code === '23505') throw err;
      if (err.message && err.message.includes('Geçerli bir e-posta')) throw err;
      return this.updateInMemory(id, updateData);
    }
  }

  /**
   * Kullanıcıyı kısmi günceller (Patch - U)
   * @param {number|string} id
   * @param {Object} partialData
   * @returns {Promise<Object|null>}
   */
  async patch(id, partialData) {
    const numericId = parseInt(id, 10);
    if (isNaN(numericId)) return null;

    if (config.useLocalStorage) {
      return this.patchInMemory(numericId, partialData);
    }

    try {
      const existing = await this.getById(numericId);
      if (!existing) return null;

      const updateData = {
        email: partialData.email !== undefined ? partialData.email : existing.email,
        password: partialData.password !== undefined ? partialData.password : existing.password,
        first_name: partialData.first_name !== undefined ? partialData.first_name : existing.first_name,
        last_name: partialData.last_name !== undefined ? partialData.last_name : existing.last_name,
        role: partialData.role !== undefined ? partialData.role : existing.role,
        department: partialData.department !== undefined ? partialData.department : existing.department,
        graduation_year: partialData.graduation_year !== undefined ? partialData.graduation_year : existing.graduation_year,
        is_verified: partialData.is_verified !== undefined ? partialData.is_verified : existing.is_verified
      };

      const updated = await this.update(numericId, updateData);

      const resetToken = partialData.resetPasswordToken !== undefined ? partialData.resetPasswordToken : partialData.reset_password_token;
      const resetExpires = partialData.resetPasswordExpires !== undefined ? partialData.resetPasswordExpires : partialData.reset_password_expires;
      const cvUrlVal = partialData.cvUrl !== undefined ? partialData.cvUrl : partialData.cv_url;
      const avatarUrlVal = partialData.avatarUrl !== undefined ? partialData.avatarUrl : partialData.avatar_url;
      const bioVal = partialData.bio;
      const skillsVal = partialData.skills;
      const educationsVal = partialData.educations;
      const experiencesVal = partialData.experiences;
      if (
        resetToken !== undefined ||
        resetExpires !== undefined ||
        cvUrlVal !== undefined ||
        avatarUrlVal !== undefined ||
        bioVal !== undefined ||
        skillsVal !== undefined ||
        educationsVal !== undefined ||
        experiencesVal !== undefined
      ) {
        try {
          await pool.query(
            `UPDATE users SET reset_password_token = $1, reset_password_expires = $2, cv_url = $3, avatar_url = $4, bio = $5, skills = $6, educations = $7::jsonb, experiences = $8::jsonb WHERE id = $9`,
            [
              resetToken !== undefined ? resetToken : existing.reset_password_token || null,
              resetExpires !== undefined ? (resetExpires ? new Date(resetExpires) : null) : (existing.reset_password_expires ? new Date(existing.reset_password_expires) : null),
              cvUrlVal !== undefined ? cvUrlVal : existing.cv_url || null,
              avatarUrlVal !== undefined ? avatarUrlVal : existing.avatar_url || null,
              bioVal !== undefined ? bioVal : existing.bio || null,
              Array.isArray(skillsVal) ? skillsVal : (existing.skills || []),
              JSON.stringify(Array.isArray(educationsVal) ? educationsVal : (existing.educations || [])),
              JSON.stringify(Array.isArray(experiencesVal) ? experiencesVal : (existing.experiences || [])),
              numericId
            ]
          );
        } catch {
          // Kolon yoksa in-memory güncellemesi aşağıda senkron tutulur
        }
        if (updated) {
          if (resetToken !== undefined) {
            updated.reset_password_token = resetToken;
            updated.resetPasswordToken = resetToken;
          }
          if (resetExpires !== undefined) {
            updated.reset_password_expires = resetExpires;
            updated.resetPasswordExpires = resetExpires;
          }
          if (cvUrlVal !== undefined) {
            updated.cv_url = cvUrlVal;
            updated.cvUrl = cvUrlVal;
          }
          if (avatarUrlVal !== undefined) {
            updated.avatar_url = avatarUrlVal;
            updated.avatarUrl = avatarUrlVal;
          }
          if (bioVal !== undefined) updated.bio = bioVal;
          if (Array.isArray(skillsVal)) updated.skills = skillsVal;
          if (Array.isArray(educationsVal)) updated.educations = educationsVal;
          if (Array.isArray(experiencesVal)) updated.experiences = experiencesVal;
        }
      }

      return updated;
    } catch (err) {
      if (err.code === 409 || err.code === '23505') throw err;
      return this.patchInMemory(id, partialData);
    }
  }

  /**
   * Kullanıcıyı siler (Delete - D)
   * @param {number|string} id
   * @returns {Promise<Object|null>}
   */
  async delete(id) {
    const numericId = parseInt(id, 10);
    if (isNaN(numericId)) return null;

    if (config.useLocalStorage) {
      return this.deleteInMemory(numericId);
    }

    try {
      const res = await pool.query('DELETE FROM users WHERE id = $1 RETURNING *', [numericId]);
      if (res.rows.length === 0) {
        return this.deleteInMemory(id);
      }
      const deleted = this.formatUserFromDb(res.rows[0]);
      const idx = this.inMemoryUsers.findIndex(u => u.id === numericId);
      if (idx !== -1) this.inMemoryUsers.splice(idx, 1);
      return deleted;
    } catch {
      return this.deleteInMemory(id);
    }
  }

  // ==========================================
  // IN-MEMORY METODLAR (OFFLINE / TEST FALLBACK)
  // ==========================================

  getAllInMemory(filters = {}) {
    this.loadFromFile();
    let result = [...this.inMemoryUsers];

    if (filters.search) {
      const q = String(filters.search).toLowerCase().trim();
      result = result.filter(u =>
        (u.first_name && u.first_name.toLowerCase().includes(q)) ||
        (u.last_name && u.last_name.toLowerCase().includes(q)) ||
        (u.full_name && u.full_name.toLowerCase().includes(q)) ||
        (u.fullName && u.fullName.toLowerCase().includes(q)) ||
        (u.email && u.email.toLowerCase().includes(q)) ||
        (u.department && u.department.toLowerCase().includes(q))
      );
    }

    if (filters.role) {
      const r = String(filters.role).toUpperCase().trim();
      result = result.filter(u => u.role === r);
    }

    if (filters.department) {
      const d = String(filters.department).toLowerCase().trim();
      result = result.filter(u => u.department && u.department.toLowerCase().includes(d));
    }

    return result;
  }

  getByIdInMemory(id) {
    this.loadFromFile();
    const numericId = parseInt(id, 10);
    if (isNaN(numericId)) return null;
    return this.inMemoryUsers.find(u => u.id === numericId) || null;
  }

  getByEmailInMemory(email) {
    this.loadFromFile();
    if (!email) return null;
    const cleanEmail = String(email).trim().toLowerCase();
    return this.inMemoryUsers.find(u => u.email.toLowerCase() === cleanEmail) || null;
  }

  createInMemory(userData) {
    this.loadFromFile();
    const {
      email,
      password,
      first_name = '',
      last_name = '',
      full_name,
      fullName,
      role = 'ALUMNI',
      department = '',
      graduation_year = null,
      graduationYear,
      student_number,
      studentNumber,
      verification_status,
      verificationStatus,
      document_type,
      documentType,
      edevlet_barcode,
      eDevletBarcode,
      verified_at,
      verified_by_admin_id,
      kvkk_accepted,
      kvkkAccepted,
      kvkk_accepted_at,
      linkedin_url,
      linkedinUrl,
      is_verified = true
    } = userData;

    if (!email || !String(email).trim()) {
      throw new Error('E-posta (email) alanı zorunludur.');
    }

    const cleanEmail = String(email).trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      throw new Error('Geçerli bir e-posta adresi giriniz.');
    }

    const existingUser = this.inMemoryUsers.find(u => u.email.toLowerCase() === cleanEmail);
    if (existingUser) {
      const err = new Error('Bu e-posta adresiyle kayıtlı bir kullanıcı zaten mevcut.');
      err.code = 409;
      throw err;
    }

    const barcode = edevlet_barcode || eDevletBarcode ? String(edevlet_barcode || eDevletBarcode).trim().toUpperCase() : null;
    if (barcode) {
      const existingBarcode = this.inMemoryUsers.find(
        u => u.edevlet_barcode && u.edevlet_barcode.toUpperCase() === barcode
      );
      if (existingBarcode) {
        const err = new Error('Bu e-Devlet barkod numarasıyla daha önce kayıt yapılmış.');
        err.code = 409;
        throw err;
      }
    }

    const userRole = String(role).toUpperCase().trim();
    if (!VALID_ROLES.includes(userRole)) {
      throw new Error(`Geçersiz rol. Kabul edilen roller: ${VALID_ROLES.join(', ')}`);
    }

    let fn = first_name ? String(first_name).trim() : '';
    let ln = last_name ? String(last_name).trim() : '';
    const fnInput = full_name || fullName;
    if (!fn && !ln && fnInput) {
      const parts = String(fnInput).trim().split(/\s+/);
      fn = parts[0] || '';
      ln = parts.slice(1).join(' ') || '';
    }
    const computedFullName = fnInput ? String(fnInput).trim() : `${fn} ${ln}`.trim();

    const gradYear = graduation_year !== undefined && graduation_year !== null
      ? (parseInt(graduation_year, 10) || null)
      : (graduationYear !== undefined && graduationYear !== null ? (parseInt(graduationYear, 10) || null) : null);

    const vStatus = verification_status || verificationStatus || 'VERIFIED';
    const docType = document_type || documentType || null;
    const kvkkBool = Boolean(kvkk_accepted === true || kvkkAccepted === true || kvkk_accepted === 'true' || kvkkAccepted === 'true');
    const stdNo = student_number || studentNumber || null;
    const lkUrl = linkedin_url || linkedinUrl || null;

    const newUser = {
      id: this.nextId++,
      email: cleanEmail,
      password: password ? String(password).trim() : 'secret123',
      password_hash: userData.password_hash || (password ? String(password).trim() : 'secret123'),
      first_name: fn,
      last_name: ln,
      full_name: computedFullName,
      fullName: computedFullName,
      role: userRole,
      department: department ? String(department).trim() : '',
      graduation_year: gradYear,
      graduationYear: gradYear,
      student_number: stdNo,
      studentNumber: stdNo,
      verification_status: vStatus,
      verificationStatus: vStatus,
      document_type: docType,
      documentType: docType,
      edevlet_barcode: barcode,
      eDevletBarcode: barcode,
      verified_at: verified_at || null,
      verified_by_admin_id: verified_by_admin_id || null,
      kvkk_accepted: kvkkBool,
      kvkkAccepted: kvkkBool,
      kvkk_accepted_at: kvkkBool ? (kvkk_accepted_at || new Date().toISOString()) : null,
      linkedin_url: lkUrl,
      linkedinUrl: lkUrl,
      cv_url: userData.cvUrl || userData.cv_url || null,
      cvUrl: userData.cvUrl || userData.cv_url || null,
      avatar_url: userData.avatarUrl || userData.avatar_url || null,
      avatarUrl: userData.avatarUrl || userData.avatar_url || null,
      bio: userData.bio || null,
      skills: Array.isArray(userData.skills) ? userData.skills : [],
      educations: Array.isArray(userData.educations) ? userData.educations : [],
      experiences: Array.isArray(userData.experiences) ? userData.experiences : [],
      reset_password_token: userData.resetPasswordToken || userData.reset_password_token || null,
      resetPasswordToken: userData.resetPasswordToken || userData.reset_password_token || null,
      reset_password_expires: userData.resetPasswordExpires || userData.reset_password_expires || null,
      resetPasswordExpires: userData.resetPasswordExpires || userData.reset_password_expires || null,
      is_active: userData.is_active !== undefined ? Boolean(userData.is_active) : (userData.isActive !== undefined ? Boolean(userData.isActive) : true),
      isActive: userData.is_active !== undefined ? Boolean(userData.is_active) : (userData.isActive !== undefined ? Boolean(userData.isActive) : true),
      is_verified: Boolean(is_verified === true || is_verified === 'true' || is_verified === 'on' || vStatus === 'VERIFIED'),
      created_at: new Date().toISOString(),
      updated_at: null
    };

    this.inMemoryUsers.push(newUser);
    this.saveToFile();
    return newUser;
  }

  updateInMemory(id, updateData) {
    this.loadFromFile();
    const user = this.inMemoryUsers.find(u => u.id === parseInt(id, 10));
    if (!user) return null;

    const {
      email,
      password,
      password_hash,
      first_name,
      last_name,
      role,
      department,
      graduation_year,
      is_verified
    } = updateData;

    if (email !== undefined && email !== null) {
      const cleanEmail = String(email).trim().toLowerCase();
      if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
        throw new Error('Geçerli bir e-posta adresi giriniz.');
      }
      const existing = this.inMemoryUsers.find(u => u.email.toLowerCase() === cleanEmail && u.id !== user.id);
      if (existing) {
        const err = new Error('Bu e-posta adresi başka bir kullanıcı tarafından kullanılıyor.');
        err.code = 409;
        throw err;
      }
      user.email = cleanEmail;
    }

    if (role !== undefined && role !== null) {
      const userRole = String(role).toUpperCase().trim();
      if (!VALID_ROLES.includes(userRole)) {
        throw new Error(`Geçersiz rol. Kabul edilen roller: ${VALID_ROLES.join(', ')}`);
      }
      user.role = userRole;
    }

    if (password_hash !== undefined && password_hash !== null && String(password_hash).trim()) {
      user.password_hash = String(password_hash).trim();
      user.password = user.password_hash;
    } else if (password !== undefined && password !== null && String(password).trim()) {
      user.password = String(password).trim();
      user.password_hash = user.password;
    }

    user.first_name = first_name !== undefined ? String(first_name).trim() : '';
    user.last_name = last_name !== undefined ? String(last_name).trim() : '';
    user.full_name = `${user.first_name} ${user.last_name}`.trim();
    user.fullName = user.full_name;
    user.department = department !== undefined ? String(department).trim() : '';
    user.graduation_year = graduation_year !== undefined
      ? (parseInt(graduation_year, 10) || null)
      : null;
    user.graduationYear = user.graduation_year;

    if (is_verified !== undefined) {
      user.is_verified = Boolean(is_verified === true || is_verified === 'true' || is_verified === 'on');
    }

    user.updated_at = new Date().toISOString();
    this.saveToFile();
    return user;
  }

  patchInMemory(id, partialData) {
    this.loadFromFile();
    const user = this.inMemoryUsers.find(u => u.id === parseInt(id, 10));
    if (!user) return null;

    const {
      email,
      password,
      first_name,
      last_name,
      full_name,
      fullName,
      role,
      department,
      graduation_year,
      graduationYear,
      student_number,
      studentNumber,
      is_verified,
      is_active,
      isActive,
      verification_status,
      verificationStatus,
      linkedin_url,
      linkedinUrl,
      reset_password_token,
      resetPasswordToken,
      reset_password_expires,
      resetPasswordExpires,
      cv_url,
      cvUrl,
      avatar_url,
      avatarUrl,
      bio,
      skills,
      educations,
      experiences,
      password_hash
    } = partialData;

    if (email !== undefined && email !== null) {
      const cleanEmail = String(email).trim().toLowerCase();
      if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
        throw new Error('Geçerli bir e-posta adresi giriniz.');
      }
      const existing = this.inMemoryUsers.find(u => u.email.toLowerCase() === cleanEmail && u.id !== user.id);
      if (existing) {
        const err = new Error('Bu e-posta adresi başka bir kullanıcı tarafından kullanılıyor.');
        err.code = 409;
        throw err;
      }
      user.email = cleanEmail;
    }

    if (role !== undefined && role !== null) {
      const userRole = String(role).toUpperCase().trim();
      if (!VALID_ROLES.includes(userRole)) {
        throw new Error(`Geçersiz rol. Kabul edilen roller: ${VALID_ROLES.join(', ')}`);
      }
      user.role = userRole;
    }

    if (password_hash !== undefined && password_hash !== null && String(password_hash).trim()) {
      user.password_hash = String(password_hash).trim();
      user.password = user.password_hash;
    } else if (password !== undefined && password !== null && String(password).trim()) {
      user.password = String(password).trim();
      user.password_hash = user.password;
    }
    if (first_name !== undefined) user.first_name = String(first_name).trim();
    if (last_name !== undefined) user.last_name = String(last_name).trim();

    const fnInput = fullName !== undefined ? fullName : full_name;
    if (fnInput !== undefined) {
      user.full_name = String(fnInput).trim();
      user.fullName = String(fnInput).trim();
      const parts = user.fullName.split(/\s+/);
      if (!first_name) user.first_name = parts[0] || '';
      if (!last_name) user.last_name = parts.slice(1).join(' ') || '';
    } else if (first_name !== undefined || last_name !== undefined) {
      user.full_name = `${user.first_name || ''} ${user.last_name || ''}`.trim();
      user.fullName = user.full_name;
    }

    if (department !== undefined) user.department = String(department).trim();

    const gy = graduationYear !== undefined ? graduationYear : graduation_year;
    if (gy !== undefined) {
      user.graduation_year = parseInt(gy, 10) || null;
      user.graduationYear = user.graduation_year;
    }

    const stdNo = studentNumber !== undefined ? studentNumber : student_number;
    if (stdNo !== undefined) {
      user.student_number = stdNo;
      user.studentNumber = stdNo;
    }

    const act = isActive !== undefined ? isActive : is_active;
    if (act !== undefined) {
      user.is_active = Boolean(act);
      user.isActive = Boolean(act);
    }

    const vStat = verificationStatus !== undefined ? verificationStatus : verification_status;
    if (vStat !== undefined) {
      user.verification_status = vStat;
      user.verificationStatus = vStat;
    }

    if (is_verified !== undefined) {
      user.is_verified = Boolean(is_verified === true || is_verified === 'true' || is_verified === 'on');
    }

    const lk = linkedinUrl !== undefined ? linkedinUrl : linkedin_url;
    if (lk !== undefined) {
      user.linkedin_url = lk;
      user.linkedinUrl = lk;
    }

    const rTok = resetPasswordToken !== undefined ? resetPasswordToken : reset_password_token;
    if (rTok !== undefined) {
      user.reset_password_token = rTok;
      user.resetPasswordToken = rTok;
    }

    const rExp = resetPasswordExpires !== undefined ? resetPasswordExpires : reset_password_expires;
    if (rExp !== undefined) {
      user.reset_password_expires = rExp;
      user.resetPasswordExpires = rExp;
    }

    const cvVal = cvUrl !== undefined ? cvUrl : cv_url;
    if (cvVal !== undefined) {
      user.cv_url = cvVal;
      user.cvUrl = cvVal;
    }

    const avVal = avatarUrl !== undefined ? avatarUrl : avatar_url;
    if (avVal !== undefined) {
      user.avatar_url = avVal;
      user.avatarUrl = avVal;
    }

    if (bio !== undefined) user.bio = bio;
    if (Array.isArray(skills)) user.skills = skills;
    if (Array.isArray(educations)) user.educations = educations;
    if (Array.isArray(experiences)) user.experiences = experiences;

    user.updated_at = new Date().toISOString();
    this.saveToFile();
    return user;
  }

  deleteInMemory(id) {
    this.loadFromFile();
    const numericId = parseInt(id, 10);
    if (isNaN(numericId)) return null;

    const index = this.inMemoryUsers.findIndex(u => u.id === numericId);
    if (index === -1) return null;

    const [deletedUser] = this.inMemoryUsers.splice(index, 1);
    this.saveToFile();
    return deletedUser;
  }

  /**
   * In-memory verileri sıfırlar (Testler için)
   */
  reset() {
    this.inMemoryUsers = [];
    this.nextId = 1;
    this.seedInitialData();
    if (!this.isTestEnv) {
      this.saveToFile();
    }
  }
}

// Singleton User Model nesnesi
export const userModel = new UserModel();
export default userModel;
