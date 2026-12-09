/**
 * @file src/routes/apiUser.routes.js
 * @description REST API Kullanıcı Rotaları (ApiUserController ile eşleşen JSON API rotaları)
 */

import { Router } from 'express';
import multer from 'multer';
import ApiUserController from '../controllers/apiUserController.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { handleCvUpload, handleAvatarUpload } from '../middleware/upload.middleware.js';

const upload = multer();
const router = Router();

// Kişisel Profil & Dosya Yükleme Rotaları (/:id rotasından ÖNCE tanımlanmalıdır)
router.patch('/me', authenticate, upload.none(), ApiUserController.updateMe);
router.patch('/me/profile-sync', authenticate, upload.none(), ApiUserController.syncProfileFromCv);
router.post('/me/cv', authenticate, handleCvUpload('cv'), ApiUserController.uploadMyCv);
router.post('/me/avatar', authenticate, handleAvatarUpload('avatar'), ApiUserController.uploadMyAvatar);

// Eğitim, Deneyim ve Beceri CRUD Rotaları
router.post('/me/educations', authenticate, upload.none(), ApiUserController.addEducation);
router.patch('/me/educations/:eduId', authenticate, upload.none(), ApiUserController.updateEducation);
router.delete('/me/educations/:eduId', authenticate, ApiUserController.deleteEducation);

router.post('/me/experiences', authenticate, upload.none(), ApiUserController.addExperience);
router.patch('/me/experiences/:expId', authenticate, upload.none(), ApiUserController.updateExperience);
router.delete('/me/experiences/:expId', authenticate, ApiUserController.deleteExperience);

router.put('/me/skills', authenticate, upload.none(), ApiUserController.updateSkills);

// GET /api/users - Eklenen kullanıcıları JSON formatında listeleme (Read)
router.get('/', ApiUserController.getUsers);

// POST /api/users - Yeni kullanıcı oluşturma (Create - Form-data, URL-encoded ve JSON)
router.post('/', upload.none(), ApiUserController.createUser);

// GET /api/users/:id - ID ile tekil kullanıcı getirme (Read)
router.get('/:id', ApiUserController.getUserById);

// PUT /api/users/:id - Kullanıcı kaydını tam güncelleme (Update)
router.put('/:id', upload.none(), ApiUserController.updateUser);

// PATCH /api/users/:id - Kullanıcı kaydını kısmi güncelleme (Update)
router.patch('/:id', upload.none(), ApiUserController.patchUser);

// DELETE /api/users/:id - Kullanıcı kaydını silme (Delete)
router.delete('/:id', ApiUserController.deleteUser);

export default router;
