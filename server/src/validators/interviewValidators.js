import mongoose from 'mongoose';
import { z } from 'zod';
import { INTERVIEW_FORMATS, INTERVIEW_OUTCOMES } from '../models/Interview.js';

const objectIdField = z
  .string({ required_error: 'Application is required' })
  .refine((val) => mongoose.Types.ObjectId.isValid(val), { message: 'Invalid application identifier' });

const dateTimeField = z
  .string({ required_error: 'Interview date and time is required' })
  .or(z.date())
  .refine((val) => !Number.isNaN(new Date(val).getTime()), { message: 'Please provide a valid date and time' })
  .transform((val) => new Date(val));

export const createInterviewSchema = z.object({
  applicationId: objectIdField,
  scheduledAt: dateTimeField,
  round: z
    .string({ required_error: 'Interview round is required' })
    .trim()
    .min(1, 'Interview round is required')
    .max(100, 'Round name must not exceed 100 characters'),
  format: z.enum(INTERVIEW_FORMATS).optional().default('Video'),
  interviewer: z.string().trim().max(120, 'Interviewer name must not exceed 120 characters').optional().default(''),
  notes: z.string().trim().max(3000, 'Notes must not exceed 3000 characters').optional().default(''),
  outcome: z.enum(INTERVIEW_OUTCOMES).optional().default('Scheduled'),
});

export const updateInterviewSchema = z
  .object({
    scheduledAt: dateTimeField.optional(),
    round: z.string().trim().min(1, 'Interview round cannot be empty').max(100).optional(),
    format: z.enum(INTERVIEW_FORMATS).optional(),
    interviewer: z.string().trim().max(120).optional(),
    notes: z.string().trim().max(3000).optional(),
    outcome: z.enum(INTERVIEW_OUTCOMES).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const listInterviewsQuerySchema = z.object({
  scope: z.enum(['upcoming', 'past', 'all']).optional().default('all'),
  outcome: z.enum([...INTERVIEW_OUTCOMES, 'All']).optional(),
  applicationId: z
    .string()
    .optional()
    .refine((val) => !val || mongoose.Types.ObjectId.isValid(val), { message: 'Invalid application identifier' }),
});
