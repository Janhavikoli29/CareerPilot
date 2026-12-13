import { Interview } from '../models/Interview.js';
import { GeminiService } from './geminiService.js';
import { ApiError } from '../utils/ApiError.js';

export const VALID_CATEGORIES = [
  'Java',
  'Python',
  'JavaScript',
  'React',
  'Node.js',
  'SQL',
  'DBMS',
  'OOP',
  'DSA',
  'HR'
];

export class InterviewService {
  /**
   * Initialize a new interview practice session with AI generated or bank questions
   */
  static async createSession(userId, payload = {}) {
    const {
      category = 'JavaScript',
      roleOrSkill = '',
      count = 5,
      difficulty = 'Intermediate',
      mode = 'practice'
    } = payload;

    if (!category || typeof category !== 'string') {
      throw new ApiError(400, 'Interview category is required');
    }

    const questionCount = Math.min(Math.max(parseInt(count, 10) || 5, 1), 10);

    const generated = await GeminiService.generateInterviewQuestions(
      category,
      roleOrSkill,
      questionCount,
      difficulty
    );

    if (!generated.questions || generated.questions.length === 0) {
      throw new ApiError(500, 'Could not generate questions for this category');
    }

    const interview = await Interview.create({
      user: userId,
      category,
      roleOrSkill,
      mode,
      questions: generated.questions.map((q) => ({
        questionText: q.questionText,
        expectedAnswerGuidelines: q.expectedAnswerGuidelines,
        userAnswer: '',
        aiFeedback: '',
        score: 0
      }))
    });

    return {
      interview,
      generatedDetails: generated.questions,
      isAiPowered: generated.isAiPowered,
      modelUsed: generated.modelUsed
    };
  }

  /**
   * Submit and evaluate a candidate's answer to an interview question
   */
  static async evaluateAnswer(userId, payload = {}) {
    const { interviewId, questionId, userAnswer } = payload;

    if (!interviewId || !questionId) {
      throw new ApiError(400, 'Interview session ID and Question ID are required');
    }

    if (!userAnswer || typeof userAnswer !== 'string' || userAnswer.trim().length < 10) {
      throw new ApiError(400, 'Please provide an answer with at least 10 characters');
    }

    const interview = await Interview.findById(interviewId);
    if (!interview) {
      throw new ApiError(404, 'Interview session not found');
    }

    // Verify ownership to prevent resource enumeration
    if (interview.user.toString() !== userId.toString()) {
      throw new ApiError(404, 'Interview session not found');
    }

    const question = interview.questions.id(questionId);
    if (!question) {
      throw new ApiError(404, 'Question not found in this interview session');
    }

    const evaluation = await GeminiService.evaluateInterviewAnswer(
      question.questionText,
      question.expectedAnswerGuidelines,
      userAnswer.trim(),
      userId,
      interviewId
    );

    // Update question record
    question.userAnswer = userAnswer.trim();
    question.aiFeedback = evaluation.feedback;
    question.score = evaluation.score;

    // Recompute session overallScore
    const answeredQuestions = interview.questions.filter(
      (q) => q.userAnswer && q.score > 0
    );
    if (answeredQuestions.length > 0) {
      const totalScore = answeredQuestions.reduce((acc, q) => acc + q.score, 0);
      interview.overallScore = Math.round(
        (totalScore / (answeredQuestions.length * 10)) * 100
      );
    }

    await interview.save();

    return {
      questionId,
      score: evaluation.score,
      feedback: evaluation.feedback,
      strengths: evaluation.strengths,
      areasToImprove: evaluation.areasToImprove,
      sampleModelAnswerExcerpt: evaluation.sampleModelAnswerExcerpt,
      overallSessionScore: interview.overallScore,
      answeredCount: answeredQuestions.length,
      totalQuestions: interview.questions.length,
      isAiPowered: evaluation.isAiPowered,
      modelUsed: evaluation.modelUsed
    };
  }

  /**
   * Get past interview history for authenticated student
   */
  static async getHistory(userId, options = {}) {
    const limit = Math.min(parseInt(options.limit, 10) || 20, 50);

    const history = await Interview.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(limit);

    return history;
  }

  /**
   * Get single interview session by ID (with ownership check)
   */
  static async getSessionById(userId, interviewId) {
    const interview = await Interview.findById(interviewId);
    if (!interview) {
      throw new ApiError(404, 'Interview session not found');
    }

    if (interview.user.toString() !== userId.toString()) {
      throw new ApiError(404, 'Interview session not found');
    }

    return interview;
  }
}
