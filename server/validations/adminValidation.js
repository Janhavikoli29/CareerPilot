import { z } from 'zod';

export const createCompanySchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Company name must be at least 2 characters').max(100),
    industry: z.string().min(2, 'Industry is required').max(100),
    website: z.string().url('Invalid website URL').optional().or(z.literal('')),
    logoUrl: z.string().url('Invalid logo URL').optional().or(z.literal('')),
    description: z.string().max(1000).optional(),
    headquarters: z.string().max(150).optional(),
    tier: z.enum(['Startup', 'Mid-Size', 'Enterprise', 'FAANG+']).default('Enterprise')
  })
});

export const updateCompanySchema = z.object({
  params: z.object({
    id: z.string({ required_error: 'Company ID is required' })
  }),
  body: z.object({
    name: z.string().min(2).max(100).optional(),
    industry: z.string().min(2).max(100).optional(),
    website: z.string().url('Invalid website URL').optional().or(z.literal('')),
    logoUrl: z.string().url('Invalid logo URL').optional().or(z.literal('')),
    description: z.string().max(1000).optional(),
    headquarters: z.string().max(150).optional(),
    tier: z.enum(['Startup', 'Mid-Size', 'Enterprise', 'FAANG+']).optional()
  })
});
