import React, { useState, useEffect, useCallback } from 'react';
import { aiService } from '../services/aiService';
import { useToast } from '../context/ToastContext';
import {
  Sparkles,
  Code2,
  Database,
  Layers,
  Terminal,
  HelpCircle,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ChevronRight,
  ChevronDown,
  RotateCcw,
  Award,
  History,
  Send,
  Eye,
  Info,
  X
} from 'lucide-react';

const CATEGORIES = [
  { id: 'JavaScript', label: 'JavaScript', icon: Code2, desc: 'Event Loop, Closures, Prototypes, ES6+' },
  { id: 'React', label: 'React.js', icon: Layers, desc: 'Virtual DOM, Hooks, Reconciliation, State' },
  { id: 'Node.js', label: 'Node.js', icon: Terminal, desc: 'libuv, Streams, Event Loop, Express Architecture' },
  { id: 'Java', label: 'Java', icon: Code2, desc: 'JVM, Generational GC, HashMap, Multithreading' },
  { id: 'Python', label: 'Python', icon: Code2, desc: 'GIL, Generators, Decorators, Memory Model' },
  { id: 'SQL', label: 'SQL', icon: Database, desc: 'Indexes, Window Functions, Optimization, Joins' },
  { id: 'DBMS', label: 'DBMS', icon: Database, desc: 'ACID Properties, Normalization, CAP Theorem' },
  { id: 'OOP', label: 'OOP Concepts', icon: Layers, desc: 'SOLID Principles, Polymorphism, Composition' },
  { id: 'DSA', label: 'Data Structures & Algo', icon: Terminal, desc: 'Two Pointers, Sliding Window, DP, Trees/Graphs' },
  { id: 'HR', label: 'Behavioral & HR', icon: HelpCircle, desc: 'STAR Method, Teamwork, Conflict Resolution, Goals' }
];

