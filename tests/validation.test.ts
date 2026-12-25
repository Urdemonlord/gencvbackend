import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateEmail,
  validatePhone,
  validateUrl,
  validateDate,
  validatePersonalInfo,
  validateExperience,
  validateEducation,
  validateSkills,
  validateProjects,
  validateCVData,
  isValidForPDFGeneration,
} from '../packages/utils/validation';

const validPersonalInfo = {
  fullName: 'Arya Afendi',
  email: 'arya@example.com',
  phone: '+6281234567890',
  location: 'Semarang',
  linkedinUrl: 'https://linkedin.com/in/arya',
  githubUrl: 'https://github.com/arya',
  websiteUrl: 'https://arya.example.com',
};

const validExperience = {
  id: 'exp-1',
  company: 'Meow Labs',
  position: 'Software Engineer',
  startDate: '2022-01-01',
  endDate: '2024-01-01',
  location: 'Semarang',
  description: 'Membangun produk web untuk klien.',
  achievements: ['Merilis produk pertama'],
  isCurrent: false,
};

const validEducation = {
  id: 'edu-1',
  institution: 'Universitas Muhammadiyah Semarang',
  degree: 'S1',
  fieldOfStudy: 'Teknik Informatika',
  startDate: '2022-09-01',
  endDate: '2026-02-01',
};

describe('validateEmail', () => {
  test('menerima email yang valid', () => {
    assert.equal(validateEmail('arya@example.com'), true);
    assert.equal(validateEmail('a.b+c@sub.domain.co.id'), true);
  });

  test('menolak email tanpa @ atau tanpa domain bertitik', () => {
    assert.equal(validateEmail('arya.example.com'), false);
    assert.equal(validateEmail('arya@example'), false);
    assert.equal(validateEmail('@example.com'), false);
    assert.equal(validateEmail('arya@'), false);
  });

  test('menolak email dengan spasi dan string kosong', () => {
    assert.equal(validateEmail('arya afendi@example.com'), false);
    assert.equal(validateEmail(''), false);
  });
});

describe('validatePhone', () => {
  test('menerima nomor internasional', () => {
    assert.equal(validatePhone('+6281234567890'), true);
    assert.equal(validatePhone('6281234567890'), true);
  });

  test('mengabaikan spasi, strip, dan tanda kurung', () => {
    assert.equal(validatePhone('+62 812-3456-7890'), true);
    assert.equal(validatePhone('(62) 812 3456 7890'), true);
  });

  test('menolak nomor yang diawali 0, huruf, dan yang terlalu panjang', () => {
    assert.equal(validatePhone('081234567890'), false);
    assert.equal(validatePhone('+62-abc-7890'), false);
    assert.equal(validatePhone('+12345678901234567'), false);
    assert.equal(validatePhone(''), false);
  });
});

describe('validateUrl', () => {
  test('menerima URL lengkap', () => {
    assert.equal(validateUrl('https://github.com/arya'), true);
    assert.equal(validateUrl('http://example.com/path?q=1'), true);
  });

  test('menolak skema berbahaya dan bukan web', () => {
    assert.equal(validateUrl('javascript:alert(1)'), false);
    assert.equal(validateUrl('JaVaScRiPt:alert(1)'), false);
    assert.equal(validateUrl('  javascript:alert(1)'), false);
    assert.equal(validateUrl('data:text/html,<script>alert(1)</script>'), false);
    assert.equal(validateUrl('ftp://example.com/file'), false);
    assert.equal(validateUrl('file:///etc/passwd'), false);
    assert.equal(validateUrl('vbscript:msgbox(1)'), false);
    assert.equal(validateUrl('blob:https://example.com/id'), false);
  });

  test('skema berbahaya di field tautan personalInfo dilaporkan', () => {
    const errors = validatePersonalInfo({
      ...validPersonalInfo,
      linkedinUrl: 'javascript:alert(1)',
      websiteUrl: 'data:text/html,halo',
    });
    assert.deepEqual(
      errors.map((e) => e.field).sort(),
      ['linkedinUrl', 'websiteUrl'],
    );
  });

  test('menolak domain tanpa skema dan teks acak', () => {
    assert.equal(validateUrl('github.com/arya'), false);
    assert.equal(validateUrl('bukan url'), false);
    assert.equal(validateUrl(''), false);
  });
});

