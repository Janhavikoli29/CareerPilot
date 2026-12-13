import { User } from '../models/User.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { Company } from '../models/Company.js';
import { Job } from '../models/Job.js';
import { Application } from '../models/Application.js';
import { PlacementDrive } from '../models/PlacementDrive.js';
import { Bookmark } from '../models/Bookmark.js';

export class SeedService {
  static async seedAll() {
    console.log('🌱 Starting database seeding process...');

    // Clean existing seed collections
    await User.deleteMany({});
    await StudentProfile.deleteMany({});
    await Company.deleteMany({});
    await Job.deleteMany({});
    await Application.deleteMany({});
    await PlacementDrive.deleteMany({});
    await Bookmark.deleteMany({});

    console.log('✓ Cleared existing records');

    // 1. Create Admin
    const admin = await User.create({
      fullName: 'System Administrator',
      email: 'admin@careerpilot.com',
      password: 'AdminSecure123!',
      role: 'admin',
      college: 'CareerPilot HQ',
      isActive: true,
      isApproved: true
    });

    // 2. Create 2 Placement Officers (Approved)
    const officer1 = await User.create({
      fullName: 'Dr. Sarah Jenkins',
      email: 'officer@apex.edu',
      password: 'Officer123!',
      role: 'placement_officer',
      college: 'Apex Institute of Technology',
      isActive: true,
      isApproved: true
    });

    const officer2 = await User.create({
      fullName: 'Prof. Ramesh Rao',
      email: 'officer2@apex.edu',
      password: 'Officer123!',
      role: 'placement_officer',
      college: 'Apex Institute of Technology',
      isActive: true,
      isApproved: true
    });

    // 3. Create 20 Diverse Students
    const studentDataList = [
      { name: 'Alex Rivera', email: 'student@apex.edu', cgpa: 8.8, branch: 'Computer Science', grad: 2026, skills: ['JavaScript', 'React', 'Node.js', 'MongoDB', 'Tailwind CSS', 'Git'] },
      { name: 'Priya Sharma', email: 'priya.s@apex.edu', cgpa: 9.4, branch: 'Computer Science', grad: 2026, skills: ['Java', 'Spring Boot', 'SQL', 'Microservices', 'Docker', 'AWS'] },
      { name: 'Liam Chen', email: 'liam.c@apex.edu', cgpa: 8.2, branch: 'Information Technology', grad: 2026, skills: ['Python', 'Django', 'PostgreSQL', 'Redis', 'React', 'TypeScript'] },
      { name: 'Aisha Patel', email: 'aisha.p@apex.edu', cgpa: 7.9, branch: 'Data Science & AI', grad: 2026, skills: ['Python', 'TensorFlow', 'PyTorch', 'Pandas', 'SQL', 'Scikit-Learn'] },
      { name: 'David Kim', email: 'david.k@apex.edu', cgpa: 8.5, branch: 'Computer Science', grad: 2025, skills: ['Go', 'Kubernetes', 'Docker', 'Linux', 'AWS', 'gRPC'] },
      { name: 'Sneha Verma', email: 'sneha.v@apex.edu', cgpa: 9.1, branch: 'Information Technology', grad: 2026, skills: ['React', 'Next.js', 'TypeScript', 'Tailwind CSS', 'GraphQL', 'Jest'] },
      { name: 'Marcus Johnson', email: 'marcus.j@apex.edu', cgpa: 7.4, branch: 'Electronics & Communication', grad: 2026, skills: ['C++', 'Embedded Systems', 'RTOS', 'Python', 'Linux', 'Git'] },
      { name: 'Ananya Roy', email: 'ananya.r@apex.edu', cgpa: 8.9, branch: 'Computer Science', grad: 2026, skills: ['Java', 'DSA', 'System Design', 'Kafka', 'Spring Boot', 'MySQL'] },
      { name: 'Rohan Gupta', email: 'rohan.g@apex.edu', cgpa: 8.1, branch: 'Computer Science', grad: 2025, skills: ['JavaScript', 'Vue.js', 'Node.js', 'Express', 'PostgreSQL', 'Docker'] },
      { name: 'Fatima Al-Mansoor', email: 'fatima.m@apex.edu', cgpa: 9.2, branch: 'Data Science & AI', grad: 2026, skills: ['Python', 'NLP', 'LLMs', 'Hugging Face', 'FastAPI', 'Docker'] },
      { name: 'Ethan Wright', email: 'ethan.w@apex.edu', cgpa: 7.6, branch: 'Information Technology', grad: 2026, skills: ['HTML', 'CSS', 'JavaScript', 'React', 'Firebase', 'REST APIs'] },
      { name: 'Kavita Nair', email: 'kavita.n@apex.edu', cgpa: 8.7, branch: 'Computer Science', grad: 2026, skills: ['C#', '.NET Core', 'Azure', 'SQL Server', 'Angular', 'Docker'] },
      { name: 'Carlos Mendez', email: 'carlos.m@apex.edu', cgpa: 8.3, branch: 'Computer Science', grad: 2025, skills: ['Swift', 'iOS Development', 'SwiftUI', 'Objective-C', 'Git', 'REST APIs'] },
      { name: 'Divya Iyer', email: 'divya.i@apex.edu', cgpa: 9.5, branch: 'Computer Science', grad: 2026, skills: ['Python', 'Java', 'Distributed Systems', 'Kubernetes', 'GCP', 'PostgreSQL'] },
      { name: 'Jordan Bell', email: 'jordan.b@apex.edu', cgpa: 7.8, branch: 'Electrical Engineering', grad: 2026, skills: ['Python', 'MATLAB', 'C', 'Automation', 'SQL', 'Data Analysis'] },
      { name: 'Meera Deshmukh', email: 'meera.d@apex.edu', cgpa: 8.6, branch: 'Information Technology', grad: 2026, skills: ['Ruby on Rails', 'PostgreSQL', 'React', 'Docker', 'AWS', 'Redis'] },
      { name: 'Lucas Silva', email: 'lucas.s@apex.edu', cgpa: 8.0, branch: 'Computer Science', grad: 2026, skills: ['Kotlin', 'Android SDK', 'Jetpack Compose', 'Coroutines', 'Firebase', 'Git'] },
      { name: 'Tanvi Joshi', email: 'tanvi.j@apex.edu', cgpa: 9.0, branch: 'Data Science & AI', grad: 2026, skills: ['R', 'Python', 'Tableau', 'BigQuery', 'Statistics', 'Machine Learning'] },
      { name: 'Noah Adams', email: 'noah.a@apex.edu', cgpa: 7.5, branch: 'Mechanical Engineering', grad: 2026, skills: ['Python', 'AutoCAD', 'SolidWorks', 'MATLAB', 'SQL', 'Git'] },
      { name: 'Zoya Khan', email: 'zoya.k@apex.edu', cgpa: 8.4, branch: 'Computer Science', grad: 2026, skills: ['TypeScript', 'React', 'Node.js', 'Prisma', 'PostgreSQL', 'Tailwind CSS'] }
    ];

    const createdStudents = [];
    for (const s of studentDataList) {
      const u = await User.create({
        fullName: s.name,
        email: s.email,
        password: 'Student123!',
        role: 'student',
        college: 'Apex Institute of Technology',
        isActive: true,
        isApproved: true
      });

      const prof = await StudentProfile.create({
        user: u._id,
        collegeName: 'Apex Institute of Technology',
        branch: s.branch,
        graduationYear: s.grad,
        cgpa: s.cgpa,
        skills: s.skills,
        preferredRoles: ['Software Engineer', 'Full Stack Developer', 'Cloud Engineer'],
        preferredLocations: ['Bangalore', 'Hyderabad', 'Remote'],
        linkedin: `https://linkedin.com/in/${s.email.split('@')[0]}`,
        github: `https://github.com/${s.email.split('@')[0]}`,
        bio: `Aspiring software engineer passionate about modern web technologies and scalable distributed systems.`
      });

      createdStudents.push({ user: u, profile: prof });
    }
    console.log(`✓ Seeded ${createdStudents.length} Students & Profiles`);

    // 4. Create 12 Companies
    const companyList = [
      { name: 'Google', industry: 'Cloud & Internet', tier: 'FAANG+', hq: 'Mountain View, CA / Bangalore', website: 'https://careers.google.com' },
      { name: 'Microsoft', industry: 'Software & Enterprise Cloud', tier: 'FAANG+', hq: 'Redmond, WA / Hyderabad', website: 'https://careers.microsoft.com' },
      { name: 'Amazon', industry: 'E-commerce & Cloud Services', tier: 'FAANG+', hq: 'Seattle, WA / Bangalore', website: 'https://amazon.jobs' },
      { name: 'Atlassian', industry: 'Collaboration Software', tier: 'Enterprise', hq: 'Sydney / Bangalore', website: 'https://www.atlassian.com/company/careers' },
      { name: 'Stripe', industry: 'Fintech & Payment Infrastructure', tier: 'Enterprise', hq: 'San Francisco / Remote', website: 'https://stripe.com/jobs' },
      { name: 'Uber', industry: 'Mobility & Delivery Tech', tier: 'Enterprise', hq: 'San Francisco / Hyderabad', website: 'https://www.uber.com/careers' },
      { name: 'Adobe', industry: 'Creative Software & Cloud', tier: 'Enterprise', hq: 'San Jose, CA / Noida', website: 'https://www.adobe.com/careers.html' },
      { name: 'Salesforce', industry: 'Enterprise CRM & Cloud', tier: 'Enterprise', hq: 'San Francisco / Hyderabad', website: 'https://careers.salesforce.com' },
      { name: 'Databricks', industry: 'Data & AI Lakehouse', tier: 'Enterprise', hq: 'San Francisco / Bangalore', website: 'https://www.databricks.com/company/careers' },
      { name: 'Cisco Systems', industry: 'Networking & Cybersecurity', tier: 'Enterprise', hq: 'San Jose, CA / Bangalore', website: 'https://jobs.cisco.com' },
      { name: 'Oracle', industry: 'Cloud Infrastructure & Database', tier: 'Enterprise', hq: 'Austin, TX / Bangalore', website: 'https://www.oracle.com/corporate/careers' },
      { name: 'Razorpay', industry: 'Payment Gateway & Banking Tech', tier: 'Startup', hq: 'Bangalore, India', website: 'https://razorpay.com/jobs' }
    ];

    const createdCompanies = [];
    for (const c of companyList) {
      const comp = await Company.create({
        ...c,
        description: `${c.name} is a global pioneer in ${c.industry}, building high-scale distributed systems and digital experiences.`,
        logoUrl: '',
        createdBy: admin._id
      });
      createdCompanies.push(comp);
    }
    console.log(`✓ Seeded ${createdCompanies.length} Verified Companies`);

    // 5. Create 40 Realistic Jobs
    const jobTemplates = [
      { title: 'Associate Software Engineer', skills: ['JavaScript', 'React', 'Node.js', 'SQL'], loc: 'Bangalore', type: 'Full-time', sMin: 900000, sMax: 1600000, cgpa: 7.5 },
      { title: 'Frontend Developer (React)', skills: ['React', 'TypeScript', 'Tailwind CSS', 'Redux', 'Jest'], loc: 'Remote', type: 'Full-time', sMin: 800000, sMax: 1500000, cgpa: 7.0 },
      { title: 'Backend Software Engineer', skills: ['Java', 'Spring Boot', 'Microservices', 'PostgreSQL', 'Docker'], loc: 'Hyderabad', type: 'Full-time', sMin: 1000000, sMax: 1800000, cgpa: 8.0 },
      { title: 'Cloud Infrastructure Engineer', skills: ['AWS', 'Docker', 'Kubernetes', 'Linux', 'Terraform'], loc: 'Pune', type: 'Full-time', sMin: 950000, sMax: 1700000, cgpa: 7.5 },
      { title: 'Full Stack Engineer (MERN)', skills: ['MongoDB', 'Express', 'React', 'Node.js', 'Git'], loc: 'Bangalore', type: 'Full-time', sMin: 850000, sMax: 1600000, cgpa: 7.0 },
      { title: 'Data Engineer Graduate', skills: ['Python', 'SQL', 'Spark', 'Kafka', 'AWS'], loc: 'Hyderabad', type: 'Full-time', sMin: 1100000, sMax: 1900000, cgpa: 8.0 },
      { title: 'Machine Learning Intern', skills: ['Python', 'TensorFlow', 'PyTorch', 'Data Analysis', 'Scikit-Learn'], loc: 'Bangalore', type: 'Internship', sMin: 400000, sMax: 600000, cgpa: 8.5 },
      { title: 'DevOps & SRE Engineer', skills: ['Go', 'Kubernetes', 'CI/CD', 'Prometheus', 'Linux'], loc: 'Remote', type: 'Full-time', sMin: 1200000, sMax: 2000000, cgpa: 7.5 },
      { title: 'Mobile Application Developer (iOS/Android)', skills: ['Kotlin', 'Swift', 'REST APIs', 'Git'], loc: 'Gurgaon', type: 'Full-time', sMin: 850000, sMax: 1550000, cgpa: 7.0 },
      { title: 'QA Automation Engineer', skills: ['Java', 'Selenium', 'TestNG', 'Cypress', 'Git'], loc: 'Noida', type: 'Full-time', sMin: 700000, sMax: 1300000, cgpa: 6.5 }
    ];

    const createdJobs = [];
    let count = 0;
    while (createdJobs.length < 40) {
      const template = jobTemplates[count % jobTemplates.length];
      const comp = createdCompanies[count % createdCompanies.length];
      const officer = count % 2 === 0 ? officer1 : officer2;

      const deadline = new Date();
      // Deadlines spread between +10 days and +60 days into future
      deadline.setDate(deadline.getDate() + 10 + (count * 2));

      const job = await Job.create({
        title: count > 9 ? `${template.title} - Tier ${Math.floor(count / 10) + 1}` : template.title,
        company: comp._id,
        companyName: comp.name,
        logo: comp.logoUrl,
        description: `Join ${comp.name} as a ${template.title}. In this role, you will collaborate with cross-functional product and engineering teams to design, architect, and ship high-throughput, low-latency applications used by millions of worldwide customers. We offer world-class mentorship, continuous learning programs, and competitive total rewards.`,
        requiredTechnicalSkills: template.skills,
        requiredSoftSkills: ['Analytical Problem Solving', 'Clear Communication', 'Team Collaboration', 'Fast Learner'],
        location: template.loc,
        salaryMin: template.sMin,
        salaryMax: template.sMax,
        jobType: template.type,
        experienceLevel: 'Fresher',
        deadline,
        eligibility: {
          minCgpa: template.cgpa,
          branches: ['Computer Science', 'Information Technology', 'Data Science & AI'],
          graduationYears: [2025, 2026]
        },
        postedBy: officer._id,
        isActive: true
      });

      createdJobs.push(job);
      count++;
    }
    console.log(`✓ Seeded ${createdJobs.length} Realistic Jobs`);

    // 6. Create Placement Drives
    const drive1 = await PlacementDrive.create({
      title: 'Google Campus Placement Drive 2026',
      company: createdCompanies[0]._id,
      academicYear: '2025-2026',
      description: 'Annual on-campus recruitment drive for Software Engineering and Cloud Solutions roles.',
      driveDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      venueOrLink: 'Campus Main Auditorium & Online Assessment Link',
      eligibilityCriteria: {
        minCgpa: 8.0,
        allowedBranches: ['Computer Science', 'Information Technology', 'Data Science & AI'],
        graduationYear: 2026
      },
      coordinators: [officer1._id],
      status: 'Upcoming'
    });

    const drive2 = await PlacementDrive.create({
      title: 'Microsoft Super-Drive 2026',
      company: createdCompanies[1]._id,
      academicYear: '2025-2026',
      description: 'Exclusive university drive for Cloud Architecture & Full-Stack engineering cohorts.',
      driveDate: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
      venueOrLink: 'Virtual Teams Link & Lab Block A',
      eligibilityCriteria: {
        minCgpa: 7.5,
        allowedBranches: ['Computer Science', 'Information Technology', 'Data Science & AI', 'Electronics & Communication'],
        graduationYear: 2026
      },
      coordinators: [officer2._id],
      status: 'Upcoming'
    });
    console.log('✓ Seeded 2 Campus Placement Drives');

    // 7. Create Sample Applications for Demo Student (Alex Rivera)
    const demoStudent = createdStudents[0].user;
    const statuses = [
      'Applied',
      'Under Review',
      'Shortlisted',
      'Interview Scheduled',
      'Selected',
      'Rejected'
    ];

    for (let i = 0; i < 6; i++) {
      const targetJob = createdJobs[i];
      const status = statuses[i];

      const interviewDate =
        status === 'Interview Scheduled'
          ? new Date(Date.now() + 5 * 24 * 60 * 60 * 1000)
          : undefined;

      await Application.create({
        student: demoStudent._id,
        job: targetJob._id,
        status,
        appliedAt: new Date(Date.now() - (10 - i) * 24 * 60 * 60 * 1000),
        interviewDate,
        recruiter: {
          name: 'Jennifer Vance',
          email: 'jennifer.v@recruiting.partner.com',
          phone: '+1 (555) 234-5678'
        },
        notes: `Application submitted via CareerPilot portal for ${targetJob.title}.`,
        statusHistory: [
          {
            status: 'Applied',
            changedAt: new Date(Date.now() - (10 - i) * 24 * 60 * 60 * 1000),
            notes: 'Application submitted successfully'
          },
          ...(status !== 'Applied'
            ? [
                {
                  status,
                  changedAt: new Date(),
                  notes: `Status advanced to ${status}`
                }
              ]
            : [])
        ]
      });

      // Also bookmark jobs 1 and 2
      if (i < 3) {
        await Bookmark.create({
          user: demoStudent._id,
          job: targetJob._id
        });
      }
    }
    console.log('✓ Seeded Sample Applications and Bookmarks for Demo Student');

    console.log('\n======================================================');
    console.log('🚀 CAREERPILOT DATABASE SEED COMPLETE');
    console.log('======================================================');
    console.log('DEMO CREDENTIALS:');
    console.log('  1. Student:           student@apex.edu       / Student123!');
    console.log('  2. Placement Officer: officer@apex.edu       / Officer123!');
    console.log('  3. Administrator:     admin@careerpilot.com  / AdminSecure123!');
    console.log('======================================================\n');

    return {
      adminCount: 1,
      officerCount: 2,
      studentCount: createdStudents.length,
      companyCount: createdCompanies.length,
      jobCount: createdJobs.length,
      driveCount: 2
    };
  }
}
