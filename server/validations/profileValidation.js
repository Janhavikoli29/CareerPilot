import { z } from 'zod';

export const updateProfileSchema = z.object({
  body: z.object({
    fullName: z.string().min(2).max(100).optional(),
    collegeName: z.string().optional(),
    branch: z.string().optional(),
    graduationYear: z.coerce.number().min(2020).max(2035).optional(),
    cgpa: z.coerce.number().min(0).max(10).optional(),
    skills: z.array(z.string()).optional(),
    preferredRoles: z.array(z.string()).optional(),
    preferredLocations: z.array(z.string()).optional(),
    interests: z.array(z.string()).optional(),
    linkedin: z.string().optional(),
    github: z.string().optional(),
    phone: z.string().optional(),
    bio: z.string().max(500).optional()
  })
});