describe('validateDate', () => {
  test('menerima tanggal ISO', () => {
    assert.equal(validateDate('2024-01-15'), true);
  });

  test('menolak tanggal tidak valid dan string kosong', () => {
    assert.equal(validateDate('bukan-tanggal'), false);
    assert.equal(validateDate('2024-13-45'), false);
    assert.equal(validateDate(''), false);
  });
});

describe('validatePersonalInfo', () => {
  test('data lengkap tidak menghasilkan error', () => {
    assert.deepEqual(validatePersonalInfo(validPersonalInfo), []);
  });

  test('personalInfo kosong menghasilkan satu error wajib', () => {
    const errors = validatePersonalInfo(undefined);
    assert.equal(errors.length, 1);
    assert.equal(errors[0].field, 'personalInfo');
  });

  test('nama terlalu pendek dan email hilang dilaporkan per field', () => {
    const errors = validatePersonalInfo({ fullName: 'A' });
    assert.deepEqual(
      errors.map((e) => e.field).sort(),
      ['email', 'fullName'],
    );
  });

  test('email tidak valid dilaporkan', () => {
    const errors = validatePersonalInfo({ ...validPersonalInfo, email: 'salah' });
    assert.deepEqual(errors.map((e) => e.field), ['email']);
  });

  test('field opsional yang diisi salah tetap dilaporkan', () => {
    const errors = validatePersonalInfo({
      ...validPersonalInfo,
      phone: 'abc',
      linkedinUrl: 'linkedin.com/in/arya',
      githubUrl: 'bukan-url',
      websiteUrl: 'example',
    });
    assert.deepEqual(
      errors.map((e) => e.field).sort(),
      ['githubUrl', 'linkedinUrl', 'phone', 'websiteUrl'],
    );
  });

  test('field opsional kosong tidak dilaporkan', () => {
    const errors = validatePersonalInfo({
      fullName: 'Arya Afendi',
      email: 'arya@example.com',
    });
    assert.deepEqual(errors, []);
  });
});

describe('validateExperience', () => {
  test('pengalaman opsional: kosong atau tidak ada berarti valid', () => {
    assert.deepEqual(validateExperience([]), []);
    assert.deepEqual(validateExperience(undefined as any), []);
  });

  test('pengalaman valid tidak menghasilkan error', () => {
    assert.deepEqual(validateExperience([validExperience]), []);
  });

  test('pekerjaan saat ini tidak wajib punya tanggal selesai', () => {
    const current = { ...validExperience, isCurrent: true, endDate: '' };
    assert.deepEqual(validateExperience([current]), []);
  });

  test('pekerjaan lampau tanpa tanggal selesai dilaporkan', () => {
    const past = { ...validExperience, endDate: '' };
    const errors = validateExperience([past]);
    assert.deepEqual(errors.map((e) => e.field), ['experience.0.endDate']);
  });

  test('tanggal selesai sebelum tanggal mulai dilaporkan', () => {
    const reversed = { ...validExperience, startDate: '2024-06-01', endDate: '2024-01-01' };
    const errors = validateExperience([reversed]);
    assert.equal(errors.length, 1);
    assert.equal(errors[0].field, 'experience.0.endDate');
    assert.match(errors[0].message, /after start date/);
  });

  test('perusahaan, posisi, tanggal mulai, dan deskripsi pendek dilaporkan', () => {
    const errors = validateExperience([
      { company: '', position: 'X', startDate: 'salah', endDate: '2024-01-01', isCurrent: false, description: 'pendek' },
    ]);
    assert.deepEqual(
      errors.map((e) => e.field).sort(),
      [
        'experience.0.company',
        'experience.0.description',
        'experience.0.position',
        'experience.0.startDate',
      ],
    );
  });

  test('indeks item kedua dipakai pada nama field', () => {
    const errors = validateExperience([validExperience, { ...validExperience, company: '' }]);
    assert.deepEqual(errors.map((e) => e.field), ['experience.1.company']);
  });
});

