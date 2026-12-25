import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { generateHTML } from '../packages/utils/html-generator';

const cv = {
  personalInfo: {
    fullName: 'Arya Afendi',
    email: 'arya@example.com',
    phone: '+6281234567890',
    location: 'Semarang',
    linkedinUrl: 'https://linkedin.com/in/arya',
    githubUrl: 'https://github.com/arya',
  },
  professionalSummary: 'Software engineer yang membangun produk web.',
  experience: [
    {
      id: 'e1',
      company: 'Meow Labs',
      position: 'Software Engineer',
      startDate: '2022-01-01',
      endDate: '',
      location: 'Semarang',
      description: 'Membangun produk untuk klien.',
      achievements: ['Merilis GenCV', 'Merilis Ordo'],
      isCurrent: true,
    },
    {
      id: 'e2',
      company: 'Studio Lama',
      position: 'Developer',
      startDate: '2020-01-01',
      endDate: '2021-12-31',
      location: 'Jepara',
      description: 'Membangun situs klien.',
      achievements: [],
      isCurrent: false,
    },
  ],
  education: [
    {
      id: 'd1',
      institution: 'Universitas Muhammadiyah Semarang',
      degree: 'S1',
      fieldOfStudy: 'Teknik Informatika',
      startDate: '2022-09-01',
      endDate: '2026-02-01',
      gpa: '3.80',
    },
  ],
  skills: [
    { id: 's1', name: 'TypeScript', level: 'Advanced' as const, category: 'Technical' as const },
    { id: 's2', name: 'Rust', level: 'Intermediate' as const, category: 'Technical' as const },
    { id: 's3', name: 'Komunikasi', level: 'Expert' as const, category: 'Soft' as const },
  ],
  projects: [
    {
      id: 'p1',
      name: 'GenCV',
      description: 'Generator CV berbasis AI.',
      technologies: ['Next.js', 'Puppeteer'],
      startDate: '2025-01-01',
      endDate: '2025-06-01',
    },
  ],
  languages: [{ id: 'l1', name: 'Bahasa Indonesia', proficiency: 'Native' as const }],
  certifications: [{ id: 'c1', name: 'Sertifikat Cloud', issuer: 'Penyedia Cloud', date: '2025-03-01' }],
};

describe('generateHTML', () => {
  test('menghasilkan dokumen HTML lengkap dengan nama di judul dan header', async () => {
    const html = await generateHTML(cv);
    assert.match(html, /<!DOCTYPE html>/);
    assert.match(html, /<title>CV - Arya Afendi<\/title>/);
    assert.match(html, /<h1 class="name">Arya Afendi<\/h1>/);
    assert.ok(html.includes('arya@example.com'));
    assert.ok(html.includes('+6281234567890'));
    assert.ok(html.includes('Semarang'));
  });

  test('semua bagian CV dirender', async () => {
    const html = await generateHTML(cv);
    for (const heading of [
      'Professional Summary',
      'Experience',
      'Education',
      'Skills',
      'Projects',
      'Languages',
      'Certifications',
    ]) {
      assert.ok(html.includes(`>${heading}</h2>`), `bagian ${heading} hilang`);
    }
    assert.ok(html.includes('Software engineer yang membangun produk web.'));
    assert.ok(html.includes('S1 in Teknik Informatika'));
    assert.ok(html.includes('GPA: 3.80'));
    assert.ok(html.includes('Bahasa Indonesia'));
    assert.ok(html.includes('Sertifikat Cloud'));
  });

  test('pekerjaan saat ini tampil Present, yang lampau tampil tanggal selesai', async () => {
    const html = await generateHTML(cv);
    assert.ok(html.includes('2022-01-01 - Present'));
    assert.ok(html.includes('2020-01-01 - 2021-12-31'));
  });

  test('pencapaian dirender sebagai item daftar, kosong berarti tanpa daftar', async () => {
    const html = await generateHTML(cv);
    assert.ok(html.includes('<li>Merilis GenCV</li>'));
    assert.ok(html.includes('<li>Merilis Ordo</li>'));
    assert.equal(html.match(/class="achievements"/g)?.length, 1);
  });

  test('skill dikelompokkan per kategori', async () => {
    const html = await generateHTML(cv);
    assert.ok(html.includes('<div class="skill-category-title">Technical</div>'));
    assert.ok(html.includes('<div class="skill-category-title">Soft</div>'));
    assert.ok(html.includes('<span class="skill-name">TypeScript</span>'));
    assert.ok(html.includes('<span class="skill-level">Advanced</span>'));
  });

  test('teknologi proyek dirender sebagai tag', async () => {
    const html = await generateHTML(cv);
    assert.ok(html.includes('<span class="tech-tag">Next.js</span>'));
    assert.ok(html.includes('<span class="tech-tag">Puppeteer</span>'));
    assert.ok(html.includes('2025-01-01 - 2025-06-01'));
  });

  test('bagian yang tidak ada tidak dirender', async () => {
    const html = await generateHTML({ personalInfo: cv.personalInfo });
    assert.ok(!html.includes('Professional Summary'));
    assert.ok(!html.includes('>Experience</h2>'));
    assert.ok(!html.includes('>Skills</h2>'));
    assert.ok(!html.includes('>Projects</h2>'));
  });

  test('CV kosong tetap menghasilkan kerangka HTML dengan judul Resume', async () => {
    const html = await generateHTML({});
    assert.match(html, /<!DOCTYPE html>/);
    assert.match(html, /<title>CV - Resume<\/title>/);
    assert.ok(!html.includes('<header'));
  });

  test('tautan opsional hanya tampil bila diisi', async () => {
    const withLinks = await generateHTML(cv);
    assert.ok(withLinks.includes('LinkedIn'));
    assert.ok(withLinks.includes('GitHub'));

    const withoutLinks = await generateHTML({
      personalInfo: { fullName: 'Arya Afendi', email: 'arya@example.com', phone: '', location: '' },
    });
    assert.ok(!withoutLinks.includes('LinkedIn'));
    assert.ok(!withoutLinks.includes('GitHub'));
    assert.ok(!withoutLinks.includes('Website'));
  });
});

describe('generateHTML template', () => {
  test('modern adalah bawaan dan memakai gradien khasnya', async () => {
    const html = await generateHTML(cv);
    assert.ok(html.includes('linear-gradient(135deg, #667eea 0%, #764ba2 100%)'));
  });

  test('classic memakai garis header tebal tanpa gradien modern', async () => {
    const html = await generateHTML(cv, 'classic');
    assert.ok(html.includes('border-bottom: 3px solid #1f2937'));
    assert.ok(!html.includes('#667eea'));
  });

  test('creative memakai header miring', async () => {
    const html = await generateHTML(cv, 'creative');
    assert.ok(html.includes('transform: skewY(-2deg)'));
  });

  test('minimal mematikan huruf kapital judul bagian', async () => {
    const html = await generateHTML(cv, 'minimal');
    assert.ok(html.includes('text-transform: none'));
  });

  test('template tidak dikenal jatuh ke modern', async () => {
    const html = await generateHTML(cv, 'tidak-ada' as any);
    assert.ok(html.includes('linear-gradient(135deg, #667eea 0%, #764ba2 100%)'));
  });
});
