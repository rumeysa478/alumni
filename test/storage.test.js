/**
 * @file test/storage.test.js
 * @description Cloudinary StorageService, Multer PDF/Avatar Doğrulama, Profil CV & İş Başvurusu PDF Testleri
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'fs';
import path from 'path';
import { PassThrough } from 'stream';
import app from '../src/app.js';
import userModel from '../src/models/user.model.js';
import jobPostingModel from '../src/models/jobPosting.model.js';
import { generateAuthToken } from '../src/middleware/auth.middleware.js';
import storageService, { CloudinaryStorageService, LocalStorageService } from '../src/services/storage.service.js';

function startTestServer() {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

function cleanupLocalFile(publicUrl) {
  if (!publicUrl || !publicUrl.startsWith('/uploads/')) return;
  const fullPath = path.resolve(process.cwd(), 'public', publicUrl.replace(/^\/+/, ''));
  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }
}

test('CloudinaryStorageService uploads buffer via upload_stream and falls back to LocalStorageService on failure', async () => {
  const mockUploader = {
    upload_stream: (options, cb) => {
      const pass = new PassThrough();
      pass.on('finish', () => {
        cb(null, {
          secure_url: `https://res.cloudinary.com/demo/image/upload/v1/${options.folder}/${options.public_id}.pdf`,
          public_id: `${options.folder}/${options.public_id}`
        });
      });
      return pass;
    }
  };

  const cloudAdapter = new CloudinaryStorageService(
    { cloudName: 'demo', apiKey: 'key123', apiSecret: 'sec123' },
    mockUploader
  );
  assert.equal(cloudAdapter.getProviderName(), 'cloudinary');

  const cloudRes = await cloudAdapter.uploadPdf({
    buffer: Buffer.from('%PDF-1.4 sample cv'),
    originalname: 'rumeysa-cv.pdf',
    mimetype: 'application/pdf'
  });

  assert.equal(cloudRes.success, true);
  assert.equal(cloudRes.provider, 'cloudinary');
  assert.equal(cloudRes.fallback, false);
  assert.match(cloudRes.url, /^https:\/\/res\.cloudinary\.com\/demo\//);

  // Fallback check when upload_stream fails
  const failingCloud = new CloudinaryStorageService(
    { cloudName: 'demo', apiKey: 'key', apiSecret: 'sec' },
    {
      upload_stream: (options, cb) => {
        const pass = new PassThrough();
        pass.on('finish', () => cb(new Error('Cloudinary network error')));
        return pass;
      }
    }
  );
  const fallbackRes = await failingCloud.uploadPdf({
    buffer: Buffer.from('%PDF-1.4 fallback'),
    originalname: 'fallback-cv.pdf',
    mimetype: 'application/pdf'
  });

  assert.equal(fallbackRes.success, true);
  assert.equal(fallbackRes.provider, 'local');
  assert.equal(fallbackRes.fallback, true);
  assert.match(fallbackRes.url, /^\/uploads\/resumes\/.*\.pdf$/);
  cleanupLocalFile(fallbackRes.url);
});

test('POST /api/users/me/cv validates PDF type & 5MB size limit and saves cvUrl on user', async () => {
  userModel.reset();
  const { server, baseUrl } = await startTestServer();
  let uploadedUrl = null;

  try {
    const user = await userModel.getById(1);
    const token = generateAuthToken(user);

    // 1. Reject non-PDF file (.txt)
    const badForm = new FormData();
    badForm.append('cv', new Blob(['hello text'], { type: 'text/plain' }), 'notes.txt');
    const badRes = await fetch(`${baseUrl}/api/users/me/cv`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: badForm
    });
    assert.equal(badRes.status, 400);

    // 2. Reject oversized PDF (> 5MB)
    const hugeForm = new FormData();
    hugeForm.append('cv', new Blob([Buffer.alloc(5 * 1024 * 1024 + 1024)], { type: 'application/pdf' }), 'huge.pdf');
    const hugeRes = await fetch(`${baseUrl}/api/users/me/cv`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: hugeForm
    });
    assert.equal(hugeRes.status, 400);

    // 3. Accept valid PDF <= 5MB
    const goodForm = new FormData();
    goodForm.append('cv', new Blob([Buffer.from('%PDF-1.4 valid resume')], { type: 'application/pdf' }), 'my-cv.pdf');
    const goodRes = await fetch(`${baseUrl}/api/users/me/cv`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: goodForm
    });
    assert.equal(goodRes.status, 200);
    const goodJson = await goodRes.json();
    assert.equal(goodJson.success, true);
    assert.ok(goodJson.cvUrl);
    uploadedUrl = goodJson.cvUrl;

    const updatedUser = await userModel.getById(1);
    assert.equal(updatedUser.cvUrl, uploadedUrl);
  } finally {
    cleanupLocalFile(uploadedUrl);
    await new Promise((resolve) => server.close(resolve));
  }
});

test('POST /api/users/me/avatar validates JPEG/PNG/WebP and 2MB size limit', async () => {
  userModel.reset();
  const { server, baseUrl } = await startTestServer();
  let uploadedAvatar = null;

  try {
    const user = await userModel.getById(1);
    const token = generateAuthToken(user);

    // 1. Reject PDF on avatar endpoint
    const badForm = new FormData();
    badForm.append('avatar', new Blob(['%PDF'], { type: 'application/pdf' }), 'doc.pdf');
    const badRes = await fetch(`${baseUrl}/api/users/me/avatar`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: badForm
    });
    assert.equal(badRes.status, 400);

    // 2. Accept valid PNG image
    const goodForm = new FormData();
    goodForm.append('avatar', new Blob([Buffer.from([0x89, 0x50, 0x4e, 0x47])], { type: 'image/png' }), 'avatar.png');
    const goodRes = await fetch(`${baseUrl}/api/users/me/avatar`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: goodForm
    });
    assert.equal(goodRes.status, 200);
    const goodJson = await goodRes.json();
    assert.equal(goodJson.success, true);
    assert.ok(goodJson.avatarUrl);
    uploadedAvatar = goodJson.avatarUrl;
  } finally {
    cleanupLocalFile(uploadedAvatar);
    await new Promise((resolve) => server.close(resolve));
  }
});

test('POST /api/jobs/:id/apply uploads PDF CV and reuses saved profile CV when requested', async () => {
  userModel.reset();
  const { server, baseUrl } = await startTestServer();
  let uploadedResumeUrl = null;

  try {
    const job = await jobPostingModel.create({
      title: 'Cloud Storage Engineer',
      company: 'CONNEXT Tech',
      type: 'FULL_TIME',
      work_model: 'REMOTE'
    });
    const user = await userModel.create({
      first_name: 'Kaan',
      last_name: 'Öztürk',
      email: 'kaan.cv@alumni.edu',
      password: 'Password123!',
      role: 'ALUMNI',
      department: 'Yazılım Mühendisliği',
      graduation_year: 2023
    });

    // 1. Direct PDF upload on /api/jobs/:id/apply
    const applyForm = new FormData();
    applyForm.append('user_id', String(user.id));
    applyForm.append('cover_letter', 'Ekli PDF özgeçmişim ile başvuruyorum.');
    applyForm.append('cv', new Blob([Buffer.from('%PDF-1.4 job resume')], { type: 'application/pdf' }), 'kaan-cv.pdf');

    const applyRes = await fetch(`${baseUrl}/api/jobs/${job.id}/apply`, {
      method: 'POST',
      body: applyForm
    });
    assert.equal(applyRes.status, 201);
    const applyJson = await applyRes.json();
    assert.equal(applyJson.success, true);
    assert.match(applyJson.data.resume_url, /\/uploads\/resumes\/.*\.pdf$/);
    uploadedResumeUrl = applyJson.data.resume_url;

    // 2. Saved profile CV reuse on a second job
    const job2 = await jobPostingModel.create({
      title: 'Backend Developer',
      company: 'CONNEXT Tech',
      type: 'FULL_TIME',
      work_model: 'HYBRID'
    });
    await userModel.patch(user.id, { cvUrl: 'https://res.cloudinary.com/demo/raw/upload/saved-profile.pdf' });

    const reuseRes = await fetch(`${baseUrl}/api/jobs/${job2.id}/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: user.id,
        useSavedCv: true,
        cover_letter: 'Kayıtlı profil CV ile başvuru.'
      })
    });
    assert.equal(reuseRes.status, 201);
    const reuseJson = await reuseRes.json();
    assert.equal(reuseJson.data.resume_url, 'https://res.cloudinary.com/demo/raw/upload/saved-profile.pdf');

    // 3. Verify /applications page shows "CV İndir / Görüntüle (PDF)" pill
    const appsHtml = await (await fetch(`${baseUrl}/applications`)).text();
    assert.ok(appsHtml.includes('CV İndir / Görüntüle (PDF)'));

    // 4. Verify /jobs/:id renders PDF file input
    const jobHtml = await (await fetch(`${baseUrl}/jobs/${job.id}`)).text();
    assert.ok(jobHtml.includes('accept=".pdf,application/pdf"'));
  } finally {
    cleanupLocalFile(uploadedResumeUrl);
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET /profile enforces authenticate guard and renders Varsayılan CV (PDF) card', async () => {
  userModel.reset();
  const { server, baseUrl } = await startTestServer();

  try {
    // Guest redirect -> /login
    const guestRes = await fetch(`${baseUrl}/profile`, { redirect: 'manual' });
    assert.equal(guestRes.status, 302);
    assert.match(guestRes.headers.get('location') || '', /^\/login/);

    // Authenticated user -> 200 HTML
    const user = await userModel.getById(1);
    const token = generateAuthToken(user);
    const authRes = await fetch(`${baseUrl}/profile`, {
      headers: {
        Accept: 'text/html',
        Cookie: `connext_token=${token}`
      }
    });
    assert.equal(authRes.status, 200);
    const html = await authRes.text();
    assert.ok(html.includes('Varsayılan CV (PDF)'));
    assert.ok(html.includes('defaultCvForm'));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
