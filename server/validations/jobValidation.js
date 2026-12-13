import { z } from 'zod';

export const jobQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().min(1).default(1),
    limit: z.coerce.number().min(1).max(50).default(12),
    search: z.string().optional(),
    location: z.string().optional(),
    jobType: z.enum(['Full-time', 'Internship', 'Contract', 'Co-op']).optional(),
    skills: z.string().optional(), // comma-separated
    minSalary: z.coerce.number().optional(),
    maxSalary: z.coerce.number().optional(),
    minCgpa: z.coerce.number().optional(),
    sort: z
      .enum(['newest', 'salary_high', 'salary_low', 'deadline'])
      .default('newest'),
    bookmarkedOnly: z.enum(['true', 'false']).optional()
  })
});

export const updateJobSchema = z.object({
  params: z.object({
    id: z.string({ required_error: 'Job ID is required' })
  }),
  body: z.object({
    title: z.string().min(2).optional(),
    companyName: z.string().min(2).optional(),
    description: z.string().min(20).optional(),
    requiredTechnicalSkills: z.array(z.string()).min(1).optional(),
    requiredSoftSkills: z.array(z.string()).optional(),
    location: z.string().min(2).optional(),
    salaryMin: z.coerce.number().min(0).optional(),
    salaryMax: z.coerce.number().min(0).optional(),
    jobType: z.enum(['Full-time', 'Internship', 'Contract', 'Co-op']).optional(),
    experienceLevel: z.enum(['Fresher', '0-1 Years', '1-3 Years', 'Entry-Level']).optional(),
    deadline: z
      .string()
      .refine((val) => !isNaN(Date.parse(val)), { message: 'Valid deadline date is required' })
      .optional(),
    isActive: z.boolean().optional(),
    eligibility: z
      .object({
        minCgpa: z.coerce.number().min(0).max(10).optional(),
        branches: z.array(z.string()).optional(),
        graduationYears: z.array(z.number()).optional()
      })
      .optional()
  })
});

export const createJobSchema = z.object({
  body: z.object({
    title: z.string().min(2, 'Job title must be at least 2 characters'),
    companyId: z.string().optional(),
    companyName: z.string().min(2, 'Company name is required'),
    description: z.string().min(20, 'Job description must be at least 20 characters'),
    requiredTechnicalSkills: z
      .array(z.string())
      .min(1, 'At least one technical skill is required'),
    requiredSoftSkills: z.array(z.string()).optional(),
    location: z.string().min(2, 'Location is required'),
    salaryMin: z.coerce.number().min(0).default(0),
    salaryMax: z.coerce.number().min(0).default(0),
    jobType: z.enum(['Full-time', 'Internship', 'Contract', 'Co-op']),
    experienceLevel: z.enum(['Fresher', '0-1 Years', '1-3 Years', 'Entry-Level']).default('Fresher'),
    deadline: z.string().refine((val) => !isNaN(Date.parse(val)), {
      message: 'Valid deadline date is required'
    }),
    eligibility: z
      .object({
        minCgpa: z.coerce.number().min(0).max(10).default(0),
        branches: z.array(z.string()).default([]),
        graduationYears: z.array(z.number()).default([])
      })
      .optional()
  })
});
