import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { jest } from '@jest/globals';
import app from '../app.js';
import { User } from '../models/User.js';
import { Interview } from '../models/Interview.js';
import { AIAnalysisHistory } from '../models/AIAnalysisHistory.js';

let mongoServer;
let studentToken;
let studentUser;
let studentToken2;
let studentUser2;
let officerToken;
let officerUser;

jest.setTimeout(60000);

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);

  // 1. Primary Student
  studentUser = await User.create({
    fullName: 'Alex Practice',
    email: 'alex_practice@apex.edu',
    password: 'Password123!',
    role: 'student',
    college: 'Apex Tech'
  });

  const s1Login = await request(app).post('/api/v1/auth/login').send({
    email: 'alex_practice@apex.edu',
    password: 'Password123!'
  });
  studentToken = s1Login.body.data.token;

  // 2. Secondary Student (for ownership tests)
  studentUser2 = await User.create({
    fullName: 'Beth Other',
    email: 'beth_other@apex.edu',
    password: 'Password123!',
    role: 'student',
    college: 'Apex Tech'
  });

  const s2Login = await request(app).post('/api/v1/auth/login').send({
    email: 'beth_other@apex.edu',
    password: 'Password123!'
  });
  studentToken2 = s2Login.body.data.token;

  // 3. Placement Officer
  officerUser = await User.create({
    fullName: 'Officer Smith',
    email: 'officer_smith@apex.edu',
    password: 'Password123!',
    role: 'placement_officer',
    isApproved: true,
    college: 'Apex Tech'
  });

  const oLogin = await request(app).post('/api/v1/auth/login').send({
    email: 'officer_smith@apex.edu',
    password: 'Password123!'
  });
  officerToken = oLogin.body.data.token;
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('AI Interactive Interview Preparation Suite (Phase 6)', () => {
  let createdInterviewId;
  let firstQuestionId;

  test('POST /api/v1/ai/interview/generate - Rejects unauthenticated requests (401)', async () => {
    const res = await request(app).post('/api/v1/ai/interview/generate').send({
      category: 'React',
      count: 3
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/v1/ai/interview/generate - Rejects non-student roles with 403 Forbidden', async () => {
    const res = await request(app)
      .post('/api/v1/ai/interview/generate')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ category: 'React', count: 3 });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/v1/ai/interview/generate - Generates questions for category and initializes session', async () => {
    const res = await request(app)
      .post('/api/v1/ai/interview/generate')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        category: 'React',
        roleOrSkill: 'Frontend Engineer',
        count: 3,
        difficulty: 'Intermediate'
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.interview).toBeDefined();
    expect(res.body.data.interview.questions).toHaveLength(3);
    expect(res.body.data.interview.category).toBe('React');

    createdInterviewId = res.body.data.interview._id;
    firstQuestionId = res.body.data.interview.questions[0]._id;

    expect(createdInterviewId).toBeDefined();
    expect(firstQuestionId).toBeDefined();
    expect(res.body.data.interview.questions[0].questionText).toBeDefined();
  });

  test('POST /api/v1/ai/interview/evaluate - Rejects answer with fewer than 10 characters', async () => {
    const res = await request(app)
      .post('/api/v1/ai/interview/evaluate')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        interviewId: createdInterviewId,
        questionId: firstQuestionId,
        userAnswer: 'Too short'
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/v1/ai/interview/evaluate - Enforces ownership (other student cannot submit answer)', async () => {
    const res = await request(app)
      .post('/api/v1/ai/interview/evaluate')
      .set('Authorization', `Bearer ${studentToken2}`) // Student 2 trying to answer Student 1's interview
      .send({
        interviewId: createdInterviewId,
        questionId: firstQuestionId,
        userAnswer: 'React uses Virtual DOM and fiber reconciliation algorithm to minimize real DOM mutations.'
      });

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/v1/ai/interview/evaluate - Evaluates answer with score (0-10), feedback, and updates session score', async () => {
    const candidateAnswer =
      'React creates an in-memory Virtual DOM tree representation. When state updates happen, React diffs the old and new VDOM trees using its reconciliation algorithm to determine minimal required mutations and batch update the real DOM.';

    const res = await request(app)
      .post('/api/v1/ai/interview/evaluate')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        interviewId: createdInterviewId,
        questionId: firstQuestionId,
        userAnswer: candidateAnswer
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.score).toBeGreaterThanOrEqual(5);
    expect(res.body.data.score).toBeLessThanOrEqual(10);
    expect(res.body.data.feedback).toBeDefined();
    expect(res.body.data.strengths).toBeInstanceOf(Array);
    expect(res.body.data.areasToImprove).toBeInstanceOf(Array);
    expect(res.body.data.overallSessionScore).toBeGreaterThanOrEqual(50);
  });

  test('GET /api/v1/ai/interview/history - Retrieves authenticated student interview sessions', async () => {
    const res = await request(app)
      .get('/api/v1/ai/interview/history')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toBeInstanceOf(Array);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.data[0]._id).toBe(createdInterviewId);
  });

  test('GET /api/v1/ai/interview/:id - Retrieves single interview session details', async () => {
    const res = await request(app)
      .get(`/api/v1/ai/interview/${createdInterviewId}`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data._id).toBe(createdInterviewId);
    expect(res.body.data.questions[0].userAnswer).toBeDefined();
    expect(res.body.data.questions[0].aiFeedback).toBeDefined();
  });

  test('GET /api/v1/ai/interview/:id - Enforces ownership (404 for other students)', async () => {
    const res = await request(app)
      .get(`/api/v1/ai/interview/${createdInterviewId}`)
      .set('Authorization', `Bearer ${studentToken2}`);

    expect(res.status).toBe(404);
  });

  test('AI Analysis History persists interview evaluation event', async () => {
    const history = await AIAnalysisHistory.findOne({
      user: studentUser._id,
      analysisType: 'interview_feedback'
    });

    expect(history).not.toBeNull();
    expect(history.overallScore).toBeGreaterThanOrEqual(50);
    expect(history.results.evaluation).toBeDefined();
  });
});
