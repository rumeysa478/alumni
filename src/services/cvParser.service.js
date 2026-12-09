/**
 * @file src/services/cvParser.service.js
 * @description Akıllı PDF CV Ayrıştırma Servisi (pdf-parse + Bölüm/Regex Sezgileri + Opsiyonel Gemini API)
 * @author Rumeysa Aydın
 */

import crypto from 'crypto';
import { PDFParse } from 'pdf-parse';

function genId(prefix = 'item') {
  const rand = crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${rand}`;
}

function isTestEnvironment() {
  return (
    process.env.NODE_ENV === 'test' ||
    process.execArgv.includes('--test') ||
    process.argv.includes('--test') ||
    Boolean(process.env.NODE_TEST_CONTEXT) ||
    (Boolean(process.argv[1]) && /[\\/]test[\\/].+\.test\.[jt]s$/.test(process.argv[1]))
  );
}

const KNOWN_DEPARTMENTS = [
  'Yönetim Bilişim Sistemleri',
  'Bilgisayar Mühendisliği',
  'Yazılım Mühendisliği',
  'Endüstri Mühendisliği',
  'Elektrik-Elektronik Mühendisliği',
  'Elektrik Elektronik Mühendisliği',
  'Makine Mühendisliği',
  'İnşaat Mühendisliği',
  'Veri Bilimi',
  'Yapay Zeka Mühendisliği',
  'İşletme',
  'İktisat',
  'Ekonomi',
  'Maliye',
  'Hukuk',
  'Psikoloji',
  'Sosyoloji',
  'Siyaset Bilimi ve Uluslararası İlişkiler',
  'Management Information Systems',
  'Computer Science',
  'Computer Engineering',
  'Software Engineering',
  'Industrial Engineering',
  'Business Administration',
  'Economics'
];

const KNOWN_SKILLS = [
  'JavaScript',
  'TypeScript',
  'Node.js',
  'Express.js',
  'Express',
  'React',
  'Next.js',
  'Vue.js',
  'Angular',
  'Python',
  'Java',
  'Spring Boot',
  'C#',
  '.NET',
  'Go',
  'PostgreSQL',
  'MySQL',
  'SQL',
  'MongoDB',
  'Redis',
  'Prisma',
  'Docker',
  'Kubernetes',
  'Git',
  'GitHub',
  'AWS',
  'Azure',
  'Google Cloud',
  'HTML5',
  'CSS3',
  'Tailwind CSS',
  'REST API',
  'GraphQL',
  'Figma',
  'Power BI',
  'Tableau',
  'Excel',
  'SAP',
  'Jira',
  'Agile',
  'Scrum',
  'Machine Learning',
  'Deep Learning',
  'Data Analysis',
  'Veri Analizi'
];

function foldTr(str) {
  return String(str || '')
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/\u0307/g, '')
    .trim();
}

const SECTION_REGEX = {
  summary: /^(ozet|hakkimda|profil|kariyer ozeti|summary|about me|profile|objective)\s*:?$/,
  experience: /^(is deneyimi|deneyim|deneyimler|is tecrubesi|tecrube|work experience|experience|professional experience)\s*:?$/,
  education: /^(egitim|egitim bilgileri|akademik gecmis|education|academic background)\s*:?$/,
  skills: /^(yetenekler|beceriler|teknik beceriler|teknolojiler|yetkinlikler|skills|technical skills|technologies)\s*:?$/,
  otherStop: /^(projeler|projects|sertifikalar|certifications|diller|languages|oduller|awards|referanslar|references|hobiler|interests)\s*:?$/
};

function classifySection(line) {
  const clean = foldTr(line);
  if (!clean || clean.length > 60) return null;
  if (SECTION_REGEX.summary.test(clean)) return 'summary';
  if (SECTION_REGEX.experience.test(clean)) return 'experience';
  if (SECTION_REGEX.education.test(clean)) return 'education';
  if (SECTION_REGEX.skills.test(clean)) return 'skills';
  if (SECTION_REGEX.otherStop.test(clean)) return 'other';
  return null;
}

function splitSections(lines) {
  const sections = {
    header: [],
    summary: [],
    experience: [],
    education: [],
    skills: [],
    other: []
  };

  let current = 'header';
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const nextSection = classifySection(line);
    if (nextSection) {
      current = nextSection;
      continue;
    }
    sections[current].push(line);
  }

  return sections;
}

function detectFullName(headerLines, allLines) {
  const candidates = [...headerLines, ...allLines.slice(0, 6)];
  for (const line of candidates) {
    if (!line) continue;
    if (/@|http|www\.|linkedin|github|\+?\d[\d\s()-]{6,}/i.test(line)) continue;
    if (/^(cv|özgeçmiş|resume|curriculum vitae)$/i.test(line)) continue;
    const words = line.split(/\s+/).filter(Boolean);
    if (words.length >= 2 && words.length <= 4 && line.length <= 50 && !/\d/.test(line)) {
      return line.replace(/[|•·]+/g, ' ').trim();
    }
  }
  return null;
}

function detectLinkedIn(rawText) {
  const match = rawText.match(/https?:\/\/(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_.-]+\/?/i) ||
    rawText.match(/(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_.-]+\/?/i);
  if (!match) return null;
  return match[0].startsWith('http') ? match[0] : `https://${match[0]}`;
}

