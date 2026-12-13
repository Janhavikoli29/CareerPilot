import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { jest } from '@jest/globals';
import app from '../app.js';
import { User } from '../models/User.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { Company } from '../models/Company.js';
import { Job } from '../models/Job.js';
import { Application } from '../models/Application.js';
import { Notification } from '../models/Notification.js';

let mongoServer;
let studentToken;
let otherStudentToken;
let officerToken;
let studentUser;
let otherStudentUser;
let eligibleJob;
let expiredJob;
let highCgpaJob;

jest.setTimeout(60000);

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);

  // Student 1 (CGPA 8.2, CS)
  studentUser = await User.create({
    fullName: 'App Student',
    email: 'app_student@apex.edu',
    password: 'Password123!',
    role: 'student',
    college: 'Apex Tech'
  });
  await StudentProfile.create({
    user: studentUser._id,
    collegeName: 'Apex Tech',
    branch: 'Computer Science',
    graduationYear: 2026,
    cgpa: 8.2,
    skills: ['React', 'Node.js']
  });

  // Student 2 (Other Student)
  otherStudentUser = await User.create({
    fullName: 'Other Student',
    email: 'other_student@apex.edu',
    password: 'Password123!',
    role: 'student',
    college: 'Apex Tech'
  });
  await StudentProfile.create({
    user: otherStudentUser._id,
    collegeName: 'Apex Tech',
    branch: 'Information Technology',
    graduationYear: 2026,
    cgpa: 7.5
  });

  // Officer
  const officer = await User.create({
    fullName: 'Placement Head',
    email: 'head@apex.edu',
    password: 'Password123!',
    role: 'placement_officer',
    college: 'Apex Tech',
    isApproved: true
  });

  // Login tokens
  const sRes = await request(app).post('/api/v1/auth/login').send({
    email: 'app_student@apex.edu',
    password: 'Password123!'
  });
  studentToken = sRes.body.data.token;

  const o2Res = await request(app).post('/api/v1/auth/login').send({
    email: 'other_student@apex.edu',
    password: 'Password123!'
  });
  otherStudentToken = o2Res.body.data.token;

  const offRes = await request(app).post('/api/v1/auth/login').send({
    email: 'head@apex.edu',
    password: 'Password123!'
  });
  officerToken = offRes.body.data.token;

  // Company
  const company = await Company.create({
    name: 'Atlassian',
    industry: 'Enterprise Software'
  });

  // 1. Eligible Job (deadline +30d, min CGPA 7.5)
  eligibleJob = await Job.create({
    title: 'Graduate Software Engineer',
    company: company._id,
    companyName: 'Atlassian',
    description: 'Build Jira and Confluence features.',
    requiredTechnicalSkills: ['Java', 'React'],
    location: 'Bangalore',
    salaryMin: 1200000,
    salaryMax: 1800000,
    jobType: 'Full-time',
    deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    eligibility: {
      minCgpa: 7.5,
      branches: ['Computer Science', 'Information Technology'],
      graduationYears: [2026]
    },
    postedBy: officer._id,
    isActive: true
  });

  // 2. Expired Job (deadline in the past)
  expiredJob = await Job.create({
    title: 'Closed Position',
    company: company._id,
    companyName: 'Atlassian',
    description: 'Closed role description.',
    requiredTechnicalSkills: ['Java'],
    location: 'Bangalore',
    jobType: 'Full-time',
    deadline: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
    eligibility: { minCgpa: 7.0 },
    postedBy: officer._id,
    isActive: true
  });

  // 3. High CGPA Job (min CGPA 9.5 > student's 8.2)
  highCgpaJob = await Job.create({
    title: 'Research Fellow',
    company: company._id,
    companyName: 'Atlassian',
    description: 'High criteria position.',
    requiredTechnicalSkills: ['Python'],
    location: 'Remote',
    jobType: 'Full-time',
    deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    eligibility: { minCgpa: 9.5 },
    postedBy: officer._id,
    isActive: true
  });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Application & Tracker Specification Suite (Phase 3)', () => {
  let createdAppId;

  test('POST /api/v1/applications - Successfully applies for eligible job', async () => {
    const res = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        jobId: eligibleJob._id.toString(),
        notes: 'Excited about Atlassian products',
        recruiter: {
          name: 'Sarah Connor',
          email: 'sarah@atlassian.com',
          phone: '+1 555-0199'
        }
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('Applied');
    expect(res.body.data.statusHistory.length).toBe(1);
    createdAppId = res.body.data._id;

    // Check notification was generated
    const notifs = await Notification.find({ recipient: studentUser._id });
    expect(notifs.length).toBeGreaterThanOrEqual(1);
    expect(notifs[0].title).toBe('Application Submitted');
  });

  test('POST /api/v1/applications - Rejects duplicate submission', async () => {
    const res = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        jobId: eligibleJob._id.toString()
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/already applied/i);
  });

  test('POST /api/v1/applications - Rejects application if deadline has expired', async () => {
    const res = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        jobId: expiredJob._id.toString()
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/deadline expired/i);
  });

  test('POST /api/v1/applications - Rejects application if CGPA cutoff is not met', async () => {
    const res = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        jobId: highCgpaJob._id.toString()
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Ineligible.*CGPA/i);
  });

  test('GET /api/v1/applications/my - Retrieves student application list', async () => {
    const res = await request(app)
      .get('/api/v1/applications/my')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data[0].job.companyName).toBe('Atlassian');
  });

  test('GET /api/v1/applications/:id - Enforces ownership (404 for other students)', async () => {
    // Other student tries to view createdAppId
    const res = await request(app)
      .get(`/api/v1/applications/${createdAppId}`)
      .set('Authorization', `Bearer ${otherStudentToken}`);

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('PATCH /api/v1/applications/:id/status - Updates stage and appends history', async () => {
    const interviewDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    const res = await request(app)
      .patch(`/api/v1/applications/${createdAppId}/status`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        status: 'Interview Scheduled',
        notes: 'Technical screen scheduled with engineering lead',
        interviewDate
      });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('Interview Scheduled');
    expect(res.body.data.statusHistory.length).toBe(2);
    expect(res.body.data.interviewDate).toBeDefined();
  });

  test('PATCH /api/v1/applications/:id/notes - Updates notes and recruiter information', async () => {
    const res = await request(app)
      .patch(`/api/v1/applications/${createdAppId}/notes`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        notes: 'Updated prep notes: Review distributed systems concepts',
        recruiter: {
          name: 'Sarah Connor',
          phone: '+1 555-9999'
        }
      });

    expect(res.status).toBe(200);
    expect(res.body.data.notes).toMatch(/Review distributed systems/i);
    expect(res.body.data.recruiter.phone).toBe('+1 555-9999');
  });

  test('GET /api/v1/applications/stats/student - Computes dashboard metrics and Recharts series', async () => {
    const res = await request(app)
      .get('/api/v1/applications/stats/student')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.counts.total).toBe(1);
    expect(res.body.data.counts.interviewScheduled).toBe(1);
    expect(Array.isArray(res.body.data.statusDistribution)).toBe(true);
    expect(Array.isArray(res.body.data.monthlyActivity)).toBe(true);
    expect(res.body.data.upcomingInterviews.length).toBe(1);
  });

  test('DELETE /api/v1/applications/:id - Archives application', async () => {
    const res = await request(app)
      .delete(`/api/v1/applications/${createdAppId}`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    // Verify it is archived
    const appDoc = await Application.findById(createdAppId);
    expect(appDoc.isArchived).toBe(true);
  });
});
