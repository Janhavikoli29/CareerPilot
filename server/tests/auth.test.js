import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { jest } from '@jest/globals';
import app from '../app.js';
import { User } from '../models/User.js';
import { StudentProfile } from '../models/StudentProfile.js';

let mongoServer;

// Extend timeout for initial Mongo binary download on Windows
jest.setTimeout(120000);

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);
}, 120000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  await User.deleteMany({});
  await StudentProfile.deleteMany({});
});

describe('Authentication & Authorization Suite (Phase 1)', () => {
  const validStudent = {
    fullName: 'Jane Doe',
    email: 'jane@example.com',
    password: 'Password123!',
    confirmPassword: 'Password123!',
    college: 'Apex Engineering Institute',
    graduationYear: 2026,
    branch: 'Computer Science',
    role: 'student'
  };

  test('POST /api/v1/auth/register - Successfully registers a student and creates profile', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send(validStudent);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.email).toBe('jane@example.com');
    expect(res.body.data.user.role).toBe('student');
    expect(res.body.data.profile.branch).toBe('Computer Science');
    expect(res.body.data.profile.graduationYear).toBe(2026);
  });

  test('POST /api/v1/auth/register - Rejects duplicate email', async () => {
    await request(app).post('/api/v1/auth/register').send(validStudent);

    const res = await request(app)
      .post('/api/v1/auth/register')
      .send(validStudent);

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/already exists/i);
  });

  test('POST /api/v1/auth/register - Fails validation when passwords mismatch', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        ...validStudent,
        confirmPassword: 'DifferentPassword123!'
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/passwords do not match/i);
  });

  test('POST /api/v1/auth/register - Placement officer registration requires approval', async () => {
    const officerData = {
      fullName: 'Prof. John Smith',
      email: 'officer@example.com',
      password: 'Password123!',
      confirmPassword: 'Password123!',
      college: 'Apex Engineering Institute',
      role: 'placement_officer'
    };

    const res = await request(app)
      .post('/api/v1/auth/register')
      .send(officerData);

    expect(res.status).toBe(201);
    expect(res.body.data.requiresApproval).toBe(true);
    expect(res.body.data.user.isApproved).toBe(false);

    // Attempting login as unapproved officer must fail with 403
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: officerData.email,
        password: officerData.password
      });

    expect(loginRes.status).toBe(403);
    expect(loginRes.body.success).toBe(false);
    expect(loginRes.body.message).toMatch(/approval/i);
  });

  test('POST /api/v1/auth/login - Successfully logs in with correct credentials', async () => {
    await request(app).post('/api/v1/auth/register').send(validStudent);

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: validStudent.email,
        password: validStudent.password
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.email).toBe(validStudent.email);
  });

  test('POST /api/v1/auth/login - Rejects invalid password', async () => {
    await request(app).post('/api/v1/auth/register').send(validStudent);

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: validStudent.email,
        password: 'WrongPassword999!'
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/invalid email or password/i);
  });

  test('GET /api/v1/auth/me - Protects route without token', async () => {
    const res = await request(app).get('/api/v1/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('GET /api/v1/auth/me - Retrieves current user with valid Bearer token', async () => {
    const registerRes = await request(app)
      .post('/api/v1/auth/register')
      .send(validStudent);

    const token = registerRes.body.data.token;

    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe(validStudent.email);
    expect(res.body.data.profile.collegeName).toBe(validStudent.college);
  });

  test('Token of deactivated user is rejected with 401', async () => {
    const registerRes = await request(app)
      .post('/api/v1/auth/register')
      .send(validStudent);

    const token = registerRes.body.data.token;
    const userId = registerRes.body.data.user.id;

    // Deactivate user in DB
    await User.findByIdAndUpdate(userId, { isActive: false });

    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/deactivated/i);
  });

  test('Forgot Password and Reset Password workflow', async () => {
    await request(app).post('/api/v1/auth/register').send(validStudent);

    const forgotRes = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: validStudent.email });

    expect(forgotRes.status).toBe(200);
    expect(forgotRes.body.success).toBe(true);
    expect(forgotRes.body.data.devResetUrl).toBeDefined();

    // Extract token from reset URL
    const resetUrl = forgotRes.body.data.devResetUrl;
    const token = resetUrl.split('/reset-password/')[1];

    const resetRes = await request(app)
      .post(`/api/v1/auth/reset-password/${token}`)
      .send({
        password: 'BrandNewPassword123!',
        confirmPassword: 'BrandNewPassword123!'
      });

    expect(resetRes.status).toBe(200);
    expect(resetRes.body.success).toBe(true);
    expect(resetRes.body.data.token).toBeDefined();

    // Verify login with new password works
    const newLoginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: validStudent.email,
        password: 'BrandNewPassword123!'
      });

    expect(newLoginRes.status).toBe(200);
    expect(newLoginRes.body.success).toBe(true);
  });
});
