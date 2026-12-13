import { z } from 'zod';

export const applyJobSchema = z.object({
  body: z.object({
    jobId: z.string({ required_error: 'Job ID is required' }),
    resumeId: z.string().optional(),
    notes: z.string().max(2000).optional(),
    recruiter: z
      .object({
        name: z.string().optional(),
        email: z.string().email().optional().or(z.literal('')),
        phone: z.string().optional()
      })
      .optional()
  })
});

export const updateStatusSchema = z.object({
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
    notes: z.string().optional(),
    interviewDate: z.string().optional().nullable()
  })
});

export const updateNotesSchema = z.object({
  params: z.object({
    id: z.string({ required_error: 'Application ID is required' })
  }),
  body: z.object({
    notes: z.string().max(2000).optional(),
    interviewDate: z.string().optional().nullable(),
    recruiter: z
      .object({
        name: z.string().optional(),
        email: z.string().email().optional().or(z.literal('')),
        phone: z.string().optional()
      })
      .optional()
  })
});
