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
import { PlacementDrive } from '../models/PlacementDrive.js';
import { Notification } from '../models/Notification.js';

let mongoServer;
let studentToken;
let studentUser;
let officerToken;
let officerUser;
let officer2User;
let adminToken;
let adminUser;
let testCompany;
let testJob;
let testApplication;

jest.setTimeout(60000);

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);

  // 1. Create Student
  studentUser = await User.create({
    fullName: 'Jane Student',
    email: 'jane_student@apex.edu',
    password: 'Password123!',
    role: 'student',
    college: 'Apex Tech'
  });
  const sRes = await request(app).post('/api/v1/auth/login').send({
    email: 'jane_student@apex.edu',
    password: 'Password123!'
  });
  studentToken = sRes.body.data.token;

  await StudentProfile.create({
    user: studentUser._id,
    branch: 'Computer Science',
    graduationYear: 2026,
    cgpa: 8.8,
    skills: ['React', 'Node.js', 'MongoDB']
  });

  // 2. Create Officer 1
  officerUser = await User.create({
    fullName: 'David Officer',
    email: 'david_officer@apex.edu',
    password: 'Password123!',
    role: 'placement_officer',
    college: 'Apex Tech',
    isApproved: true
  });
  const oRes = await request(app).post('/api/v1/auth/login').send({
    email: 'david_officer@apex.edu',
    password: 'Password123!'
  });
  officerToken = oRes.body.data.token;

  // 3. Create Officer 2 (pending approval)
  officer2User = await User.create({
    fullName: 'Pending Officer',
    email: 'pending_officer@apex.edu',
    password: 'Password123!',
    role: 'placement_officer',
    college: 'Apex Tech',
    isApproved: false
  });

  // 4. Create Admin
  adminUser = await User.create({
    fullName: 'Super Admin',
    email: 'admin_test@careerpilot.com',
    password: 'Password123!',
    role: 'admin',
    college: 'Apex Tech'
  });
  const aRes = await request(app).post('/api/v1/auth/login').send({
    email: 'admin_test@careerpilot.com',
    password: 'Password123!'
  });
  adminToken = aRes.body.data.token;

  // 5. Seed a company, job, and application
  testCompany = await Company.create({
    name: 'Apex Robotics Corp',
    industry: 'Robotics',
    tier: 'Enterprise',
    createdBy: adminUser._id
  });

  testJob = await Job.create({
    title: 'Junior Robotics Software Engineer',
    company: testCompany._id,
    companyName: testCompany.name,
    description: 'Looking for enthusiastic engineers',
    location: 'Bangalore, India',
    jobType: 'Full-time',
    eligibleBranches: ['Computer Science', 'Data Science & AI'],
    requiredTechnicalSkills: ['Robotics', 'C++', 'Python'],
    minCgpa: 7.5,
    eligibleGraduationYears: [2026],
    deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    postedBy: officerUser._id
  });

  testApplication = await Application.create({
    student: studentUser._id,
    job: testJob._id,
    status: 'Applied',
    statusHistory: [{ status: 'Applied', notes: 'Initial application' }]
  });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Phase 7: Placement Officer & Admin Dashboards Test Suite', () => {
  // --- OFFICER TESTS ---
  describe('Placement Officer Endpoints', () => {
    it('1. GET /api/v1/officer/students retrieves student directory with filters', async () => {
      const res = await request(app)
        .get('/api/v1/officer/students?branch=Computer Science&minCgpa=8.0')
        .set('Authorization', `Bearer ${officerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
      expect(res.body.data[0].branch).toBe('Computer Science');
      expect(res.body.data[0].cgpa).toBeGreaterThanOrEqual(8.0);
    });

    it('2. GET /api/v1/officer/applications retrieves applications for officer jobs', async () => {
      const res = await request(app)
        .get('/api/v1/officer/applications')
        .set('Authorization', `Bearer ${officerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].job._id.toString()).toBe(testJob._id.toString());
    });

    it('3. PATCH /api/v1/officer/applications/:id/stage updates stage and creates notification', async () => {
      const interviewDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
      const res = await request(app)
        .patch(`/api/v1/officer/applications/${testApplication._id}/stage`)
        .set('Authorization', `Bearer ${officerToken}`)
        .send({
          status: 'Interview Scheduled',
          note: 'Technical Round 1 scheduled via Google Meet',
          interviewDate
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('Interview Scheduled');
      expect(res.body.data.statusHistory.length).toBe(2);

      // Verify notification sent to student
      const notification = await Notification.findOne({
        recipient: studentUser._id
      });
      expect(notification).not.toBeNull();
      expect(notification.title).toContain('Interview Scheduled');
    });

    it('4. POST /api/v1/officer/drives schedules a new placement drive and GET /drives lists it', async () => {
      const driveDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
      const postRes = await request(app)
        .post('/api/v1/officer/drives')
        .set('Authorization', `Bearer ${officerToken}`)
        .send({
          title: 'Apex Campus Tech Sprint 2026',
          company: testCompany._id,
          driveDate,
          venue: 'Virtual / Tech Auditorium',
          eligibilityCriteria: 'CGPA >= 7.5, CS/IT',
          rounds: [
            { roundNumber: 1, name: 'Online Coding Test' },
            { roundNumber: 2, name: 'Technical Interview' }
          ]
        });

      expect(postRes.status).toBe(201);
      expect(postRes.body.success).toBe(true);
      expect(postRes.body.data.title).toBe('Apex Campus Tech Sprint 2026');

      const getRes = await request(app)
        .get('/api/v1/officer/drives')
        .set('Authorization', `Bearer ${officerToken}`);

      expect(getRes.status).toBe(200);
      expect(getRes.body.data.length).toBeGreaterThan(0);
    });

    it('4b. GET /api/v1/officer/jobs retrieves officer posted jobs with applicantCount', async () => {
      const res = await request(app)
        .get('/api/v1/officer/jobs')
        .set('Authorization', `Bearer ${officerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].applicantCount).toBe(1);
    });

    it('5. GET /api/v1/officer/stats returns institutional placement telemetry', async () => {
      const res = await request(app)
        .get('/api/v1/officer/stats')
        .set('Authorization', `Bearer ${officerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('totalStudents');
      expect(res.body.data).toHaveProperty('placedStudents');
      expect(res.body.data).toHaveProperty('placementRate');
      expect(res.body.data).toHaveProperty('branchStats');
      expect(Array.isArray(res.body.data.branchStats)).toBe(true);
    });
  });

  // --- ADMIN TESTS ---
  describe('Platform Administrator Endpoints', () => {
    it('6. GET /api/v1/admin/users retrieves users with role filter and search', async () => {
      const res = await request(app)
        .get('/api/v1/admin/users?role=student')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
      expect(res.body.data.every((u) => u.role === 'student')).toBe(true);
    });

    it('7. PATCH /api/v1/admin/users/:id/toggle-status toggles isActive and prevents self-deactivation', async () => {
      // Toggle student status
      const res = await request(app)
        .patch(`/api/v1/admin/users/${studentUser._id}/toggle-status`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.isActive).toBe(false);

      // Reactivate student
      const reactivateRes = await request(app)
        .patch(`/api/v1/admin/users/${studentUser._id}/toggle-status`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(reactivateRes.status).toBe(200);
      expect(reactivateRes.body.data.isActive).toBe(true);

      // Self-deactivation prevention
      const selfRes = await request(app)
        .patch(`/api/v1/admin/users/${adminUser._id}/toggle-status`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(selfRes.status).toBe(400);
      expect(selfRes.body.message).toContain('Security violation');
    });

    it('8. PATCH /api/v1/admin/users/:id/approve-officer approves pending placement officer', async () => {
      const res = await request(app)
        .patch(`/api/v1/admin/users/${officer2User._id}/approve-officer`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.isApproved).toBe(true);
    });

    it('9. POST /api/v1/admin/companies creates company and prevents duplicates', async () => {
      const res = await request(app)
        .post('/api/v1/admin/companies')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Quantum Systems Ltd',
          industry: 'Quantum Computing',
          tier: 'FAANG+',
          headquarters: 'San Jose, CA',
          website: 'https://quantumsystems.io'
        });

      expect(res.status).toBe(201);
      expect(res.body.data.name).toBe('Quantum Systems Ltd');

      // Duplicate check
      const dupRes = await request(app)
        .post('/api/v1/admin/companies')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Quantum Systems Ltd',
          industry: 'Quantum Computing'
        });

      expect(dupRes.status).toBe(400);
      expect(dupRes.body.message).toContain('already exists');
    });

    it('10. GET /api/v1/admin/stats returns platform telemetry & AI operation totals', async () => {
      const res = await request(app)
        .get('/api/v1/admin/stats')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('users');
      expect(res.body.data).toHaveProperty('jobs');
      expect(res.body.data).toHaveProperty('applications');
      expect(res.body.data).toHaveProperty('ai');
      expect(res.body.data.users.admins).toBeGreaterThanOrEqual(1);
    });

    it('11. Security boundary: Student cannot access officer or admin endpoints', async () => {
      const officerAttempt = await request(app)
        .get('/api/v1/officer/students')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(officerAttempt.status).toBe(403);

      const adminAttempt = await request(app)
        .get('/api/v1/admin/users')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(adminAttempt.status).toBe(403);

      const officerAdminAttempt = await request(app)
        .get('/api/v1/admin/users')
        .set('Authorization', `Bearer ${officerToken}`);

      expect(officerAdminAttempt.status).toBe(403);
    });
  });
});
