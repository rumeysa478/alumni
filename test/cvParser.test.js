/**
 * @file test/cvParser.test.js
 * @description Akıllı PDF CV Ayrıştırma (CvParserService), Otomatik Profil Aktarımı (/api/users/me/profile-sync)
 * ve Eğitim / Deneyim / Beceri CRUD uçtan uca testleri
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'fs';
import path from 'path';
import app from '../src/app.js';
import userModel from '../src/models/user.model.js';
import alumniProfileModel from '../src/models/alumniProfile.model.js';
import { generateAuthToken } from '../src/middleware/auth.middleware.js';
import cvParserService from '../src/services/cvParser.service.js';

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

/**
 * Geçerli tek sayfalık PDF 1.4 tamponu üretir (pdf-parse v2 tarafından gerçek PDF gibi okunur).
 * @param {string[]} lines
 * @returns {Buffer}
 */
function buildSamplePdfBuffer(lines) {
  const escapedLines = lines.map((line, index) => {
    const safe = line.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
    const y = 760 - index * 18;
    return `BT /F1 12 Tf 50 ${y} Td (${safe}) Tj ET`;
  });
  const streamBody = escapedLines.join('\n');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 612 792] /Contents 5 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    `5 0 obj\n<< /Length ${Buffer.byteLength(streamBody, 'utf8')} >>\nstream\n${streamBody}\nendstream\nendobj\n`
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
}

test('CvParserService.parseResumeText extracts Turkish & English resume entities cleanly', () => {
  const sampleText = [
    'Zeynep Demir',
    'Yazılım Mühendisi | Full-Stack Developer',
    'https://www.linkedin.com/in/zeynep-demir-iu',
    '',
    'EĞİTİM',
    'İstanbul Üniversitesi - Bilgisayar Mühendisliği (Lisans, 2020 - 2024)',
    '',
    'İŞ DENEYİMİ',
    'Senior Software Engineer @ Trendyol Tech (2024 - Devam Ediyor)',
    'Backend Developer Stajyeri @ Peak Games (2023 - 2024)',
    '',
    'BECERİLER',
    'Node.js, TypeScript, React, PostgreSQL, Docker, Prisma'
  ].join('\n');

  const parsed = cvParserService.parseResumeText(sampleText);

  assert.equal(parsed.fullName, 'Zeynep Demir');
  assert.equal(parsed.department, 'Bilgisayar Mühendisliği');
  assert.equal(parsed.graduationYear, 2024);
  assert.equal(parsed.linkedinUrl, 'https://www.linkedin.com/in/zeynep-demir-iu');
  assert.equal(parsed.currentPosition, 'Senior Software Engineer');
  assert.equal(parsed.currentCompany, 'Trendyol Tech');
  assert.ok(parsed.skills.includes('Node.js'));
  assert.ok(parsed.skills.includes('TypeScript'));
  assert.ok(parsed.skills.includes('PostgreSQL'));
  assert.ok(parsed.educations.length >= 1);
  assert.match(parsed.educations[0].institution, /İstanbul Üniversitesi/i);
  assert.ok(parsed.experiences.length >= 1);
  assert.equal(parsed.parserEngine, 'heuristic');
});

test('CvParserService.parseResumeBuffer extracts text from real PDF buffer and handles invalid buffer gracefully', async () => {
  const pdfBuffer = buildSamplePdfBuffer([
    'Ahmet Yilmaz',
    'linkedin.com/in/ahmet-yilmaz',
    'EGITIM',
    'Istanbul Universitesi - Endustri Muhendisligi (2019 - 2023)',
    'DENEYIM',
    'Product Manager @ Getir (2023 - Present)',
    'SKILLS',
    'Python, SQL, Docker, Git'
  ]);

  const parsed = await cvParserService.parseResumeBuffer(pdfBuffer);
  assert.ok(parsed.extractedTextLength > 20, 'PDF metni ayiklanmali');
  assert.equal(parsed.fullName, 'Ahmet Yilmaz');
  assert.equal(parsed.linkedinUrl, 'https://linkedin.com/in/ahmet-yilmaz');
  assert.ok(parsed.skills.includes('Python'));
  assert.ok(parsed.skills.includes('Docker'));
  assert.equal(parsed.graduationYear, 2023);

  const emptyParsed = await cvParserService.parseResumeBuffer(Buffer.from('not-a-pdf'));
  assert.equal(emptyParsed.extractedTextLength, 0);
  assert.deepEqual(emptyParsed.skills, []);
  assert.deepEqual(emptyParsed.educations, []);
});

