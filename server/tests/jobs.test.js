import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { jest } from '@jest/globals';
import app from '../app.js';
import { User } from '../models/User.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { Company } from '../models/Company.js';
import { Job } from '../models/Job.js';
import { Bookmark } from '../models/Bookmark.js';

let mongoServer;
let studentToken;
let officerToken;
let otherOfficerToken;
let studentUser;
let officerUser;
let testJob;
let otherOfficerJob;

jest.setTimeout(60000);

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);

  // Setup Test Users
  const student = await User.create({
    fullName: 'Test Student',
    email: 'student_test@apex.edu',
    password: 'Password123!',
    role: 'student',
    college: 'Apex Tech'
  });
  studentUser = student;
  await StudentProfile.create({
    user: student._id,
    collegeName: 'Apex Tech',
    branch: 'Computer Science',
    graduationYear: 2026,
    cgpa: 8.5,
    skills: ['React', 'Node.js', 'SQL']
  });

  const officer = await User.create({
    fullName: 'Officer One',
    email: 'officer_one@apex.edu',
    password: 'Password123!',
    role: 'placement_officer',
    college: 'Apex Tech',
    isApproved: true
  });
  officerUser = officer;

  const otherOfficer = await User.create({
    fullName: 'Officer Two',
    email: 'officer_two@apex.edu',
    password: 'Password123!',
    role: 'placement_officer',
    college: 'Apex Tech',
    isApproved: true
  });

  // Get Auth Tokens
  const sLogin = await request(app).post('/api/v1/auth/login').send({
    email: 'student_test@apex.edu',
    password: 'Password123!'
  });
  studentToken = sLogin.body.data.token;

  const oLogin = await request(app).post('/api/v1/auth/login').send({
    email: 'officer_one@apex.edu',
    password: 'Password123!'
  });
  officerToken = oLogin.body.data.token;

  const o2Login = await request(app).post('/api/v1/auth/login').send({
    email: 'officer_two@apex.edu',
    password: 'Password123!'
  });
  otherOfficerToken = o2Login.body.data.token;

  // Setup Company & Jobs
  const company = await Company.create({
    name: 'Stripe',
    industry: 'Fintech',
    website: 'https://stripe.com'
  });

  testJob = await Job.create({
    title: 'Full Stack Engineer',
    company: company._id,
    companyName: 'Stripe',
    description: 'Build modern payment systems using React and Node.js.',
    requiredTechnicalSkills: ['React', 'Node.js', 'PostgreSQL'],
    location: 'Bangalore',
    salaryMin: 1200000,
    salaryMax: 2000000,
    jobType: 'Full-time',
    deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    eligibility: {
      minCgpa: 8.0,
      branches: ['Computer Science', 'Information Technology'],
      graduationYears: [2026]
    },
    postedBy: officer._id,
    isActive: true
  });

  otherOfficerJob = await Job.create({
    title: 'Cloud DevOps Engineer',
    company: company._id,
    companyName: 'Stripe',
    description: 'Manage AWS infrastructure and Kubernetes clusters.',
    requiredTechnicalSkills: ['AWS', 'Kubernetes', 'Docker'],
    location: 'Remote',
    salaryMin: 1500000,
    salaryMax: 2500000,
    jobType: 'Full-time',
    deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    eligibility: {
      minCgpa: 9.0, // Higher than student's CGPA (8.5)
      branches: ['Computer Science'],
      graduationYears: [2026]
    },
    postedBy: otherOfficer._id,
    isActive: true
  });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Jobs & Profile Specification Suite (Phase 2)', () => {
  test('GET /api/v1/jobs - Retrieves paginated list of jobs', async () => {
    const res = await request(app).get('/api/v1/jobs?page=1&limit=10');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(2);
    expect(res.body.pagination.total).toBeGreaterThanOrEqual(2);
  });

  test('GET /api/v1/jobs - Filters by search keyword', async () => {
    const res = await request(app).get('/api/v1/jobs?search=DevOps');

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].title).toMatch(/DevOps/i);
  });

  test('GET /api/v1/jobs - Filters by location', async () => {
    const res = await request(app).get('/api/v1/jobs?location=Bangalore');

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].location).toBe('Bangalore');
  });

  test('GET /api/v1/jobs/:id - Evaluates eligibility for authenticated student', async () => {
    // 1. Eligible job (student CGPA 8.5 >= min 8.0)
    const res1 = await request(app)
      .get(`/api/v1/jobs/${testJob._id}`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res1.status).toBe(200);
    expect(res1.body.data.isEligible).toBe(true);
    expect(res1.body.data.ineligibilityReasons.length).toBe(0);

    // 2. Ineligible job (student CGPA 8.5 < min 9.0)
    const res2 = await request(app)
      .get(`/api/v1/jobs/${otherOfficerJob._id}`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res2.status).toBe(200);
    expect(res2.body.data.isEligible).toBe(false);
    expect(res2.body.data.ineligibilityReasons[0]).toMatch(/CGPA/i);
  });

  test('POST /api/v1/jobs/:id/bookmark - Toggles bookmark and retrieves my bookmarks', async () => {
    // Bookmark test job
    const bmRes = await request(app)
      .post(`/api/v1/jobs/${testJob._id}/bookmark`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(bmRes.status).toBe(200);
    expect(bmRes.body.data.isBookmarked).toBe(true);

    // Get my bookmarks
    const getBmRes = await request(app)
      .get('/api/v1/jobs/bookmarks/my')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(getBmRes.status).toBe(200);
    expect(getBmRes.body.data.length).toBe(1);
    expect(getBmRes.body.data[0]._id.toString()).toBe(testJob._id.toString());

    // Unbookmark
    const unBmRes = await request(app)
      .post(`/api/v1/jobs/${testJob._id}/bookmark`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(unBmRes.status).toBe(200);
    expect(unBmRes.body.data.isBookmarked).toBe(false);
  });

  test('POST /api/v1/jobs - Student cannot create job (403 Forbidden)', async () => {
    const res = await request(app)
      .post('/api/v1/jobs')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Unauthorized Job',
        companyName: 'Fake Corp',
        description: 'Unauthorized job creation description',
        requiredTechnicalSkills: ['Java'],
        location: 'Remote',
        jobType: 'Full-time',
        deadline: new Date(Date.now() + 86400000).toISOString()
      });

    expect(res.status).toBe(403);
  });

  test('POST /api/v1/jobs - Placement officer can create job', async () => {
    const res = await request(app)
      .post('/api/v1/jobs')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({
        title: 'Junior QA Engineer',
        companyName: 'Stripe',
        description: 'Automate end to end tests with Cypress and Jest.',
        requiredTechnicalSkills: ['Cypress', 'JavaScript', 'Jest'],
        location: 'Hyderabad',
        salaryMin: 700000,
        salaryMax: 1200000,
        jobType: 'Full-time',
        deadline: new Date(Date.now() + 86400000).toISOString(),
        eligibility: {
          minCgpa: 7.0,
          branches: ['Computer Science'],
          graduationYears: [2026]
        }
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.title).toBe('Junior QA Engineer');
  });

  test('PUT /api/v1/jobs/:id - Officer cannot modify another officer’s job (returns 404)', async () => {
    // officerToken attempts to modify otherOfficerJob
    const res = await request(app)
      .put(`/api/v1/jobs/${otherOfficerJob._id}`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({
        title: 'Hacked Title'
      });

    expect(res.status).toBe(404);
  });

  test('GET & PUT /api/v1/profile - Retrieves and updates student profile', async () => {
    // Get profile
    const getRes = await request(app)
      .get('/api/v1/profile')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(getRes.status).toBe(200);
    expect(getRes.body.data.profile.cgpa).toBe(8.5);

    // Update profile skills & CGPA
    const updateRes = await request(app)
      .put('/api/v1/profile')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        cgpa: 9.2,
        skills: ['React', 'Node.js', 'PostgreSQL', 'Docker', 'AWS'],
        bio: 'Passionate full stack developer focused on performant cloud architectures.'
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.profile.cgpa).toBe(9.2);
    expect(updateRes.body.data.profile.skills).toContain('AWS');
  });
});