function detectDepartment(rawText, educationLines) {
  for (const dept of KNOWN_DEPARTMENTS) {
    const escaped = dept.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`\\b${escaped}\\b`, 'i').test(rawText)) {
      return dept;
    }
  }

  for (const line of educationLines) {
    const match = line.match(/([A-ZÇĞİÖŞÜa-zçğıöşü\s]+?(?:Bölümü|Mühendisliği|Programı|Department))/i);
    if (match) {
      return match[1].trim();
    }
  }
  return null;
}

function detectDegree(text) {
  if (/doktora|ph\.?d/i.test(text)) return 'Doktora';
  if (/yüksek\s*lisans|master|m\.?sc|m\.?ba/i.test(text)) return 'Yüksek Lisans';
  if (/ön\s*lisans|associate/i.test(text)) return 'Ön Lisans';
  if (/lisans|bachelor|b\.?sc|b\.?a\./i.test(text)) return 'Lisans';
  return 'Lisans';
}

function parseEducations(educationLines, fallbackDepartment) {
  const educations = [];
  if (!educationLines || educationLines.length === 0) return educations;

  // Gruplandırma: Üniversite/okul satırı veya tarih içeren bloklar
  let current = null;

  const flush = () => {
    if (current && (current.institution || current.department)) {
      educations.push({
        id: genId('edu'),
        institution: current.institution || 'Üniversite',
        degree: current.degree || 'Lisans',
        department: current.department || fallbackDepartment || '',
        startYear: current.startYear || null,
        endYear: current.endYear || null,
        gpa: current.gpa || null
      });
    }
    current = null;
  };

  for (const line of educationLines) {
    const normalizedLine = foldTr(line);
    const hasUni = /(universitesi|university|enstitusu|institute|fakultesi|lisesi|college)/.test(normalizedLine);
    const yearRange = line.match(/\b(19\d{2}|20[0-3]\d)\s*[-–—/]\s*(19\d{2}|20[0-3]\d|devam|present|beklenen|expected)/i);
    const singleYear = !yearRange && line.match(/\b(19\d{2}|20[0-3]\d)\b/);
    const gpaMatch = line.match(/(?:gpa|ortalama|gno|not)[:\s]*(\d[.,]\d{1,2}(?:\s*\/\s*\d(?:[.,]\d{1,2})?)?)/i);

    if (hasUni) {
      flush();
      const parts = line.split(/[|•·—–-]/).map((s) => s.trim()).filter(Boolean);
      const uniPart = parts.find((p) => /(universitesi|university|enstitusu|institute|college)/.test(foldTr(p))) || parts[0];
      current = {
        institution: uniPart.replace(/\b(19\d{2}|20[0-3]\d).*$/, '').replace(/\(\s*\)|\[\s*\]/g, '').trim(),
        degree: detectDegree(line),
        department: detectDepartment(line, [line]) || '',
        startYear: yearRange ? parseInt(yearRange[1], 10) : null,
        endYear: yearRange
          ? (/devam|present|beklenen|expected/i.test(yearRange[2]) ? new Date().getFullYear() + 1 : parseInt(yearRange[2], 10))
          : (singleYear ? parseInt(singleYear[1], 10) : null),
        gpa: gpaMatch ? gpaMatch[1] : null
      };
      continue;
    }

    if (!current) {
      current = {
        institution: '',
        degree: detectDegree(line),
        department: detectDepartment(line, [line]) || '',
        startYear: yearRange ? parseInt(yearRange[1], 10) : null,
        endYear: yearRange
          ? (/devam|present|beklenen|expected/i.test(yearRange[2]) ? new Date().getFullYear() + 1 : parseInt(yearRange[2], 10))
          : (singleYear ? parseInt(singleYear[1], 10) : null),
        gpa: gpaMatch ? gpaMatch[1] : null
      };
    } else {
      if (!current.department) {
        const d = detectDepartment(line, [line]);
        if (d) current.department = d;
        else if (!yearRange && !gpaMatch && line.length < 70 && !current.department) {
          current.department = line.replace(/(lisans|yüksek lisans|bachelor|master)/i, '').replace(/[-|•]/g, '').trim();
        }
      }
      if (/(lisans|yüksek lisans|doktora|bachelor|master|phd)/i.test(line)) {
        current.degree = detectDegree(line);
      }
      if (!current.startYear && yearRange) current.startYear = parseInt(yearRange[1], 10);
      if (!current.endYear && (yearRange || singleYear)) {
        current.endYear = yearRange
          ? (/devam|present|beklenen|expected/i.test(yearRange[2]) ? new Date().getFullYear() + 1 : parseInt(yearRange[2], 10))
          : parseInt(singleYear[1], 10);
      }
      if (!current.gpa && gpaMatch) current.gpa = gpaMatch[1];
    }
  }

  flush();
  return educations;
}

