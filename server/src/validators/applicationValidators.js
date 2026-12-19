import { z } from 'zod';
import { APPLICATION_STATUSES, JOB_TYPES, WORK_MODES } from '../models/Application.js';

const optionalHttpUrl = z
  .string()
  .trim()
  .max(500, 'Job URL must not exceed 500 characters')
  .refine(
    (value) => {
      if (!value) return true;
      try {
        const parsed = new URL(value);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Job URL must be a valid http:// or https:// URL' }
  )
  .optional()
  .default('');

const dateField = z
  .string()
  .or(z.date())
  .refine((val) => !Number.isNaN(new Date(val).getTime()), { message: 'Please provide a valid date' })
  .transform((val) => new Date(val));

export const createApplicationSchema = z.object({
  company: z
    .string({ required_error: 'Company name is required' })
    .trim()
    .min(1, 'Company name is required')
    .max(120, 'Company name must not exceed 120 characters'),
  position: z
    .string({ required_error: 'Position title is required' })
    .trim()
    .min(1, 'Position title is required')
    .max(140, 'Position title must not exceed 140 characters'),
  location: z.string().trim().max(120, 'Location must not exceed 120 characters').optional().default(''),
  jobType: z.enum(JOB_TYPES).optional().default('Full-time'),
  workMode: z.enum(WORK_MODES).optional().default('Hybrid'),
  appliedDate: dateField.optional().default(() => new Date()),
  jobUrl: optionalHttpUrl,
  salary: z.string().trim().max(80, 'Salary / package must not exceed 80 characters').optional().default(''),
  status: z.enum(APPLICATION_STATUSES).optional().default('Applied'),
  notes: z.string().trim().max(3000, 'Notes must not exceed 3000 characters').optional().default(''),
});

export const updateApplicationSchema = z
  .object({
    company: z.string().trim().min(1, 'Company name cannot be empty').max(120).optional(),
    position: z.string().trim().min(1, 'Position title cannot be empty').max(140).optional(),
    location: z.string().trim().max(120).optional(),
    jobType: z.enum(JOB_TYPES).optional(),
    workMode: z.enum(WORK_MODES).optional(),
    appliedDate: dateField.optional(),
    jobUrl: z
      .string()
      .trim()
      .max(500)
      .refine(
        (value) => {
          if (!value) return true;
          try {
            const parsed = new URL(value);
            return parsed.protocol === 'http:' || parsed.protocol === 'https:';
          } catch {
            return false;
          }
        },
        { message: 'Job URL must be a valid http:// or https:// URL' }
      )
      .optional(),
    salary: z.string().trim().max(80).optional(),
    status: z.enum(APPLICATION_STATUSES).optional(),
    notes: z.string().trim().max(3000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const listApplicationsQuerySchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    status: z.enum([...APPLICATION_STATUSES, 'All']).optional(),
    jobType: z.enum([...JOB_TYPES, 'All']).optional(),
    workMode: z.enum([...WORK_MODES, 'All']).optional(),
    from: z
      .string()
      .optional()
      .refine((v) => !v || !Number.isNaN(new Date(v).getTime()), { message: 'Invalid start date' }),
    to: z
      .string()
      .optional()
      .refine((v) => !v || !Number.isNaN(new Date(v).getTime()), { message: 'Invalid end date' }),
    sort: z.enum(['appliedDate', 'createdAt', 'updatedAt', 'company', 'status']).optional().default('appliedDate'),
    order: z.enum(['asc', 'desc']).optional().default('desc'),
    page: z.coerce.number().int().min(1).max(1000).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(10),
  })
  .refine(
    (data) => {
      if (data.from && data.to) {
        return new Date(data.from).getTime() <= new Date(data.to).getTime();
      }
      return true;
    },
    { message: 'Start date cannot be after end date', path: ['from'] }
  );
