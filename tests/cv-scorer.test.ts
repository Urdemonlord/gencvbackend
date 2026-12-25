import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCVScore,
  getCompletionPercentage,
  isReadyForDownload,
} from '../packages/utils/cv-scorer';

const fullPersonalInfo = {
  fullName: 'Arya Afendi',
  email: 'arya@example.com',
  phone: '+6281234567890',
  location: 'Semarang',
  linkedinUrl: 'https://linkedin.com/in/arya',
  githubUrl: 'https://github.com/arya',
};

function experience(id: string) {
  return {
    id,
    company: 'Meow Labs',
    position: 'Software Engineer',
    startDate: '2022-01-01',
    endDate: '2024-01-01',
    location: 'Semarang',
    description: 'x'.repeat(101),
    achievements: ['Merilis produk'],
    isCurrent: false,
  };
}

describe('calculateCVScore', () => {
  test('CV kosong bernilai 0 dengan saran untuk tiap bagian', () => {
    const score = calculateCVScore({});
    assert.equal(score.total, 0);
    assert.deepEqual(score.breakdown, {
      personalInfo: 0,
      professionalSummary: 0,
      experience: 0,
      education: 0,
      skills: 0,
      projects: 0,
    });
    assert.ok(score.suggestions.includes('Add personal information section'));
    assert.ok(score.suggestions.includes('Add your work experience'));
    assert.ok(score.suggestions.includes('Add your education background'));
  });

  test('CV lengkap mencapai 100 dan tiap bagian kena batas atasnya', () => {
    const score = calculateCVScore({
      personalInfo: fullPersonalInfo,
      professionalSummary: 'x'.repeat(51),
      experience: [experience('e1'), experience('e2')],
      education: [
        { id: 'd1', institution: 'UNIMUS', degree: 'S1', fieldOfStudy: 'Informatika', startDate: '2022-09-01', endDate: '2026-02-01' },
        { id: 'd2', institution: 'SMA', degree: 'IPA', fieldOfStudy: 'IPA', startDate: '2019-07-01', endDate: '2022-06-01' },
      ],
      skills: Array.from({ length: 8 }, (_, i) => ({
        id: `s${i}`,
        name: `Skill ${i}`,
        level: 'Advanced' as const,
        category: 'Technical' as const,
      })),
      projects: [
        { id: 'p1', name: 'GenCV', description: 'Generator CV.', technologies: ['Next.js'], url: 'https://example.com' },
        { id: 'p2', name: 'Ordo', description: 'Kasir toko.', technologies: ['Rust'], githubUrl: 'https://github.com/arya/ordo' },
      ],
    });
    assert.equal(score.total, 100);
    assert.deepEqual(score.breakdown, {
      personalInfo: 20,
      professionalSummary: 15,
      experience: 25,
      education: 15,
      skills: 15,
      projects: 10,
    });
  });

  test('info pribadi dihitung per field', () => {
    const score = calculateCVScore({
      personalInfo: { fullName: 'Arya Afendi', email: 'arya@example.com', phone: '', location: '' },
    });
    assert.equal(score.breakdown.personalInfo, 10);
    assert.equal(score.total, 10);
    assert.ok(score.suggestions.includes('Add your phone number'));
    assert.ok(score.suggestions.includes('Consider adding your LinkedIn profile'));
  });

  test('ringkasan pendek bernilai 8, batas 50 karakter tetap 8, 51 jadi 15', () => {
    assert.equal(calculateCVScore({ professionalSummary: 'Singkat.' }).breakdown.professionalSummary, 8);
    assert.equal(calculateCVScore({ professionalSummary: 'x'.repeat(50) }).breakdown.professionalSummary, 8);
    assert.equal(calculateCVScore({ professionalSummary: 'x'.repeat(51) }).breakdown.professionalSummary, 15);
  });

  test('pengalaman: dasar 8 per item, bonus pencapaian dan deskripsi panjang', () => {
    const bare = { ...experience('e1'), achievements: [], description: 'pendek' };
    assert.equal(calculateCVScore({ experience: [bare] }).breakdown.experience, 8);
    assert.equal(calculateCVScore({ experience: [experience('e1')] }).breakdown.experience, 13);
  });

  test('skill dan pendidikan kena batas atas walau itemnya banyak', () => {
    const manySkills = Array.from({ length: 20 }, (_, i) => ({
      id: `s${i}`,
      name: `Skill ${i}`,
      level: 'Expert' as const,
      category: 'Technical' as const,
    }));
    assert.equal(calculateCVScore({ skills: manySkills }).breakdown.skills, 15);

    const manyEducation = Array.from({ length: 5 }, (_, i) => ({
      id: `d${i}`,
      institution: 'UNIMUS',
      degree: 'S1',
      fieldOfStudy: 'Informatika',
      startDate: '2022-09-01',
      endDate: '2026-02-01',
    }));
    assert.equal(calculateCVScore({ education: manyEducation }).breakdown.education, 15);
  });

  test('proyek: dasar 4, bonus teknologi dan tautan', () => {
    const bare = { id: 'p1', name: 'GenCV', description: 'Generator CV.', technologies: [] };
    assert.equal(calculateCVScore({ projects: [bare] }).breakdown.projects, 4);
    const rich = { ...bare, technologies: ['Next.js'], url: 'https://example.com' };
    assert.equal(calculateCVScore({ projects: [rich] }).breakdown.projects, 7);
  });

  test('saran muncul untuk skill di bawah lima dan pengalaman tunggal', () => {
    const score = calculateCVScore({
      experience: [experience('e1')],
      skills: [{ id: 's1', name: 'TypeScript', level: 'Advanced', category: 'Technical' }],
    });
    assert.ok(score.suggestions.includes('Consider adding more work experiences if available'));
    assert.ok(score.suggestions.includes('Add more relevant skills (aim for 5-10)'));
  });
});

describe('getCompletionPercentage dan isReadyForDownload', () => {
  test('persentase sama dengan total skor', () => {
    const cv = { personalInfo: fullPersonalInfo };
    assert.equal(getCompletionPercentage(cv), calculateCVScore(cv).total);
    assert.equal(getCompletionPercentage(cv), 20);
  });

  test('di bawah 60 belum siap unduh, 60 ke atas siap', () => {
    // personalInfo 20 + ringkasan 15 + pengalaman 13 = 48
    const below = {
      personalInfo: fullPersonalInfo,
      professionalSummary: 'x'.repeat(51),
      experience: [experience('e1')],
    };
    assert.equal(calculateCVScore(below).total, 48);
    assert.equal(isReadyForDownload(below), false);

    // tambah pendidikan 10 dan 1 skill 2 = 60 persis
    const atThreshold = {
      ...below,
      education: [
        { id: 'd1', institution: 'UNIMUS', degree: 'S1', fieldOfStudy: 'Informatika', startDate: '2022-09-01', endDate: '2026-02-01' },
      ],
      skills: [{ id: 's1', name: 'TypeScript', level: 'Advanced' as const, category: 'Technical' as const }],
    };
    assert.equal(calculateCVScore(atThreshold).total, 60);
    assert.equal(isReadyForDownload(atThreshold), true);
  });
});
