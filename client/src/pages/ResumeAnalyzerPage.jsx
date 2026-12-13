import React, { useState, useEffect, useCallback } from 'react';
import { aiService } from '../services/aiService';
import { jobService } from '../services/jobService';
import { useToast } from '../context/ToastContext';
import {
  UploadCloud,
  Sparkles,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  Copy,
  Check,
  TrendingUp,
  AlertTriangle,
  Lightbulb,
  FileCheck,
  Search,
  ChevronRight,
  History,
  RotateCcw
} from 'lucide-react';

export const ResumeAnalyzerPage = () => {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('diagnostics'); // 'diagnostics' | 'matcher' | 'history'
  const [file, setFile] = useState(null);
  const [resumeText, setResumeText] = useState('');
  const [isTextMode, setIsTextMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [analysisResult, setAnalysisResult] = useState(null);
  const [copiedSummary, setCopiedSummary] = useState(false);

  // Job Matcher State
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [customJdText, setCustomJdText] = useState('');
  const [matchingLoading, setMatchingLoading] = useState(false);
  const [matchError, setMatchError] = useState('');
  const [matchResult, setMatchResult] = useState(null);

  // History State
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  useEffect(() => {
    jobService
      .getJobs({ limit: 40 })
      .then((res) => {
        if (res.success) {
          setJobs(res.data);
        }
      })
      .catch(() => {
        // Non-blocking: user can still paste a custom JD
      });
  }, []);

  const fetchHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const res = await aiService.getAnalysisHistory();
      if (res.success) {
        setHistory(res.data || []);
      }
    } catch (err) {
      setHistoryError(err.message || 'Failed to load analysis history');
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'history') {
      fetchHistory();
    }
  }, [activeTab, fetchHistory]);

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      const ext = selected.name.split('.').pop()?.toLowerCase();
      if (!['pdf', 'docx'].includes(ext)) {
        setError('Only PDF and DOCX files are supported');
        setFile(null);
        return;
      }
      if (selected.size > 4 * 1024 * 1024) {
        setError('File exceeds maximum 4 MB limit');
        setFile(null);
        return;
      }
      setFile(selected);
      setError('');
    }
  };

  const handleRunAnalysis = async () => {
    if (loading) return;
    setError('');
    setLoading(true);

    try {
      if (isTextMode) {
        if (!resumeText || resumeText.trim().length < 50) {
          setError('Please enter at least 50 characters of resume text');
          setLoading(false);
          return;
        }
        const res = await aiService.analyzeResume(resumeText.trim());
        if (res.success) {
          setAnalysisResult(res.data);
          toast.success('ATS resume analysis complete');
        }
      } else {
        if (!file) {
          setError('Please select a PDF or DOCX resume document');
          setLoading(false);
          return;
        }
        const res = await aiService.uploadResume(file);
        if (res.success) {
          setAnalysisResult(res.data.analysis);
          setResumeText(res.data.resume.extractedText);
          toast.success('Resume uploaded and analyzed');
        }
      }
    } catch (err) {
      const msg = err.message || 'Failed to process resume analysis';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleRunMatch = async () => {
    if (matchingLoading) return;
    setMatchError('');
    if (!resumeText || resumeText.trim().length < 20) {
      toast.info('Please upload or paste your resume in the ATS Diagnostics tab first.');
      setActiveTab('diagnostics');
      return;
    }

    if (!selectedJobId && (!customJdText || customJdText.trim().length < 20)) {
      setMatchError('Please select a campus job or paste at least 20 characters of a job description.');
      return;
    }

    setMatchingLoading(true);
    try {
      const payload = {
        resumeText: resumeText.trim(),
        ...(selectedJobId ? { jobId: selectedJobId } : { jobDescription: customJdText.trim() })
      };
      const res = await aiService.matchJob(payload);
      if (res.success) {
        setMatchResult(res.data);
        toast.success('Job alignment evaluation complete');
      }
    } catch (err) {
      const msg = err.message || 'Failed to calculate job match';
      setMatchError(msg);
      toast.error(msg);
    } finally {
      setMatchingLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2500);
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-success border-emerald-500 bg-emerald-50';
    if (score >= 65) return 'text-warning border-amber-500 bg-amber-50';
    return 'text-danger border-red-500 bg-red-50';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-light text-primary text-xs font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Google Gemini Intelligence</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-textPrimary tracking-tight">
            AI Resume Analyzer & ATS Coach
          </h1>
          <p className="text-sm text-textSecondary mt-1">
            Get instant score diagnostics, ATS keyword extraction, formatting feedback, and job description tailoring
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl self-start sm:self-auto border border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab('diagnostics')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'diagnostics'
                ? 'bg-white text-textPrimary shadow-xs'
                : 'text-textSecondary hover:text-textPrimary'
            }`}
          >
            ATS Diagnostics
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('matcher')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'matcher'
                ? 'bg-white text-textPrimary shadow-xs'
                : 'text-textSecondary hover:text-textPrimary'
            }`}
          >
            Resume vs Job Matcher
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1 ${
              activeTab === 'history'
                ? 'bg-white text-textPrimary shadow-xs'
                : 'text-textSecondary hover:text-textPrimary'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Past Reports
          </button>
        </div>
      </div>

      {/* Prominent Disclaimer Banner */}
      <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 flex items-start gap-3 text-xs text-amber-900">
        <AlertTriangle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
        <div>
          <span className="font-bold block mb-0.5">Estimated Guidance Disclaimer</span>
          Scores, keyword gaps, and tailoring suggestions are AI-estimated guidance for portfolio preparation and resume optimization, not a guaranteed ATS pass score or hiring probability.
        </div>
      </div>

      {activeTab === 'diagnostics' ? (
        /* ==================== TAB 1: ATS DIAGNOSTICS ==================== */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Upload / Input Container */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-textPrimary">Upload Document</h3>
              <button
                type="button"
                data-testid="toggle-text-mode"
                onClick={() => setIsTextMode(!isTextMode)}
                className="text-xs font-medium text-primary hover:underline"
              >
                {isTextMode ? 'Switch to File Upload' : 'Paste Raw Text'}
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-danger text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {!isTextMode ? (
              <div>
                <label className="border-2 border-dashed border-slate-300 hover:border-primary rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer bg-slate-50 hover:bg-indigo-50/20 transition group">
                  <UploadCloud className="w-10 h-10 text-slate-400 group-hover:text-primary transition mb-3" />
                  <span className="text-xs font-bold text-slate-700 block">
                    {file ? file.name : 'Click or drag PDF / DOCX file here'}
                  </span>
                  <span className="text-[11px] text-textSecondary mt-1">
                    Maximum file size: 4 MB (Validates magic bytes)
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.docx"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>

                {file && (
                  <div className="mt-3 p-2.5 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 truncate">{file.name}</span>
                    <span className="text-textSecondary">
                      {(file.size / 1024).toFixed(1)} KB
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Paste Resume Content
                </label>
                <textarea
                  rows={10}
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  placeholder="Paste your education, skills, experience, and project descriptions here..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary focus:bg-white resize-none"
                />
              </div>
            )}

            <button
              onClick={handleRunAnalysis}
              disabled={loading}
              className="w-full py-3 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary-hover shadow-sm transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Analyzing Resume Structure...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Run Complete ATS Analysis</span>
                </>
              )}
            </button>
          </div>

          {/* Right Column: Analysis Results */}
          <div className="lg:col-span-7 space-y-6">
            {!analysisResult ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-sm">
                <FileCheck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-textPrimary">No Analysis Available Yet</h3>
                <p className="text-xs text-textSecondary mt-1 max-w-sm mx-auto">
                  Upload your PDF or DOCX resume on the left to view comprehensive score diagnostics, keyword gaps, and tailored recommendations.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Score & ATS Health Overview */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row items-center gap-6">
                  {/* Circular Score Badge */}
                  <div
                    className={`w-28 h-28 rounded-full border-4 flex flex-col items-center justify-center shrink-0 ${getScoreColor(
                      analysisResult.overallScore
                    )}`}
                  >
                    <span className="text-3xl font-black">{analysisResult.overallScore}</span>
                    <span className="text-[10px] font-bold uppercase tracking-wider">
                      / 100 ATS
                    </span>
                  </div>

                  {/* ATS Indicators Health Check */}
                  <div className="flex-1 space-y-2.5 w-full">
                    <h3 className="text-sm font-bold text-textPrimary">
                      ATS Readability & Formatting Checks
                    </h3>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2 rounded-lg bg-slate-50 border border-slate-100 flex items-center gap-2">
                        {analysisResult.atsIndicators?.contactInfoPresent ? (
                          <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-danger shrink-0" />
                        )}
                        <span>Contact Info</span>
                      </div>

                      <div className="p-2 rounded-lg bg-slate-50 border border-slate-100 flex items-center gap-2">
                        {analysisResult.atsIndicators?.standardHeadings ? (
                          <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-danger shrink-0" />
                        )}
                        <span>Standard Headings</span>
                      </div>

                      <div className="p-2 rounded-lg bg-slate-50 border border-slate-100 flex items-center gap-2">
                        {analysisResult.atsIndicators?.hasActionVerbs ? (
                          <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-danger shrink-0" />
                        )}
                        <span>Action Verbs</span>
                      </div>

                      <div className="p-2 rounded-lg bg-slate-50 border border-slate-100 flex items-center gap-2">
                        <span className="font-bold text-primary">
                          {analysisResult.atsIndicators?.readabilityScore || 85}%
                        </span>
                        <span>Readability</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Detected Technical & Soft Skills */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                  <div>
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                      Technical Skills Extracted ({analysisResult.technicalSkillsFound?.length || 0})
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {analysisResult.technicalSkillsFound?.map((skill, idx) => (
                        <span
                          key={idx}
                          className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-100 text-primary"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  {analysisResult.softSkillsFound?.length > 0 && (
                    <div>
                      <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                        Soft Skills & Competencies
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {analysisResult.softSkillsFound.map((skill, idx) => (
                          <span
                            key={idx}
                            className="text-xs font-medium px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Missing Keywords & Suggestions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-2">
                    <h4 className="text-xs font-bold text-danger uppercase tracking-wider flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5" />
                      Missing Keywords
                    </h4>
                    <div className="flex flex-wrap gap-1">
                      {analysisResult.missingKeywords?.map((kw, idx) => (
                        <span
                          key={idx}
                          className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-red-50 text-danger border border-red-100"
                        >
                          +{kw}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-2">
                    <h4 className="text-xs font-bold text-warning uppercase tracking-wider flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Formatting Notices
                    </h4>
                    {analysisResult.formattingIssues?.length === 0 ? (
                      <p className="text-xs text-success">✓ Clean ATS formatting detected</p>
                    ) : (
                      <ul className="text-xs text-textSecondary space-y-1 list-disc list-inside">
                        {analysisResult.formattingIssues?.map((f, idx) => (
                          <li key={idx}>{f}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {/* Actionable Improvement Suggestions */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-3">
                  <h4 className="text-xs font-bold text-textPrimary uppercase tracking-wider flex items-center gap-1.5">
                    <Lightbulb className="w-4 h-4 text-amber-500" />
                    Recommended Improvements
                  </h4>
                  <ul className="space-y-2">
                    {analysisResult.improvementSuggestions?.map((sug, idx) => (
                      <li
                        key={idx}
                        className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-100 flex items-start gap-2"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                        <span>{sug}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Optimized Executive Summary */}
                {analysisResult.summary && (
                  <div className="bg-indigo-50/60 border border-indigo-100 rounded-2xl p-6 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        ATS-Optimized Executive Summary
                      </h4>
                      <button
                        onClick={() => copyToClipboard(analysisResult.summary)}
                        className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
                      >
                        {copiedSummary ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-success" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed italic">
                      "{analysisResult.summary}"
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : activeTab === 'matcher' ? (
        /* ==================== TAB 2: RESUME VS JOB MATCHER ==================== */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Target Job Selection */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
            <div>
              <h3 className="text-sm font-bold text-textPrimary mb-1">Target Job Description</h3>
              <p className="text-xs text-textSecondary">
                Select an active campus role from the database or paste custom requirements
              </p>
            </div>

            {matchError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-danger text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{matchError}</span>
              </div>
            )}

            {/* Select from seeded jobs */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Select Seeded Campus Opportunity
              </label>
              <select
                value={selectedJobId}
                onChange={(e) => {
                  setSelectedJobId(e.target.value);
                  setCustomJdText('');
                }}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary"
              >
                <option value="">-- Choose target job ({jobs.length} available) --</option>
                {jobs.map((j) => (
                  <option key={j._id} value={j._id}>
                    {j.companyName} — {j.title} ({j.location})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 text-xs text-textSecondary">
              <span className="h-px bg-slate-200 flex-1" />
              <span>OR</span>
              <span className="h-px bg-slate-200 flex-1" />
            </div>

            {/* Custom JD Textarea */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Paste Target Job Description
              </label>
              <textarea
                rows={6}
                value={customJdText}
                onChange={(e) => {
                  setCustomJdText(e.target.value);
                  setSelectedJobId('');
                }}
                placeholder="Paste the job description and required competencies..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary resize-none"
              />
            </div>

            <button
              onClick={handleRunMatch}
              disabled={matchingLoading || (!selectedJobId && !customJdText)}
              className="w-full py-3 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary-hover shadow-sm transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {matchingLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Computing Skill Alignment...</span>
                </>
              ) : (
                <>
                  <TrendingUp className="w-4 h-4" />
                  <span>Evaluate Job Match %</span>
                </>
              )}
            </button>
          </div>

          {/* Match Results */}
          <div className="lg:col-span-7 space-y-6">
            {!matchResult ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-sm">
                <Search className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-textPrimary">No Match Result Yet</h3>
                <p className="text-xs text-textSecondary mt-1 max-w-sm mx-auto">
                  Select a target job and run comparison to see your match percentage, matching skills, and missing competencies.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Match Score Gauge */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex items-center gap-6">
                  <div
                    className={`w-24 h-24 rounded-full border-4 flex flex-col items-center justify-center shrink-0 ${getScoreColor(
                      matchResult.matchPercentage
                    )}`}
                  >
                    <span className="text-2xl font-black">{matchResult.matchPercentage}%</span>
                    <span className="text-[10px] font-bold uppercase tracking-wider">Match</span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-textPrimary mb-1">
                      {matchResult.matchPercentage >= 75
                        ? 'High Alignment Candidate'
                        : matchResult.matchPercentage >= 50
                        ? 'Moderate Alignment'
                        : 'Significant Skill Gaps'}
                    </h3>
                    <p className="text-xs text-textSecondary leading-relaxed">
                      {matchResult.recommendationSummary}
                    </p>
                  </div>
                </div>

                {/* Matching vs Missing Skills */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-2">
                    <h4 className="text-xs font-bold text-success uppercase tracking-wider flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Matching Skills ({matchResult.matchingSkills?.length || 0})
                    </h4>
                    <div className="flex flex-wrap gap-1">
                      {matchResult.matchingSkills?.map((s, idx) => (
                        <span
                          key={idx}
                          className="text-xs font-semibold px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-100"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-2">
                    <h4 className="text-xs font-bold text-danger uppercase tracking-wider flex items-center gap-1.5">
                      <XCircle className="w-3.5 h-3.5" />
                      Missing Skills ({matchResult.missingSkills?.length || 0})
                    </h4>
                    <div className="flex flex-wrap gap-1">
                      {matchResult.missingSkills?.map((s, idx) => (
                        <span
                          key={idx}
                          className="text-xs font-semibold px-2 py-0.5 rounded-lg bg-red-50 text-danger border border-red-100"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Tailoring Recommendations */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-3">
                  <h4 className="text-xs font-bold text-textPrimary uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-primary" />
                    How to Tailor Your Resume for This Role
                  </h4>
                  <ul className="space-y-2">
                    {matchResult.tailoringSuggestions?.map((sug, idx) => (
                      <li
                        key={idx}
                        className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-100 flex items-start gap-2"
                      >
                        <ChevronRight className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                        <span>{sug}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* ==================== TAB 3: PAST ANALYSIS HISTORY ==================== */
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-textPrimary">Your Past AI Diagnostics &amp; Matches</h3>
            <button
              type="button"
              onClick={fetchHistory}
              disabled={historyLoading}
              className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${historyLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {historyLoading ? (
            <div className="py-12 text-center">
              <Loader2 className="w-6 h-6 animate-spin text-primary mx-auto mb-2" />
              <span className="text-xs text-textSecondary">Loading past reports...</span>
            </div>
          ) : historyError ? (
            <div className="py-8 text-center text-xs text-danger">
              {historyError}
            </div>
          ) : history.filter((h) => h.analysisType === 'resume_analysis' || h.analysisType === 'resume_job_match').length === 0 ? (
            <div className="py-12 text-center text-xs text-textSecondary">
              No resume analyses recorded yet. Run an ATS scan to save your first report!
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {history
                .filter((h) => h.analysisType === 'resume_analysis' || h.analysisType === 'resume_job_match')
                .map((item) => (
                  <div key={item._id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-textPrimary">
                          {item.analysisType === 'resume_analysis' ? 'ATS Resume Scan' : 'Resume vs Job Match'}
                        </span>
                        {item.jobId && (
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                            {item.jobId.companyName} &mdash; {item.jobId.title}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-textSecondary">
                        {new Date(item.createdAt).toLocaleString()} • {item.modelUsed}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className={`px-2.5 py-1 rounded-lg border font-bold ${getScoreColor(item.overallScore || 0)}`}>
                        Score: {item.overallScore ?? 0}%
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (item.analysisType === 'resume_analysis') {
                            setAnalysisResult(item.results);
                            setActiveTab('diagnostics');
                          } else {
                            setMatchResult(item.results);
                            setActiveTab('matcher');
                          }
                        }}
                        className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg transition"
                      >
                        Load Report
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