function parseExperiences(experienceLines) {
  const experiences = [];
  if (!experienceLines || experienceLines.length === 0) return experiences;

  let current = null;

  const flush = () => {
    if (current && (current.company || current.position)) {
      experiences.push({
        id: genId('exp'),
        company: current.company || 'Şirket Belirtilmedi',
        position: current.position || 'Pozisyon Belirtilmedi',
        startDate: current.startDate || '',
        endDate: current.endDate || 'Devam Ediyor',
        description: current.descLines.join(' ').trim() || null
      });
    }
    current = null;
  };

  for (const line of experienceLines) {
    const isBullet = /^[•\-*▪◦]/.test(line);
    const dateRange = line.match(
      /\b((?:[A-ZÇĞİÖŞÜa-zçğıöşü]+\s+)?(?:19\d{2}|20[0-3]\d))\s*[-–—]\s*((?:[A-ZÇĞİÖŞÜa-zçğıöşü]+\s+)?(?:19\d{2}|20[0-3]\d)|devam ediyor|devam|günümüz|present|current)\b/i
    );
    const hasSep = /[|@–—]|\s-\s/.test(line);

    if (!isBullet && (dateRange || (hasSep && line.length < 110))) {
      flush();
      const cleaned = (dateRange ? line.replace(dateRange[0], '') : line)
        .replace(/\(\s*\)|\[\s*\]/g, '')
        .trim();
      const parts = cleaned
        .split(/\s*(?:\||@|—|–|\s-\s)\s*/)
        .map((s) => s.replace(/^[,.\s()]+|[,.\s()]+$/g, '').trim())
        .filter(Boolean);

      let position = parts[0] || '';
      let company = parts[1] || '';

      // Eğer "@" varsa genelde "Position @ Company" şeklindedir
      if (!company && parts.length === 1) {
        position = parts[0];
      }

      current = {
        position,
        company,
        startDate: dateRange ? dateRange[1].trim() : '',
        endDate: dateRange
          ? (/devam|günümüz|present|current/i.test(dateRange[2]) ? 'Devam Ediyor' : dateRange[2].trim())
          : 'Devam Ediyor',
        descLines: []
      };
    } else if (current) {
      if (!current.company && !isBullet && line.length < 70 && current.descLines.length === 0) {
        current.company = line.replace(dateRange ? dateRange[0] : '', '').trim();
      } else {
        current.descLines.push(line.replace(/^[•\-*▪◦]\s*/, ''));
      }
    }
  }

  flush();
  return experiences;
}