test('CV Upload returns parsedSuggestions and Profile Sync + Education/Experience/Skills CRUD persist end-to-end', async () => {
  const uniqueEmail = `cv-parser-${Date.now()}@alumni.edu`;
  const user = await userModel.create({
    firstName: 'Elif',
    lastName: 'Kaya',
    email: uniqueEmail,
    password: 'Password123!',
    role: 'ALUMNI',
    department: 'Bilgisayar Mühendisliği',
    graduationYear: 2023,
    kvkkConsent: true
  });

  const token = generateAuthToken(user);
  const { server, baseUrl } = await startTestServer();
  let uploadedCvUrl = null;

  try {
    // 1. POST /api/users/me/cv -> upload + parsedSuggestions
    const pdfBuffer = buildSamplePdfBuffer([
      'Elif Kaya',
      'https://www.linkedin.com/in/elif-kaya-dev',
      'EDUCATION',
      'Istanbul University - Computer Engineering (2019 - 2023)',
      'EXPERIENCE',
      'Backend Developer @ Insider (2023 - Devam Ediyor)',
      'SKILLS',
      'TypeScript, Node.js, PostgreSQL, Redis, Docker'
    ]);

    const form = new FormData();
    form.append('cv', new Blob([pdfBuffer], { type: 'application/pdf' }), 'elif-kaya-cv.pdf');

    const uploadRes = await fetch(`${baseUrl}/api/users/me/cv`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form
    });
    const uploadJson = await uploadRes.json();

    assert.equal(uploadRes.status, 200);
    assert.equal(uploadJson.success, true);
    assert.ok(uploadJson.cvUrl);
    uploadedCvUrl = uploadJson.cvUrl;
    assert.ok(uploadJson.parsedSuggestions);
    assert.equal(uploadJson.parsedSuggestions.fullName, 'Elif Kaya');
    assert.ok(uploadJson.parsedSuggestions.skills.includes('TypeScript'));
    assert.ok(uploadJson.parsedSuggestions.skills.includes('PostgreSQL'));

    // 2. PATCH /api/users/me/profile-sync -> approve reviewed suggestions
    const syncRes = await fetch(`${baseUrl}/api/users/me/profile-sync`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        fullName: 'Elif Kaya',
        department: 'Bilgisayar Mühendisliği',
        graduationYear: 2023,
        linkedinUrl: 'https://www.linkedin.com/in/elif-kaya-dev',
        currentCompany: 'Insider',
        currentPosition: 'Backend Developer',
        bio: 'Ölçeklenebilir Node.js ve PostgreSQL servisleri geliştiren İstanbul Üniversitesi mezunu.',
        skills: ['TypeScript', 'Node.js', 'PostgreSQL', 'Redis'],
        educations: [
          {
            institution: 'İstanbul Üniversitesi',
            degree: 'Lisans',
            department: 'Bilgisayar Mühendisliği',
            startYear: '2019',
            endYear: '2023',
            gpa: '3.62'
          }
        ],
        experiences: [
          {
            company: 'Insider',
            position: 'Backend Developer',
            startDate: '2023',
            endDate: 'Devam Ediyor',
            description: 'Mikroservis ve kuyruk altyapısı geliştirme.'
          }
        ]
      })
    });
    const syncJson = await syncRes.json();

    assert.equal(syncRes.status, 200);
    assert.equal(syncJson.success, true);
    assert.equal(syncJson.user.skills.length, 4);
    assert.equal(syncJson.user.educations.length, 1);
    assert.equal(syncJson.user.experiences.length, 1);
    const syncedProfile = await alumniProfileModel.getByUserId(user.id);
    assert.equal(syncedProfile.current_company, 'Insider');
    assert.equal(syncedProfile.current_title, 'Backend Developer');

    // 3. Education CRUD (POST -> PATCH -> DELETE)
    const eduCreateRes = await fetch(`${baseUrl}/api/users/me/educations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        institution: 'İTÜ',
        degree: 'Yüksek Lisans',
        department: 'Yapay Zeka Mühendisliği',
        startYear: '2024',
        endYear: 'Devam Ediyor'
      })
    });
    const eduCreateJson = await eduCreateRes.json();
    assert.equal(eduCreateRes.status, 201);
    assert.equal(eduCreateJson.educations.length, 2);
    const createdEduId = eduCreateJson.data.id;

    const eduPatchRes = await fetch(`${baseUrl}/api/users/me/educations/${createdEduId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ gpa: '3.90' })
    });
    const eduPatchJson = await eduPatchRes.json();
    assert.equal(eduPatchRes.status, 200);
    assert.equal(eduPatchJson.data.gpa, '3.90');

    const eduDeleteRes = await fetch(`${baseUrl}/api/users/me/educations/${createdEduId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    const eduDeleteJson = await eduDeleteRes.json();
    assert.equal(eduDeleteRes.status, 200);
    assert.equal(eduDeleteJson.educations.length, 1);

    // Unknown eduId returns 404
    const missingEduRes = await fetch(`${baseUrl}/api/users/me/educations/nonexistent-id`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(missingEduRes.status, 404);

    // 4. Experience CRUD (POST -> PATCH -> DELETE)
    const expCreateRes = await fetch(`${baseUrl}/api/users/me/experiences`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        company: 'Hepsiburada',
        position: 'Software Engineer Intern',
        startDate: '2022-06',
        endDate: '2022-09',
        description: 'Arama ve öneri API iyileştirmeleri.'
      })
    });
    const expCreateJson = await expCreateRes.json();
    assert.equal(expCreateRes.status, 201);
    assert.equal(expCreateJson.experiences.length, 2);
    const createdExpId = expCreateJson.data.id;

    const expPatchRes = await fetch(`${baseUrl}/api/users/me/experiences/${createdExpId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ position: 'Junior Software Engineer' })
    });
    const expPatchJson = await expPatchRes.json();
    assert.equal(expPatchRes.status, 200);
    assert.equal(expPatchJson.data.position, 'Junior Software Engineer');

    const expDeleteRes = await fetch(`${baseUrl}/api/users/me/experiences/${createdExpId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    const expDeleteJson = await expDeleteRes.json();
    assert.equal(expDeleteRes.status, 200);
    assert.equal(expDeleteJson.experiences.length, 1);

    // 5. Skills PUT (deduplicates & trims)
    const skillsRes = await fetch(`${baseUrl}/api/users/me/skills`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        skills: [' TypeScript ', 'Node.js', 'typescript', 'Docker']
      })
    });
    const skillsJson = await skillsRes.json();
    assert.equal(skillsRes.status, 200);
    assert.deepEqual(skillsJson.skills, ['TypeScript', 'Node.js', 'Docker']);

    // 6. GET /profile SSR HTML renders CV preview modal & manual Career CRUD sections
    const profileRes = await fetch(`${baseUrl}/profile`, {
      headers: { Cookie: `connext_token=${token}` }
    });
    assert.equal(profileRes.status, 200);
    const html = await profileRes.text();
    assert.ok(html.includes('id="cv-preview-modal"'));
    assert.ok(html.includes("CV'den Tespit Edilen Bilgiler"));
    assert.ok(html.includes('Eğitim Bilgilerim'));
    assert.ok(html.includes('İş &amp; Staj Deneyimlerim') || html.includes('İş & Staj Deneyimlerim'));
    assert.ok(html.includes('+ Eğitim Ekle'));
    assert.ok(html.includes('+ Deneyim Ekle'));
    assert.ok(html.includes('+ Beceri Ekle'));
  } finally {
    cleanupLocalFile(uploadedCvUrl);
    if (typeof alumniProfileModel.deleteByUserId === 'function') {
      await alumniProfileModel.deleteByUserId(user.id).catch(() => {});
    }
    await userModel.delete(user.id).catch(() => {});
    server.close();
  }
});
