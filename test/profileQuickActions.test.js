/**
 * @file test/profileQuickActions.test.js
 * @description /users/:id ve /api/users/:id Quick Actions sekmeleri (CV, Skills, Experience, Education, Referral Jobs, Events) testleri
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../src/app.js';
import userModel from '../src/models/user.model.js';
import jobPostingModel from '../src/models/jobPosting.model.js';
import eventModel from '../src/models/event.model.js';

function startTestServer() {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test('GET /api/users/:id returns safe defaults for empty profile collections and real data when populated', async () => {
  const user = await userModel.create({
    first_name: 'Deniz',
    last_name: 'Arslan',
    email: `quick-actions-${Date.now()}@alumni.edu`,
    password: 'Password123!',
    role: 'ALUMNI',
    department: 'Bilgisayar Mühendisliği',
    graduation_year: 2022
  });

  const { server, baseUrl } = await startTestServer();
  let createdJobId = null;
  let createdEventId = null;

  try {
    // 1. Safe defaults on fresh user
    const emptyApiRes = await fetch(`${baseUrl}/api/users/${user.id}`);
    assert.equal(emptyApiRes.status, 200);
    const emptyJson = await emptyApiRes.json();
    assert.equal(emptyJson.success, true);
    assert.equal(emptyJson.data.cvUrl, null);
    assert.deepEqual(emptyJson.data.skills, []);
    assert.deepEqual(emptyJson.data.educations, []);
    assert.deepEqual(emptyJson.data.experiences, []);
    assert.deepEqual(emptyJson.data.referralJobs, []);
    assert.deepEqual(emptyJson.data.events, []);

    // 2. Populate CV, skills, educations, experiences, referral job & event
    await userModel.patch(user.id, {
      cvUrl: 'https://res.cloudinary.com/demo/raw/upload/deniz-arslan.pdf',
      bio: 'Bulut altyapıları ve Node.js sistemleri üzerine çalışan İstanbul Üniversitesi mezunu.',
      skills: ['TypeScript', 'Node.js', 'Docker', 'Agile'],
      educations: [
        {
          id: 'edu-1',
          institution: 'İstanbul Üniversitesi',
          degree: 'Lisans',
          department: 'Bilgisayar Mühendisliği',
          startYear: 2018,
          endYear: 2022,
          gpa: '3.74'
        }
      ],
      experiences: [
        {
          id: 'exp-1',
          company: 'Trendyol Tech',
          position: 'Backend Developer',
          startDate: '2022',
          endDate: 'Devam Ediyor',
          description: 'Ödeme ve bildirim mikroservisleri.'
        }
      ]
    });

    const job = await jobPostingModel.create({
      title: 'Referral Platform Engineer',
      company: 'Trendyol Tech',
      location: 'İstanbul',
      work_model: 'HYBRID',
      type: 'FULL_TIME',
      posted_by: user.id,
      is_active: true
    });
    createdJobId = job.id;

    const evt = await eventModel.create({
      title: 'Backend Mimarisi Mezun Sohbeti',
      description: 'Mikroservis pratikleri paylaşımı.',
      event_date: '2026-12-20T18:00:00.000Z',
      location: 'Avcılar Kampüsü',
      capacity: 80,
      created_by: user.id
    });
    createdEventId = evt.id;

    const filledApiRes = await fetch(`${baseUrl}/api/users/${user.id}`);
    assert.equal(filledApiRes.status, 200);
    const filledJson = await filledApiRes.json();
    assert.equal(filledJson.data.cvUrl, 'https://res.cloudinary.com/demo/raw/upload/deniz-arslan.pdf');
    assert.equal(filledJson.data.skills.length, 4);
    assert.equal(filledJson.data.educations.length, 1);
    assert.equal(filledJson.data.experiences.length, 1);
    assert.ok(filledJson.data.referralJobs.some((j) => j.id === createdJobId));
    assert.ok(filledJson.data.events.some((e) => e.id === createdEventId));

    // 3. Verify GET /users/:id HTML contains clean eyebrow & interactive panels
    const pageRes = await fetch(`${baseUrl}/users/${user.id}`);
    assert.equal(pageRes.status, 200);
    const html = await pageRes.text();

    assert.equal(html.includes('(Y)our'), false, 'Stray (Y)our parenthetical artifact must be removed');
    assert.ok(html.includes('Your biography &middot; Overview'));

    // Quick Action tab buttons
    for (const tab of ['overview', 'cv', 'skills', 'experience', 'education', 'referral-jobs', 'events']) {
      assert.ok(html.includes(`data-tab="${tab}"`), `Tab button ${tab} eksik`);
      assert.ok(html.includes(`data-tab-panel="${tab}"`), `Tab panel ${tab} eksik`);
    }

    // Populated panel contents
    assert.ok(html.includes("CV'yi Yeni Sekmede Aç / İndir (PDF)"));
    assert.ok(html.includes('https://res.cloudinary.com/demo/raw/upload/deniz-arslan.pdf'));
    assert.ok(html.includes('TypeScript'));
    assert.ok(html.includes('Docker'));
    assert.ok(html.includes('Backend Developer'));
    assert.ok(html.includes('GPA: 3.74'));
    assert.ok(html.includes('Referral Platform Engineer'));
    assert.ok(html.includes('Backend Mimarisi Mezun Sohbeti'));
  } finally {
    if (createdJobId) await jobPostingModel.delete(createdJobId).catch(() => {});
    if (createdEventId) await eventModel.delete(createdEventId).catch(() => {});
    await userModel.delete(user.id).catch(() => {});
    server.close();
  }
});

test('GET /users/:id renders clean empty states for tabs when profile has no CV, skills, jobs or events', async () => {
  const user = await userModel.create({
    first_name: 'Mert',
    last_name: 'Kılıç',
    email: `empty-qa-${Date.now()}@alumni.edu`,
    password: 'Password123!',
    role: 'STUDENT',
    department: 'Yönetim Bilişim Sistemleri',
    graduation_year: 2027
  });

  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/users/${user.id}`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes('Henüz yüklenmiş bir PDF özgeçmiş bulunmuyor.'));
    assert.ok(html.includes('Henüz beceri etiketi eklenmemiş.'));
    assert.ok(html.includes('Henüz iş veya kulüp deneyimi eklenmemiş.'));
    assert.ok(html.includes('Detaylı eğitim geçmişi henüz eklenmemiş.'));
    assert.ok(html.includes('Bu üye tarafından paylaşılmış aktif referans ilanı bulunmuyor.'));
    assert.ok(html.includes('Bu üyeye bağlı etkinlik kaydı henüz bulunmuyor.'));
  } finally {
    await userModel.delete(user.id).catch(() => {});
    server.close();
  }
});