function detectSkills(rawText, skillLines) {
  const found = new Set();

  // 1. Bilinen anahtar kelimeleri tara
  for (const skill of KNOWN_SKILLS) {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = /^[A-Za-z0-9]/.test(skill)
      ? new RegExp(`(?:^|[^A-Za-z0-9])${escaped}(?:$|[^A-Za-z0-9])`, 'i')
      : new RegExp(escaped, 'i');
    if (regex.test(rawText)) {
      found.add(skill);
    }
  }

  // 2. Skills bölümündeki virgül/nokta ayrılmış tokenları ekle
  for (const line of skillLines) {
    const tokens = line
      .replace(/^[•\-*▪◦]\s*/, '')
      .split(/[,;|•·/]/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2 && s.length <= 32 && !/^(ve|and|ile|with)$/i.test(s));
    for (const tok of tokens) {
      // Bilinenlerle case-insensitive çakışma yoksa ekle
      const exists = Array.from(found).some((f) => f.toLowerCase() === tok.toLowerCase());
      if (!exists) {
        found.add(tok);
      }
    }
  }

  return Array.from(found).slice(0, 20);
}

/**
 * Opsiyonel Gemini API ile CV metnini zenginleştirir (GEMINI_API_KEY tanımlıysa)
 */
async function enhanceWithGeminiIfConfigured(rawText, baseResult) {
  const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || /^<[^>]+>$/.test(apiKey) || isTestEnvironment()) {
    return baseResult;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);

    const prompt = `Extract structured resume JSON from the text below. Return ONLY valid JSON with keys: fullName (string|null), department (string|null), graduationYear (number|null), linkedinUrl (string|null), currentCompany (string|null), currentPosition (string|null), bio (string|null), skills (string[]), educations (array of {institution, degree, department, startYear, endYear, gpa}), experiences (array of {company, position, startDate, endDate, description}).\n\nRESUME TEXT:\n${rawText.slice(0, 8000)}`;

    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' }
        })
      }
    );
    clearTimeout(timer);

    if (!resp.ok) return baseResult;
    const data = await resp.json();
    const jsonText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!jsonText) return baseResult;

    const ai = JSON.parse(jsonText);
    return {
      fullName: ai.fullName || baseResult.fullName,
      department: ai.department || baseResult.department,
      graduationYear: ai.graduationYear ? parseInt(ai.graduationYear, 10) : baseResult.graduationYear,
      linkedinUrl: ai.linkedinUrl || baseResult.linkedinUrl,
      currentCompany: ai.currentCompany || baseResult.currentCompany,
      currentPosition: ai.currentPosition || baseResult.currentPosition,
      bio: ai.bio || baseResult.bio,
      skills: Array.isArray(ai.skills) && ai.skills.length > 0 ? ai.skills : baseResult.skills,
      educations:
        Array.isArray(ai.educations) && ai.educations.length > 0
          ? ai.educations.map((e) => ({ id: genId('edu'), ...e }))
          : baseResult.educations,
      experiences:
        Array.isArray(ai.experiences) && ai.experiences.length > 0
          ? ai.experiences.map((e) => ({ id: genId('exp'), ...e }))
          : baseResult.experiences,
      extractedTextLength: baseResult.extractedTextLength,
      parserEngine: 'gemini+heuristic'
    };
  } catch {
    return baseResult;
  }
}

