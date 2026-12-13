import crypto from 'crypto';
import { Resume } from '../models/Resume.js';
import { Job } from '../models/Job.js';
import { AIAnalysisHistory } from '../models/AIAnalysisHistory.js';
import { GeminiService } from '../services/geminiService.js';
import { validateMagicBytes } from '../utils/fileValidator.js';
import { extractTextFromBuffer } from '../utils/textExtractor.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const uploadAndAnalyzeResume = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please upload a resume document (PDF or DOCX)');
  }

  const { buffer, mimetype, originalname, size } = req.file;

  // Validate magic bytes to prevent file extension spoofing
  const isValidFile = validateMagicBytes(buffer, mimetype);
  if (!isValidFile) {
    throw new ApiError(
      400,
      'Corrupt or invalid document file. Header bytes do not match expected PDF/DOCX format.'
    );
  }

  // Extract raw text
  const extractedText = await extractTextFromBuffer(buffer, mimetype);
  if (!extractedText || extractedText.length < 50) {
    throw new ApiError(
      400,
      'Could not extract sufficient text from document. Please ensure your resume contains readable text.'
    );
  }

  // Generate random stored filename
  const storedFilename = `${crypto.randomUUID()}-${originalname.replace(/\s+/g, '_')}`;

  // Save Resume record
  const resume = await Resume.create({
    user: req.user._id,
    originalFilename: originalname,
    storedFilename,
    fileSize: size,
    mimeType: mimetype,
    extractedText,
    isPrimary: true
  });

  // Run ATS analysis
  const analysis = await GeminiService.analyzeResume(
    extractedText,
    req.user._id,
    resume._id
  );

  return new ApiResponse(
    201,
    { resume, analysis },
    'Resume uploaded and analyzed successfully'
  ).send(res);
});

export const analyzeResumeText = asyncHandler(async (req, res) => {
  const { resumeId, resumeText } = req.body;
  let text = resumeText;

  if (resumeId) {
    const resume = await Resume.findById(resumeId);
    if (!resume) throw new ApiError(404, 'Resume not found');
    if (resume.user.toString() !== req.user._id.toString()) {
      throw new ApiError(404, 'Resume not found');
    }
    text = resume.extractedText;
  }

  if (!text || text.length < 50) {
    throw new ApiError(400, 'Please provide resume text with at least 50 characters');
  }

  const analysis = await GeminiService.analyzeResume(
    text,
    req.user._id,
    resumeId || null
  );

  return new ApiResponse(200, analysis, 'Analysis completed').send(res);
});

export const matchResumeWithJob = asyncHandler(async (req, res) => {
  const { resumeId, resumeText, jobId, jobDescription } = req.body;

  let rText = resumeText;
  if (resumeId) {
    const resume = await Resume.findById(resumeId);
    if (!resume || resume.user.toString() !== req.user._id.toString()) {
      throw new ApiError(404, 'Resume not found');
    }
    rText = resume.extractedText;
  }

  let jdText = jobDescription;
  let requiredSkills = [];

  if (jobId) {
    const job = await Job.findById(jobId);
    if (!job) throw new ApiError(404, 'Job not found');
    jdText = job.description;
    requiredSkills = job.requiredTechnicalSkills || [];
  }

  if (!rText || !jdText) {
    throw new ApiError(400, 'Both resume content and job description are required for comparison');
  }

  const matchResult = await GeminiService.matchResumeToJob(
    rText,
    jdText,
    requiredSkills,
    req.user._id,
    jobId || null
  );

  return new ApiResponse(200, matchResult, 'Job matching completed').send(res);
});

export const getAnalysisHistory = asyncHandler(async (req, res) => {
  const history = await AIAnalysisHistory.find({ user: req.user._id })
    .populate('jobId', 'title companyName')
    .sort({ createdAt: -1 })
    .limit(20);

  return new ApiResponse(200, history, 'Analysis history retrieved').send(res);
});
