/**
 * @file src/routes/admin.routes.js
 * @description Yönetici Paneli REST API Rotaları (/api/admin)
 * @author Rumeysa Aydın
 */

import { Router } from 'express';
import multer from 'multer';
import AdminController from '../controllers/admin.controller.js';
import { authenticate, authorizeRoles } from '../middleware/auth.middleware.js';

const upload = multer();
const router = Router();

// Tüm /api/admin rotaları authenticate ve authorizeRoles('ADMIN') ile korunur
router.use(authenticate, authorizeRoles('ADMIN'));

// GET /api/admin/stats - Özet istatistikler ve metrikler
router.get('/stats', AdminController.getStats);

// GET /api/admin/users - Arama ve filtreleme destekli kullanıcı listesi
router.get('/users', AdminController.getUsers);

// PATCH /api/admin/users/:id - Kullanıcı bilgilerini ve rolünü güncelleme
router.patch('/users/:id', upload.none(), AdminController.updateUser);

// DELETE /api/admin/users/:id - Kullanıcı hesabını silme
router.delete('/users/:id', AdminController.deleteUser);

// POST /api/admin/mail/test - Mailtrap / E-posta servisi test gönderimi
router.post('/mail/test', upload.none(), AdminController.sendTestMail);

export default router;
