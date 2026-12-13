import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { jest } from '@jest/globals';
import app from '../app.js';
import { User } from '../models/User.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { Job } from '../models/Job.js';
import { Company } from '../models/Company.js';
import { Application } from '../models/Application.js';
import { AIAnalysisHistory } from '../models/AIAnalysisHistory.js';

let mongoServer;
let studentToken;
let studentUser;
let officerToken;
let officerUser;
let testCompany;
let jobReactNode;
let jobPythonData;
let jobHighCgpa;
let jobExpired;

jest.setTimeout(60000);

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);

  // 1. Create Student
  studentUser = await User.create({
    fullName: 'Jane Rec Student',
    email: 'rec_student@apex.edu',
    password: 'Password123!',
    role: 'student',
    college: 'Apex Tech'
  });

  await StudentProfile.create({
    user: studentUser._id,
    collegeName: 'Apex Tech',
    branch: 'Computer Science',
    graduationYear: 2026,
    cgpa: 8.5,
    skills: ['React', 'JavaScript', 'Node.js', 'Express', 'MongoDB'],
    preferredRoles: ['Frontend Developer', 'Full Stack Developer'],
    preferredLocations: ['Bangalore', 'Remote']
  });

  const sLogin = await request(app).post('/api/v1/auth/login').send({
    email: 'rec_student@apex.edu',
    password: 'Password123!'
  });
  studentToken = sLogin.body.data.token;

  // 2. Create Placement Officer
  officerUser = await User.create({
    fullName: 'Officer Dave',
    email: 'officer_dave@apex.edu',
    password: 'Password123!',
    role: 'placement_officer',
    isApproved: true,
    college: 'Apex Tech'
  });

  const oLogin = await request(app).post('/api/v1/auth/login').send({
    email: 'officer_dave@apex.edu',
    password: 'Password123!'
  });
  officerToken = oLogin.body.data.token;

  // 3. Create Company
  testCompany = await Company.create({
    name: 'TechFlow Systems',
    industry: 'Software'
  });

  // 4. Create High Match Job (React + Node.js in Bangalore)
  jobReactNode = await Job.create({
    title: 'Full Stack Developer',
    company: testCompany._id,
    companyName: 'TechFlow Systems',
    description: 'Build modern responsive full stack applications with React and Node.js.',
    requiredTechnicalSkills: ['React', 'Node.js', 'MongoDB', 'Docker'],
    location: 'Bangalore',
    jobType: 'Full-time',
    deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    postedBy: officerUser._id,
    isActive: true,
    eligibility: {
      minCgpa: 7.5,
      branches: ['Computer Science', 'Information Technology'],
      graduationYears: [2026]
    }
  });

  // 5. Create Moderate Match Job (Python + SQL)
  jobPythonData = await Job.create({
    title: 'Data Platform Engineer',
    company: testCompany._id,
    companyName: 'TechFlow Systems',
    description: 'Data analytics and pipeline engineering using Python, PostgreSQL and AWS.',
    requiredTechnicalSkills: ['Python', 'SQL', 'PostgreSQL', 'AWS'],
    location: 'Hyderabad',
    jobType: 'Full-time',
    deadline: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
    postedBy: officerUser._id,
    isActive: true,
    eligibility: {
      minCgpa: 7.0,
      branches: [],
      graduationYears: []
    }
  });

  // 6. Create High CGPA Job (Student CGPA 8.5 < 9.0 -> Ineligible)
  jobHighCgpa = await Job.create({
    title: 'Quantum Algorithm Researcher',
    company: testCompany._id,
    companyName: 'TechFlow Systems',
    description: 'Quantum and HPC research requiring near perfect academic standing.',
    requiredTechnicalSkills: ['React', 'Node.js', 'Algorithms'],
    location: 'Bangalore',
    jobType: 'Full-time',
    deadline: new Date(Date.now() + 40 * 24 * 60 * 60 * 1000),
    postedBy: officerUser._id,
    isActive: true,
    eligibility: {
      minCgpa: 9.0,
      branches: ['Computer Science'],
      graduationYears: [2026]
    }
  });

  // 7. Create Expired Job
  jobExpired = await Job.create({
    title: 'Legacy Webmaster',
    company: testCompany._id,
    companyName: 'TechFlow Systems',
    description: 'Maintenance role for legacy portal.',
    requiredTechnicalSkills: ['React', 'JavaScript'],
    location: 'Remote',
    jobType: 'Contract',
    deadline: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // In the past!
    postedBy: officerUser._id,
    isActive: true
  });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('AI Job Recommendations Suite (Phase 5)', () => {
  test('GET /api/v1/ai/recommendations - Rejects unauthenticated request (401)', async () => {
    const res = await request(app).get('/api/v1/ai/recommendations');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('GET /api/v1/ai/recommendations - Rejects non-student roles with 403 Forbidden', async () => {
    const res = await request(app)
      .get('/api/v1/ai/recommendations')
      .set('Authorization', `Bearer ${officerToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test('GET /api/v1/ai/recommendations - Retrieves tailored recommendations for student', async () => {
    const res = await request(app)
      .get('/api/v1/ai/recommendations')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.recommendations).toBeInstanceOf(Array);
    expect(res.body.data.recommendations.length).toBeGreaterThan(0);

    const firstRec = res.body.data.recommendations[0];
    expect(firstRec.jobId).toBeDefined();
    expect(firstRec.matchPercentage).toBeGreaterThanOrEqual(30);
    expect(firstRec.reason).toBeDefined();
    expect(firstRec.matchingSkills).toBeInstanceOf(Array);
    expect(firstRec.missingSkills).toBeInstanceOf(Array);
    expect(firstRec.job).toBeDefined();
    expect(firstRec.job.title).toBeDefined();

    // Verify top recommendation is the Full Stack Developer role due to React + Node.js overlap
    expect(firstRec.jobId).toBe(jobReactNode._id.toString());
    expect(firstRec.matchingSkills).toEqual(
      expect.arrayContaining(['React', 'Node.js', 'MongoDB'])
    );
  });

  test('GET /api/v1/ai/recommendations - Strictly excludes academically ineligible jobs (CGPA cutoff)', async () => {
    const res = await request(app)
      .get('/api/v1/ai/recommendations')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    const recIds = res.body.data.recommendations.map((r) => r.jobId);
    expect(recIds).not.toContain(jobHighCgpa._id.toString());
  });

  test('GET /api/v1/ai/recommendations - Strictly excludes expired jobs', async () => {
    const res = await request(app)
      .get('/api/v1/ai/recommendations')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    const recIds = res.body.data.recommendations.map((r) => r.jobId);
    expect(recIds).not.toContain(jobExpired._id.toString());
  });

  test('GET /api/v1/ai/recommendations - Excludes jobs the student has already applied to', async () => {
    // Student applies to the React/Node role
    await Application.create({
      student: studentUser._id,
      job: jobReactNode._id,
      company: testCompany._id,
      status: 'Applied'
    });

    const res = await request(app)
      .get('/api/v1/ai/recommendations')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    const recIds = res.body.data.recommendations.map((r) => r.jobId);
    expect(recIds).not.toContain(jobReactNode._id.toString());
  });

  test('GET /api/v1/ai/recommendations - Respects limit and minMatch filter params', async () => {
    const res = await request(app)
      .get('/api/v1/ai/recommendations?limit=1&minMatch=99')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.recommendations.length).toBe(0);
  });

  test('AI Analysis History persists recommendation event', async () => {
    const history = await AIAnalysisHistory.findOne({
      user: studentUser._id,
      analysisType: 'job_recommendation'
    });

    expect(history).not.toBeNull();
    expect(history.results).toBeDefined();
    expect(history.results.recommendationsCount).toBeDefined();
  });
});
