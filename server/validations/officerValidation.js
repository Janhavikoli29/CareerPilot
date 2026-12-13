import { z } from 'zod';

export const updateStageSchema = z.object({
  params: z.object({
    id: z.string({ required_error: 'Application ID is required' })
  }),
  body: z.object({
    status: z.enum([
      'Applied',
      'Under Review',
      'Shortlisted',
      'Interview Scheduled',
      'Selected',
      'Rejected'
    ]),
    note: z.string().max(1000).optional(),
    interviewDate: z
      .string()
      .optional()
      .nullable()
      .refine((val) => !val || !isNaN(Date.parse(val)), {
        message: 'Invalid interview date'
      })
  })
});

export const createDriveSchema = z.object({
  body: z.object({
    title: z.string().min(3, 'Drive title must be at least 3 characters').max(150),
    company: z.string().optional(),
    companyName: z.string().optional(),
    academicYear: z.string().optional(),
    description: z.string().max(2000).optional(),
    driveDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
      message: 'Valid drive date is required'
    }),
    venueOrLink: z.string().max(250).optional(),
    venue: z.string().max(250).optional(),
    eligibilityCriteria: z
      .union([
        z.string(),
        z.object({
          minCgpa: z.coerce.number().min(0).max(10).default(0),
          allowedBranches: z.array(z.string()).default([]),
          graduationYear: z.coerce.number().min(2020).max(2035).optional()
        })
      ])
      .optional(),
    rounds: z.any().optional(),
    status: z.enum(['Upcoming', 'Ongoing', 'Completed', 'Cancelled']).optional()
  })
});

export const updateDriveSchema = z.object({
  params: z.object({
    id: z.string({ required_error: 'Drive ID is required' })
  }),
  body: z.object({
    title: z.string().min(3).max(150).optional(),
    description: z.string().max(2000).optional(),
    driveDate: z
      .string()
      .optional()
      .refine((val) => !val || !isNaN(Date.parse(val)), {
        message: 'Invalid drive date'
      }),
    venueOrLink: z.string().max(250).optional(),
    status: z.enum(['Upcoming', 'Ongoing', 'Completed', 'Cancelled']).optional()
  })
});