describe('validateEducation', () => {
  test('pendidikan opsional dan yang valid lolos', () => {
    assert.deepEqual(validateEducation([]), []);
    assert.deepEqual(validateEducation([validEducation]), []);
  });

  test('field wajib yang kosong dilaporkan', () => {
    const errors = validateEducation([
      { institution: '', degree: '', fieldOfStudy: '', startDate: '', endDate: '' },
    ]);
    assert.deepEqual(
      errors.map((e) => e.field).sort(),
      [
        'education.0.degree',
        'education.0.endDate',
        'education.0.fieldOfStudy',
        'education.0.institution',
        'education.0.startDate',
      ],
    );
  });

  test('tanggal selesai sebelum tanggal mulai dilaporkan', () => {
    const reversed = { ...validEducation, startDate: '2026-01-01', endDate: '2022-01-01' };
    const errors = validateEducation([reversed]);
    assert.equal(errors.length, 1);
    assert.equal(errors[0].field, 'education.0.endDate');
  });
});

describe('validateSkills', () => {
  test('skill valid lolos, daftar kosong lolos', () => {
    assert.deepEqual(validateSkills([]), []);
    assert.deepEqual(
      validateSkills([{ id: 's1', name: 'TypeScript', level: 'Advanced', category: 'Technical' }]),
      [],
    );
  });

  test('level dan kategori di luar daftar ditolak', () => {
    const errors = validateSkills([
      { id: 's1', name: 'TypeScript', level: 'Master', category: 'Hard' },
    ]);
    assert.deepEqual(
      errors.map((e) => e.field).sort(),
      ['skills.0.category', 'skills.0.level'],
    );
  });

  test('nama skill terlalu pendek ditolak', () => {
    const errors = validateSkills([
      { id: 's1', name: 'C', level: 'Expert', category: 'Technical' },
    ]);
    assert.deepEqual(errors.map((e) => e.field), ['skills.0.name']);
  });
});

describe('validateProjects', () => {
  test('proyek valid lolos, daftar kosong lolos', () => {
    assert.deepEqual(validateProjects([]), []);
    assert.deepEqual(
      validateProjects([
        {
          id: 'p1',
          name: 'GenCV',
          description: 'Generator CV berbasis AI.',
          technologies: ['Next.js'],
          url: 'https://example.com',
          githubUrl: 'https://github.com/arya/gencv',
        },
      ]),
      [],
    );
  });

  test('deskripsi pendek dan URL salah dilaporkan', () => {
    const errors = validateProjects([
      { id: 'p1', name: 'GenCV', description: 'pendek', technologies: [], url: 'example', githubUrl: 'github' },
    ]);
    assert.deepEqual(
      errors.map((e) => e.field).sort(),
      ['projects.0.description', 'projects.0.githubUrl', 'projects.0.url'],
    );
  });
});

describe('validateCVData dan isValidForPDFGeneration', () => {
  const validCV = {
    personalInfo: validPersonalInfo,
    professionalSummary: 'Software engineer dengan pengalaman membangun produk web.',
    experience: [validExperience],
    education: [validEducation],
    skills: [{ id: 's1', name: 'TypeScript', level: 'Advanced' as const, category: 'Technical' as const }],
    projects: [
      { id: 'p1', name: 'GenCV', description: 'Generator CV berbasis AI.', technologies: ['Next.js'] },
    ],
  };

  test('CV lengkap valid dan siap dibuat PDF', () => {
    assert.deepEqual(validateCVData(validCV), []);
    assert.equal(isValidForPDFGeneration(validCV), true);
  });

  test('error dari semua bagian digabung', () => {
    const errors = validateCVData({
      personalInfo: { ...validPersonalInfo, email: 'salah' },
      skills: [{ id: 's1', name: 'C', level: 'Expert', category: 'Technical' }],
      projects: [{ id: 'p1', name: 'X', description: 'pendek', technologies: [] }],
    } as any);
    assert.deepEqual(
      errors.map((e) => e.field).sort(),
      ['email', 'projects.0.description', 'projects.0.name', 'skills.0.name'],
    );
  });

  test('CV tanpa personalInfo tidak siap dibuat PDF', () => {
    assert.equal(isValidForPDFGeneration({}), false);
    assert.equal(isValidForPDFGeneration({ personalInfo: { ...validPersonalInfo, email: 'salah' } }), false);
  });
});
