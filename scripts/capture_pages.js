import puppeteer from 'puppeteer-core';
import express from 'express';
import { spawn } from 'child_process';
import path from 'path';

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const outDir = 'C:\\Users\\janvi\\.gemini\\antigravity\\brain\\fd827696-b0e9-49f8-8054-13d6e0a6e2b0\\screenshots';
const distDir = 'D:\\CareerPilot\\client\\dist';

async function main() {
  console.log('Starting backend server and static preview on port 5173...');
  const serverProc = spawn('node', ['server.js'], {
    cwd: 'd:\\CareerPilot\\server',
    stdio: 'inherit'
  });

  const app = express();
  app.use(express.json());

  // Proxy API requests
  app.use('/api', async (req, res) => {
    try {
      const url = `http://localhost:5000/api${req.url}`;
      const options = {
        method: req.method,
        headers: {
          'Content-Type': 'application/json',
          ...(req.headers.authorization ? { Authorization: req.headers.authorization } : {})
        }
      };
      if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
        options.body = JSON.stringify(req.body);
      }
      console.log(`[PROXY SENDING] ${req.method} ${url} bodyKeys: ${Object.keys(req.body || {})}`);
      const response = await fetch(url, options);
      const data = await response.text();
      if (response.status >= 400) {
        console.log(`[PROXY ERROR] ${req.method} ${url} -> ${response.status}: ${data}`);
      } else {
        console.log(`[PROXY OK] ${req.method} ${url} -> ${response.status}`);
      }
      res.status(response.status).send(data);
    } catch (err) {
      console.log(`[PROXY FETCH FAILED] ${req.method} ${req.url}: ${err.message}`);
      res.status(502).send(err.message);
    }
  });

  app.use(express.static(distDir));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });

  const server = app.listen(5173);

  console.log('Waiting for backend health check on http://localhost:5000/api/health...');
  let backendReady = false;
  for (let i = 0; i < 30; i++) {
    try {
      const hRes = await fetch('http://localhost:5000/api/health');
      if (hRes.ok) {
        backendReady = true;
        console.log('Backend is responsive and healthy!');
        break;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  if (!backendReady) {
    throw new Error('Backend failed to respond on port 5000 within 30 seconds');
  }

  const browser = await puppeteer.launch({
    executablePath: edgePath,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });

  page.on('dialog', async (dialog) => {
    console.log(`[BROWSER DIALOG]: ${dialog.message()}`);
    await dialog.dismiss();
  });

  page.on('console', (msg) => console.log('BROWSER_LOG:', msg.text()));
  page.on('pageerror', (err) => console.error('BROWSER_ERROR:', err.message));

  // 1. Authenticate demo student via API
  console.log('Authenticating demo student via backend API...');
  const loginRes = await fetch('http://localhost:5000/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'student@apex.edu', password: 'Student123!' })
  });
  const loginJson = await loginRes.json();
  const token = loginJson.data?.token;
  const user = loginJson.data?.user;

  console.log('Injecting session into client localStorage...');
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });
  await page.evaluate(
    (t, u) => {
      localStorage.setItem('careerpilot_token', t);
      localStorage.setItem('careerpilot_user', JSON.stringify(u));
    },
    token,
    user
  );

  // 2. Navigate to Resume Analyzer Page
  console.log('Navigating to http://localhost:5173/student/resume-analyzer...');
  await page.goto('http://localhost:5173/student/resume-analyzer', { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 1500));
  console.log('LANDED AT URL:', page.url());
  const rootHtml = await page.evaluate(() => document.getElementById('root')?.innerHTML || 'EMPTY');
  console.log('ROOT_HTML_SNIPPET:', rootHtml.slice(0, 400));
  await page.screenshot({ path: path.join(outDir, 'resume_analyzer.png') });
  console.log('✓ Captured resume_analyzer.png');

  // 3. Switch to Paste Text mode, enter sample resume, and run analysis
  console.log('Running ATS analysis on sample resume...');
  await page.waitForSelector('button[data-testid="toggle-text-mode"]', { timeout: 10000 });
  await page.click('button[data-testid="toggle-text-mode"]');
  await page.waitForSelector('textarea', { timeout: 5000 });

  const sampleResume = `
Alex Rivera
alex.rivera@apex.edu | (555) 234-5678 | Apex Institute of Technology
LinkedIn: https://linkedin.com/in/alexrivera | GitHub: https://github.com/alexrivera

PROFESSIONAL SUMMARY
Senior Computer Science student with practical experience building scalable full-stack applications with React, Node.js, Express, and MongoDB. Strong background in REST APIs, Docker, and AWS cloud deployment.

EDUCATION
Bachelor of Technology in Computer Science & Engineering
Apex Institute of Technology, CGPA: 8.8 / 10.0 (Graduation: 2026)

TECHNICAL SKILLS
- Languages: JavaScript (ES6+), TypeScript, Python, Java, SQL, HTML5, CSS3
- Frameworks: React.js, Next.js, Node.js, Express.js, Tailwind CSS, Redux Toolkit
- Databases & Cloud: MongoDB, PostgreSQL, Redis, AWS (S3, EC2), Docker, Git, CI/CD

PROJECTS
CareerPilot - Placement Management System (React, Node.js, MongoDB)
- Architected role-based portals with JWT authentication, optimistic Kanban board drag-and-drop, and AI resume analysis.
- Implemented Zod schema validation and rate limiting reducing error rates by 40%.
`;

  await page.evaluate((text) => {
    const ta = document.querySelector('textarea');
    if (ta) {
      const prototype = Object.getPrototypeOf(ta);
      const nativeSetter = Object.getOwnPropertyDescriptor(prototype, 'value').set;
      nativeSetter.call(ta, text);
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      ta.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }, sampleResume);
  await new Promise((r) => setTimeout(r, 500));

  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const analyzeBtn = buttons.find((b) => b.innerText.includes('Run Complete ATS Analysis'));
    if (analyzeBtn) analyzeBtn.click();
  });

  // Wait for analysis result to appear
  await new Promise((r) => setTimeout(r, 3000));
  await page.screenshot({ path: path.join(outDir, 'resume_analysis_result.png') });
  console.log('✓ Captured resume_analysis_result.png');

  // 4. Switch to Tab 2: Resume vs Job Matcher
  console.log('Switching to Job Matcher Tab...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const tabBtn = buttons.find((b) => b.innerText.includes('Resume vs Job Matcher'));
    if (tabBtn) tabBtn.click();
  });
  await new Promise((r) => setTimeout(r, 1200));

  // Select first job in dropdown and run match
  await page.evaluate(() => {
    const select = document.querySelector('select');
    if (select && select.options.length > 1) {
      select.selectedIndex = 1;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
  await new Promise((r) => setTimeout(r, 800));

  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const matchBtn = buttons.find((b) => b.innerText.includes('Evaluate Job Match %'));
    if (matchBtn) matchBtn.click();
  });

  await new Promise((r) => setTimeout(r, 3000));
  await page.screenshot({ path: path.join(outDir, 'resume_job_matcher.png') });
  console.log('✓ Captured resume_job_matcher.png');

  // 5. Navigate to AI Job Recommendations Page
  console.log('Navigating to http://localhost:5173/student/recommendations...');
  await page.goto('http://localhost:5173/student/recommendations', { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 2000));
  console.log('LANDED AT RECOMMENDATIONS URL:', page.url());
  await page.screenshot({ path: path.join(outDir, 'job_recommendations.png') });
  console.log('✓ Captured job_recommendations.png');

  // 6. Navigate to AI Interview Prep Page
  console.log('Navigating to http://localhost:5173/student/interview-prep...');
  await page.goto('http://localhost:5173/student/interview-prep', { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 2000));
  console.log('LANDED AT INTERVIEW PREP URL:', page.url());
  await page.screenshot({ path: path.join(outDir, 'interview_prep.png') });
  console.log('✓ Captured interview_prep.png');

  // Start React Practice Session
  console.log('Starting mock interview session...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const startBtn = buttons.find((b) => b.innerText.includes('Start Mock Practice Session'));
    if (startBtn) startBtn.click();
  });

  await new Promise((r) => setTimeout(r, 2500));

  // Type answer
  console.log('Submitting practice answer...');
  const samplePracticeAnswer =
    'React maintains an in-memory Virtual DOM tree representation of UI components. When state or props update, React runs its fiber reconciliation algorithm to compute the minimal set of real DOM mutations. Stable keys ensure efficient identity tracking across list re-renders.';

  await page.evaluate((text) => {
    const ta = document.querySelector('textarea');
    if (ta) {
      const prototype = Object.getPrototypeOf(ta);
      const nativeSetter = Object.getOwnPropertyDescriptor(prototype, 'value').set;
      nativeSetter.call(ta, text);
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      ta.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }, samplePracticeAnswer);

  await new Promise((r) => setTimeout(r, 800));

  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const submitBtn = buttons.find((b) => b.innerText.includes('Submit Answer for Evaluation'));
    if (submitBtn) submitBtn.click();
  });

  await new Promise((r) => setTimeout(r, 3000));
  await page.screenshot({ path: path.join(outDir, 'interview_evaluation.png') });
  console.log('✓ Captured interview_evaluation.png');

  // 7. Authenticate Placement Officer and capture Officer Dashboard
  console.log('Authenticating placement officer via backend API...');
  const officerLoginRes = await fetch('http://localhost:5000/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'officer@apex.edu', password: 'Officer123!' })
  });
  const officerLoginJson = await officerLoginRes.json();
  const officerToken = officerLoginJson.data?.token;
  const officerUser = officerLoginJson.data?.user;

  console.log('Injecting officer session into client localStorage...');
  await page.evaluate(
    (t, u) => {
      localStorage.setItem('careerpilot_token', t);
      localStorage.setItem('careerpilot_user', JSON.stringify(u));
    },
    officerToken,
    officerUser
  );

  console.log('Navigating to http://localhost:5173/officer/dashboard...');
  await page.goto('http://localhost:5173/officer/dashboard', { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 2000));
  console.log('LANDED AT OFFICER DASHBOARD URL:', page.url());
  await page.screenshot({ path: path.join(outDir, 'officer_dashboard.png') });
  console.log('✓ Captured officer_dashboard.png');

  // 8. Authenticate Administrator and capture Admin Dashboard
  console.log('Authenticating administrator via backend API...');
  const adminLoginRes = await fetch('http://localhost:5000/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@careerpilot.com', password: 'AdminSecure123!' })
  });
  const adminLoginJson = await adminLoginRes.json();
  const adminToken = adminLoginJson.data?.token;
  const adminUser = adminLoginJson.data?.user;

  console.log('Injecting admin session into client localStorage...');
  await page.evaluate(
    (t, u) => {
      localStorage.setItem('careerpilot_token', t);
      localStorage.setItem('careerpilot_user', JSON.stringify(u));
    },
    adminToken,
    adminUser
  );

  console.log('Navigating to http://localhost:5173/admin/dashboard...');
  await page.goto('http://localhost:5173/admin/dashboard', { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 2000));
  console.log('LANDED AT ADMIN DASHBOARD URL:', page.url());
  await page.screenshot({ path: path.join(outDir, 'admin_dashboard.png') });
  console.log('✓ Captured admin_dashboard.png');

  await browser.close();
  server.close();
  try {
    serverProc.kill();
  } catch {}

  console.log('All screenshots captured cleanly!');
  process.exit(0);
}

main().catch((err) => {
  console.error('Capture error:', err);
  process.exit(1);
});