export const InterviewPrepPage = () => {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('practice'); // 'practice' | 'history'

  // Setup state
  const [selectedCategory, setSelectedCategory] = useState('React');
  const [roleOrSkill, setRoleOrSkill] = useState('');
  const [difficulty, setDifficulty] = useState('Intermediate');
  const [questionCount, setQuestionCount] = useState(3);
  const [startingSession, setStartingSession] = useState(false);
  const [error, setError] = useState('');

  // Active Session state
  const [session, setSession] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [evalError, setEvalError] = useState('');
  const [currentEvaluation, setCurrentEvaluation] = useState(null);
  const [showGuidelines, setShowGuidelines] = useState(false);
  const [showModelAnswer, setShowModelAnswer] = useState(false);
  const [isSessionCompleted, setIsSessionCompleted] = useState(false);

  // History state
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [reviewModalSession, setReviewModalSession] = useState(null);

  const handleStartSession = async () => {
    if (startingSession) return;
    setError('');
    setStartingSession(true);
    try {
      const res = await aiService.generateInterviewQuestions({
        category: selectedCategory,
        roleOrSkill: roleOrSkill.trim(),
        difficulty,
        count: questionCount
      });
      if (res.success) {
        setSession(res.data.interview);
        setCurrentIndex(0);
        setUserAnswer('');
        setEvalError('');
        setCurrentEvaluation(null);
        setIsSessionCompleted(false);
        setShowGuidelines(false);
        setShowModelAnswer(false);
      }
    } catch (err) {
      const msg = err.message || 'Failed to initialize interview practice session';
      setError(msg);
      toast.error(msg);
    } finally {
      setStartingSession(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (evaluating) return;
    setEvalError('');
    if (!userAnswer || userAnswer.trim().length < 10) {
      setEvalError('Please enter a response with at least 10 characters.');
      return;
    }

    const currentQ = session.questions[currentIndex];
    setEvaluating(true);
    try {
      const res = await aiService.evaluateInterviewAnswer({
        interviewId: session._id,
        questionId: currentQ._id,
        userAnswer: userAnswer.trim()
      });

      if (res.success) {
        setCurrentEvaluation(res.data);
        const updatedQuestions = [...session.questions];
        updatedQuestions[currentIndex] = {
          ...currentQ,
          userAnswer: userAnswer.trim(),
          aiFeedback: res.data.feedback,
          score: res.data.score
        };
        setSession({
          ...session,
          overallScore: res.data.overallSessionScore,
          questions: updatedQuestions
        });
      }
    } catch (err) {
      const msg = err.message || 'Failed to evaluate answer';
      setEvalError(msg);
      toast.error(msg);
    } finally {
      setEvaluating(false);
    }
  };

  const handleNextQuestion = () => {
    setEvalError('');
    if (currentIndex < session.questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setUserAnswer('');
      setCurrentEvaluation(null);
      setShowGuidelines(false);
      setShowModelAnswer(false);
    } else {
      setIsSessionCompleted(true);
    }
  };

  const handleResetSession = () => {
    setSession(null);
    setCurrentIndex(0);
    setUserAnswer('');
    setEvalError('');
    setCurrentEvaluation(null);
    setIsSessionCompleted(false);
  };

  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true);
    setHistoryError('');
    try {
      const res = await aiService.getInterviewHistory({ limit: 20 });
      if (res.success) {
        setHistory(res.data || []);
      }
    } catch (err) {
      setHistoryError(err.message || 'Failed to load interview history');
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'history') {
      fetchHistory();
    }
  }, [activeTab, fetchHistory]);

  useEffect(() => {
    if (!reviewModalSession) return;
    const onEsc = (e) => {
      if (e.key === 'Escape') setReviewModalSession(null);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [reviewModalSession]);

  const getScoreBadgeColor = (score) => {
    if (score >= 8) return 'text-emerald-700 bg-emerald-50 border-emerald-200';
    if (score >= 6) return 'text-amber-700 bg-amber-50 border-amber-200';
    return 'text-red-700 bg-red-50 border-red-200';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Mock Interview Terminal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-textPrimary tracking-tight">
            Technical & Behavioral Interview Prep
          </h1>
          <p className="text-sm text-textSecondary mt-1">
            Simulate realistic technical screens with instant AI scoring, conceptual rubrics, and model answer breakdowns
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl self-start sm:self-auto border border-slate-200">
          <button
            onClick={() => setActiveTab('practice')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
              activeTab === 'practice'
                ? 'bg-white text-textPrimary shadow-xs'
                : 'text-textSecondary hover:text-textPrimary'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Interactive Terminal</span>
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
              activeTab === 'history'
                ? 'bg-white text-textPrimary shadow-xs'
                : 'text-textSecondary hover:text-textPrimary'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Practice History</span>
          </button>
        </div>
      </div>

      {activeTab === 'practice' ? (
        !session ? (
          /* ==================== 1. SETUP STAGE ==================== */
          <div className="space-y-6">
            {error && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Category Grid */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-textPrimary">Select Subject Category</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const isSelected = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`p-4 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 ${
                        isSelected
                          ? 'border-primary bg-primary-light/40 shadow-xs ring-1 ring-primary'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                          isSelected ? 'bg-primary text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-textPrimary">{cat.label}</h4>
                        <p className="text-[11px] text-textSecondary line-clamp-2 mt-0.5">{cat.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Session Parameters Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
              <h3 className="text-sm font-bold text-textPrimary">Session Customization</h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* Target Role or Skill */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Role or Specific Topic (Optional)
                  </label>
                  <input
                    type="text"
                    value={roleOrSkill}
                    onChange={(e) => setRoleOrSkill(e.target.value)}
                    placeholder="e.g. Associate Backend Engineer, High-Throughput APIs..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary"
                  />
                </div>

                {/* Difficulty */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Difficulty Level
                  </label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary"
                  >
                    <option value="Beginner">Beginner (Foundational Concepts)</option>
                    <option value="Intermediate">Intermediate (Core Engineering)</option>
                    <option value="Advanced">Advanced (System Scale & Edge Cases)</option>
                  </select>
                </div>

                {/* Question Count */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Number of Questions
                  </label>
                  <select
                    value={questionCount}
                    onChange={(e) => setQuestionCount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary"
                  >
                    <option value={3}>3 Questions (Quick Sprint)</option>
                    <option value={5}>5 Questions (Standard Technical Screen)</option>
                    <option value={8}>8 Questions (In-Depth Assessment)</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={handleStartSession}
                  disabled={startingSession}
                  className="px-6 py-2.5 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary-hover shadow-xs transition flex items-center gap-2 disabled:opacity-60"
                >
                  {startingSession ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Generating Custom Questions...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Start Mock Practice Session</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        ) : isSessionCompleted ? (
          /* ==================== 3. SESSION SUMMARY STAGE ==================== */
          <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm space-y-6 animate-scale-up">
            <div className="text-center space-y-2">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                <Award className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-black text-textPrimary">Mock Interview Completed!</h2>
              <p className="text-xs text-textSecondary max-w-md mx-auto">
                You completed all {session.questions.length} questions in the {session.category} category.
              </p>
            </div>

            {/* Overall Score Badge */}
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Overall Practice Performance
                </span>
                <h3 className="text-lg font-bold text-textPrimary mt-0.5">
                  {session.category} Assessment
                </h3>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-2xl font-black text-primary">{session.overallScore} / 100</div>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {session.overallScore >= 80
                      ? 'Interview Ready 🚀'
                      : session.overallScore >= 60
                      ? 'Solid Foundation 👍'
                      : 'Needs Reinforcement 📚'}
                  </span>
                </div>
              </div>
            </div>

            {/* Questions Breakdown */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-textPrimary uppercase tracking-wider">
                Question Review & Scores
              </h3>
              <div className="space-y-3">
                {session.questions.map((q, idx) => (
                  <div
                    key={q._id || idx}
                    className="p-4 rounded-xl border border-slate-200 bg-white space-y-2 text-xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="font-bold text-textPrimary">
                        Q{idx + 1}: {q.questionText}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md font-bold text-[11px] border shrink-0 ${getScoreBadgeColor(
                          q.score
                        )}`}
                      >
                        {q.score} / 10
                      </span>
                    </div>
                    {q.aiFeedback && (
                      <p className="text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                        <strong>AI Evaluator:</strong> {q.aiFeedback}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                onClick={handleResetSession}
                className="px-5 py-2.5 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary-hover shadow-xs transition flex items-center gap-2"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Practice Another Subject</span>
              </button>
            </div>
          </div>
        ) : (
          /* ==================== 2. ACTIVE PRACTICE TERMINAL ==================== */
          <div className="space-y-6">
            {/* Session Top Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 rounded-xl bg-primary text-white text-xs font-bold">
                  Question {currentIndex + 1} of {session.questions.length}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">
                  {session.category}
                </span>
                {session.roleOrSkill && (
                  <span className="px-2.5 py-1 rounded-lg bg-slate-50 text-slate-600 text-xs font-medium border border-slate-200">
                    {session.roleOrSkill}
                  </span>
                )}
              </div>

              <button
                onClick={handleResetSession}
                className="text-xs font-semibold text-slate-500 hover:text-danger transition self-start sm:self-auto"
              >
                Exit Session
              </button>
            </div>

            {/* Question Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Technical Prompt
                </span>
                <h2 className="text-lg font-bold text-textPrimary mt-1 leading-snug">
                  {session.questions[currentIndex]?.questionText}
                </h2>
              </div>

              {/* Guidelines / Key Concepts Accordion */}
              {session.questions[currentIndex]?.expectedAnswerGuidelines && (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <button
                    onClick={() => setShowGuidelines(!showGuidelines)}
                    className="w-full px-4 py-2.5 bg-slate-50 text-left text-xs font-semibold text-slate-700 flex items-center justify-between hover:bg-slate-100 transition"
                  >
                    <span className="flex items-center gap-2">
                      <HelpCircle className="w-3.5 h-3.5 text-primary" />
                      <span>Evaluation Hints & Key Concepts to Mention</span>
                    </span>
                    {showGuidelines ? (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    )}
                  </button>

                  {showGuidelines && (
                    <div className="p-4 bg-white text-xs text-slate-600 leading-relaxed border-t border-slate-200">
                      {session.questions[currentIndex].expectedAnswerGuidelines}
                    </div>
                  )}
                </div>
              )}

              {/* Answer Input Area */}
              <div className="space-y-2 pt-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Your Answer (Type out your technical explanation or STAR method response):
                </label>
                <textarea
                  rows={6}
                  value={userAnswer}
                  onChange={(e) => setUserAnswer(e.target.value)}
                  disabled={currentEvaluation !== null}
                  placeholder="Explain the technical concepts, underlying mechanics, time/space complexity, or architectural trade-offs..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary focus:bg-white resize-none disabled:bg-slate-100 disabled:text-slate-600"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Aim for depth: explain why and how, not just what.</span>
                  <span>{userAnswer.length} characters</span>
                </div>
              </div>

              {evalError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-danger text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{evalError}</span>
                </div>
              )}

              {/* Action Button */}
              {!currentEvaluation ? (
                <div className="flex justify-end pt-2">
                  <button
                    onClick={handleSubmitAnswer}
                    disabled={evaluating || userAnswer.trim().length < 10}
                    className="px-5 py-2.5 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary-hover shadow-xs transition flex items-center gap-2 disabled:opacity-50"
                  >
                    {evaluating ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Evaluating Response with AI...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>Submit Answer for Evaluation</span>
                      </>
                    )}
                  </button>
                </div>
              ) : null}
            </div>

            {/* Evaluation Results Card */}
            {currentEvaluation && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5 animate-scale-up">
                {/* Score Header */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div>
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Evaluator Assessment
                    </span>
                    <h3 className="text-base font-bold text-textPrimary mt-0.5">
                      Answer Quality Breakdown
                    </h3>
                  </div>

                  <div
                    className={`px-4 py-1.5 rounded-xl border text-sm font-black flex items-center gap-1.5 ${getScoreBadgeColor(
                      currentEvaluation.score
                    )}`}
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{currentEvaluation.score} / 10 Points</span>
                  </div>
                </div>

                {/* Feedback Paragraph */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                  <strong className="text-textPrimary block mb-1">Evaluator Notes:</strong>
                  {currentEvaluation.feedback}
                </div>

                {/* Strengths & Areas to Improve */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Strengths */}
                  <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-100 space-y-1.5">
                    <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Key Strengths
                    </span>
                    <ul className="text-xs text-emerald-800 space-y-1 list-disc list-inside">
                      {currentEvaluation.strengths?.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Areas to Improve */}
                  <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-100 space-y-1.5">
                    <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-600" /> Areas to Refine
                    </span>
                    <ul className="text-xs text-amber-800 space-y-1 list-disc list-inside">
                      {currentEvaluation.areasToImprove?.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Model Answer Reveal */}
                {currentEvaluation.sampleModelAnswerExcerpt && (
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <button
                      onClick={() => setShowModelAnswer(!showModelAnswer)}
                      className="w-full px-4 py-2.5 bg-slate-50 text-left text-xs font-semibold text-slate-700 flex items-center justify-between hover:bg-slate-100 transition"
                    >
                      <span className="flex items-center gap-2">
                        <Eye className="w-3.5 h-3.5 text-primary" />
                        <span>Suggested Model Answer Excerpt</span>
                      </span>
                      {showModelAnswer ? (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      )}
                    </button>

                    {showModelAnswer && (
                      <div className="p-4 bg-white text-xs text-slate-700 leading-relaxed italic border-t border-slate-200">
                        "{currentEvaluation.sampleModelAnswerExcerpt}"
                      </div>
                    )}
                  </div>
                )}

                {/* Next Question Navigation */}
                <div className="flex justify-end pt-2">
                  <button
                    onClick={handleNextQuestion}
                    className="px-5 py-2.5 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary-hover shadow-xs transition flex items-center gap-2"
                  >
                    <span>
                      {currentIndex < session.questions.length - 1
                        ? 'Next Question'
                        : 'Finish & View Summary'}
                    </span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )
      ) : (
        /* ==================== 4. PRACTICE HISTORY TAB ==================== */
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-textPrimary">Your Mock Interview History</h3>
            <button
              onClick={fetchHistory}
              disabled={loadingHistory}
              className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${loadingHistory ? 'animate-spin' : ''}`} />
              <span>Refresh History</span>
            </button>
          </div>

          {loadingHistory ? (
            <div className="py-12 text-center">
              <Loader2 className="w-6 h-6 text-primary animate-spin mx-auto mb-2" />
              <span className="text-xs text-slate-500">Loading your past practice sessions...</span>
            </div>
          ) : historyError ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-xs text-danger font-semibold">{historyError}</p>
              <button
                type="button"
                onClick={fetchHistory}
                className="px-4 py-1.5 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary-hover transition"
              >
                Retry
              </button>
            </div>
          ) : history.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              No interview sessions completed yet. Switch to the Interactive Terminal to run your first session!
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {history.map((sess) => (
                <div
                  key={sess._id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-textPrimary text-sm">{sess.category}</span>
                      {sess.roleOrSkill && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px]">
                          {sess.roleOrSkill}
                        </span>
                      )}
                    </div>
                    <p className="text-slate-400">
                      {new Date(sess.createdAt).toLocaleDateString()} at{' '}
                      {new Date(sess.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}{' '}
                      • {sess.questions?.length || 0} questions
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`px-3 py-1 rounded-lg font-bold border ${getScoreBadgeColor(
                        Math.round((sess.overallScore || 0) / 10)
                      )}`}
                    >
                      {sess.overallScore} / 100
                    </span>

                    <button
                      onClick={() => setReviewModalSession(sess)}
                      className="px-3 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
                    >
                      Review
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Review Modal */}
      {reviewModalSession && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setReviewModalSession(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-xl border border-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-slate-100 flex items-start justify-between">
              <div>
                <span className="text-[11px] font-bold text-primary uppercase tracking-wider">
                  Session Review
                </span>
                <h3 className="text-lg font-bold text-textPrimary mt-0.5">
                  {reviewModalSession.category} Mock Screen
                </h3>
                <p className="text-xs text-textSecondary">
                  Score: {reviewModalSession.overallScore} / 100 • Completed on{' '}
                  {new Date(reviewModalSession.createdAt).toLocaleDateString()}
                </p>
              </div>

              <button
                type="button"
                aria-label="Close session review"
                onClick={() => setReviewModalSession(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              {reviewModalSession.questions.map((q, idx) => (
                <div
                  key={q._id || idx}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2 text-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-bold text-textPrimary">
                      Q{idx + 1}: {q.questionText}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md font-bold text-[10px] border shrink-0 ${getScoreBadgeColor(
                        q.score
                      )}`}
                    >
                      {q.score} / 10
                    </span>
                  </div>

                  {q.userAnswer && (
                    <div className="pt-1">
                      <strong className="text-slate-600 block">Your Answer:</strong>
                      <p className="text-slate-700 italic mt-0.5 bg-white p-2 rounded border border-slate-200">
                        "{q.userAnswer}"
                      </p>
                    </div>
                  )}

                  {q.aiFeedback && (
                    <div className="pt-1">
                      <strong className="text-primary block">Evaluator Feedback:</strong>
                      <p className="text-slate-700 mt-0.5">{q.aiFeedback}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="p-4 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setReviewModalSession(null)}
                className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-200 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Compliance Notice Footer */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-textSecondary flex items-start gap-2.5">
        <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Notice:</strong> AI mock interview evaluations and scoring rubrics are practice guidance intended to sharpen your communication, technical breadth, and terminology. Actual company interview questions and hiring decisions depend on live recruiter and interviewer assessments.
        </p>
      </div>
    </div>
  );
};
