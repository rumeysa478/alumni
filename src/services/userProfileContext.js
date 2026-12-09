/**
 * @file src/services/userProfileContext.js
 * @description Kullanıcı profil detayları için ortak veri zenginleştirme yardımcısı
 * (cvUrl, skills, educations, experiences, alumniProfile, referralJobs, events)
 */

import alumniProfileModel from '../models/alumniProfile.model.js';
import jobPostingModel from '../models/jobPosting.model.js';
import eventModel from '../models/event.model.js';

/**
 * Bir kullanıcı nesnesini profil sekmesi ve API için güvenli varsayılanlarla zenginleştirir.
 * @param {Object} user
 */
export async function buildUserProfileContext(user) {
  const userIdNum = parseInt(user.id, 10);

  const [alumniProfile, allActiveJobs, userEvents] = await Promise.all([
    alumniProfileModel.getByUserId(userIdNum).catch(() => null),
    jobPostingModel.getAll({ is_active: true }).catch(() => []),
    eventModel.getByCreatedBy(userIdNum).catch(() => [])
  ]);

  const referralJobs = Array.isArray(allActiveJobs)
    ? allActiveJobs.filter((j) => Number(j.posted_by) === userIdNum)
    : [];

  const events = Array.isArray(userEvents) ? userEvents : [];

  const cvUrl = user.cv_url || user.cvUrl || null;
  const skills = Array.isArray(user.skills) ? user.skills : [];
  const educations = Array.isArray(user.educations) ? user.educations : [];
  const experiences = Array.isArray(user.experiences) ? [...user.experiences] : [];

  // Eğer deneyimler boş ama alumniProfile üzerinde mevcut şirket/pozisyon varsa üstte göster
  if (experiences.length === 0 && alumniProfile && (alumniProfile.current_company || alumniProfile.current_title)) {
    experiences.push({
      id: 'exp-current-profile',
      company: alumniProfile.current_company || 'Belirtilmedi',
      position: alumniProfile.current_title || 'Üye / Profesyonel',
      startDate: user.graduation_year || user.graduationYear || '',
      endDate: 'Devam Ediyor',
      description: alumniProfile.sector ? `Sektör: ${alumniProfile.sector}` : null
    });
  }

  const bio = user.bio || alumniProfile?.bio || null;
  const linkedinUrl = user.linkedin_url || user.linkedinUrl || alumniProfile?.linkedin_url || null;

  return {
    cvUrl,
    skills,
    educations,
    experiences,
    bio,
    linkedinUrl,
    alumniProfile: alumniProfile || null,
    referralJobs,
    events
  };
}

export default buildUserProfileContext;
