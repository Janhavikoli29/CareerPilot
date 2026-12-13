import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { jest } from '@jest/globals';
import app from '../app.js';
import { User } from '../models/User.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { Job } from '../models/Job.js';
import { Company } from '../models/Company.js';
import { Resume } from '../models/Resume.js';
import { AIAnalysisHistory } from '../models/AIAnalysisHistory.js';

let mongoServer;
let studentToken;
let studentUser;
let testJob;

jest.setTimeout(60000);

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);

  studentUser = await User.create({
    fullName: 'Resume Candidate',
    email: 'resume_candidate@apex.edu',
    password: 'Password123!',
    role: 'student',
    college: 'Apex Tech'
  });

  await StudentProfile.create({
    user: studentUser._id,
    collegeName: 'Apex Tech',
    branch: 'Computer Science',
    graduationYear: 2026,
    cgpa: 8.8,
    skills: ['React', 'Node.js', 'MongoDB', 'AWS']
  });

  const sLogin = await request(app).post('/api/v1/auth/login').send({
    email: 'resume_candidate@apex.edu',
    password: 'Password123!'
  });
  studentToken = sLogin.body.data.token;

  const comp = await Company.create({
    name: 'Google',
    industry: 'Technology'
  });

  testJob = await Job.create({
    title: 'Software Engineer - Frontend',
    company: comp._id,
    companyName: 'Google',
    description: 'Design responsive web apps using React, TypeScript, and modern state management.',
    requiredTechnicalSkills: ['React', 'TypeScript', 'CSS', 'JavaScript'],
    location: 'Bangalore',
    jobType: 'Full-time',
    deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    postedBy: studentUser._id,
    isActive: true
  });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('AI Resume Analyzer & Matcher Suite (Phase 4)', () => {
  test('POST /api/v1/ai/resume/upload - Rejects file with spoofed magic bytes', async () => {
    // Send a text buffer claiming to be PDF
    const fakeBuffer = Buffer.from('This is not a real PDF file but a spoofed text payload');

    const res = await request(app)
      .post('/api/v1/ai/resume/upload')
      .set('Authorization', `Bearer ${studentToken}`)
      .attach('resume', fakeBuffer, {
        filename: 'resume.pdf',
        contentType: 'application/pdf'
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/magic bytes|expected PDF\/DOCX format/i);
  });

  test('POST /api/v1/ai/resume/upload - Rejects unsupported file extension', async () => {
    const txtBuffer = Buffer.from('Plain text file');

    const res = await request(app)
      .post('/api/v1/ai/resume/upload')
      .set('Authorization', `Bearer ${studentToken}`)
      .attach('resume', txtBuffer, {
        filename: 'resume.exe',
        contentType: 'application/x-msdownload'
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/v1/ai/resume/analyze - Evaluates raw text and returns Zod-validated ATS metrics', async () => {
    const sampleResume = `
      John Doe
      john.doe@gmail.com | (555) 123-4567 | San Francisco, CA
      
      PROFESSIONAL SUMMARY
      Software Engineer with expertise in building scalable web architectures using React, Node.js, and TypeScript.
      
      EDUCATION
      B.S. in Computer Science, University of California, 2024
      
      TECHNICAL SKILLS
      Languages & Frameworks: JavaScript, TypeScript, React, Node.js, Express, Python, SQL, PostgreSQL, Docker, AWS
      
      EXPERIENCE
      Software Engineering Intern | TechCorp (2023)
      - Developed responsive web interfaces using React and Tailwind CSS, increasing user engagement by 25%.
      - Architected REST APIs in Node.js and PostgreSQL with Docker containerization on AWS.
      
      PROJECTS
      CareerPilot Placement Portal
      - Engineered full-stack MERN platform with JWT authentication and automated ATS resume evaluation.
    `;

    const res = await request(app)
      .post('/api/v1/ai/resume/analyze')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ resumeText: sampleResume });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.overallScore).toBeGreaterThanOrEqual(50);
    expect(Array.isArray(res.body.data.technicalSkillsFound)).toBe(true);
    expect(res.body.data.technicalSkillsFound.length).toBeGreaterThan(0);
    expect(res.body.data.atsIndicators.contactInfoPresent).toBe(true);
    expect(res.body.data.atsIndicators.standardHeadings).toBe(true);
    expect(Array.isArray(res.body.data.improvementSuggestions)).toBe(true);
    expect(res.body.data.disclaimer).toMatch(/AI-estimated guidance/i);

    // Verify persisted to AIAnalysisHistory
    const history = await AIAnalysisHistory.findOne({ user: studentUser._id });
    expect(history).toBeDefined();
    expect(history.overallScore).toBe(res.body.data.overallScore);
  });

  test('POST /api/v1/ai/resume/match-job - Compares resume against job description', async () => {
    const resumeText = 'Experienced in JavaScript, React, CSS, Git, and Webpack for high performance UI.';

    const res = await request(app)
      .post('/api/v1/ai/resume/match-job')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        jobId: testJob._id.toString(),
        resumeText
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.matchPercentage).toBeDefined();
    expect(Array.isArray(res.body.data.matchingSkills)).toBe(true);
    expect(Array.isArray(res.body.data.missingSkills)).toBe(true);
    expect(Array.isArray(res.body.data.tailoringSuggestions)).toBe(true);
    expect(res.body.data.disclaimer).toMatch(/guidance/i);
  });

  test('POST /api/v1/ai/resume/match-job - Enforces resumeId ownership (404 for another user resume)', async () => {
    const otherUser = await User.create({
      fullName: 'Other Student',
      email: 'other_resume@apex.edu',
      password: 'Password123!',
      role: 'student',
      college: 'Apex Tech'
    });
    const otherResume = await Resume.create({
      user: otherUser._id,
      originalFilename: 'other.pdf',
      storedFilename: 'other-uuid.pdf',
      fileSize: 1024,
      mimeType: 'application/pdf',
      extractedText: 'Secret other student resume content with Node.js and Python'
    });

    const res = await request(app)
      .post('/api/v1/ai/resume/match-job')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        resumeId: otherResume._id.toString(),
        jobId: testJob._id.toString()
      });

    expect(res.status).toBe(404);
  });

  test('GET /api/v1/ai/resume/history - Retrieves user previous AI analysis history', async () => {
    const res = await request(app)
      .get('/api/v1/ai/resume/history')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
  });
});