export class CvParserService {
  /**
   * PDF dosya tamponundan ham metni çıkartır (pdf-parse v2)
   * @param {Buffer} buffer
   * @returns {Promise<string>}
   */
  static async extractTextFromPdfBuffer(buffer) {
    if (!buffer || !Buffer.isBuffer(buffer) || buffer.length === 0) {
      return '';
    }

    let parser = null;
    try {
      parser = new PDFParse({ data: buffer });
      const result = await parser.getText();
      return String(result?.text || '')
        .replace(/--\s*\d+\s+of\s+\d+\s*--/g, '')
        .trim();
    } catch {
      return '';
    } finally {
      if (parser && typeof parser.destroy === 'function') {
        await parser.destroy().catch(() => {});
      }
    }
  }

  /**
   * Ham CV metnini yapılandırılmış profil önerilerine dönüştürür
   * @param {string} rawText
   */
  static parseResumeText(rawText) {
    const text = String(rawText || '').trim();
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.replace(/\s+/g, ' ').trim())
      .filter(Boolean);

    const sections = splitSections(lines);
    const fullName = detectFullName(sections.header, lines);
    const linkedinUrl = detectLinkedIn(text);
    const department = detectDepartment(text, sections.education);
    const educations = parseEducations(sections.education, department);
    const experiences = parseExperiences(sections.experience);
    const skills = detectSkills(text, sections.skills);

    // Mezuniyet yılı tespiti
    let graduationYear = null;
    if (educations.length > 0 && educations[0].endYear) {
      graduationYear = educations[0].endYear;
    } else {
      const gradMatch = text.match(/(?:mezuniyet|graduation|class of|expected)[:\s]*?(19\d{2}|20[0-3]\d)/i);
      if (gradMatch) {
        graduationYear = parseInt(gradMatch[1], 10);
      }
    }

    const latestExp = experiences[0] || null;
    const currentCompany = latestExp?.company || null;
    const currentPosition = latestExp?.position || null;

    let bio = sections.summary.length > 0 ? sections.summary.join(' ').slice(0, 400) : null;
    if (!bio && (department || currentPosition)) {
      const parts = [];
      if (department) parts.push(`${department} alanında eğitimli`);
      if (currentPosition && currentCompany) parts.push(`${currentCompany} bünyesinde ${currentPosition}`);
      if (skills.length > 0) parts.push(`${skills.slice(0, 4).join(', ')} teknolojilerinde deneyimli`);
      bio = parts.length > 0 ? `${parts.join(', ')} profesyonel.` : null;
    }

    return {
      fullName,
      department,
      graduationYear,
      linkedinUrl,
      currentCompany,
      currentPosition,
      bio,
      skills,
      educations,
      experiences,
      extractedTextLength: text.length,
      parserEngine: 'heuristic'
    };
  }

  /**
   * PDF buffer'dan metin çıkarıp yapılandırılmış önerileri döner
   * @param {Buffer} buffer
   */
  static async parseResumeBuffer(buffer) {
    const rawText = await CvParserService.extractTextFromPdfBuffer(buffer);
    const baseResult = CvParserService.parseResumeText(rawText);
    if (!rawText) return baseResult;
    return enhanceWithGeminiIfConfigured(rawText, baseResult);
  }
}

export const cvParserService = CvParserService;
export default CvParserService;
