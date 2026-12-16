import { z } from 'zod';

export const loginSchema = z.object({ identity: z.string().trim().min(1, 'Enter your email or username.').max(254), password: z.string().min(1, 'Enter your password.').max(128) });
export const registerSchema = z.object({
  username: z.string().trim().min(3, 'Use at least 3 characters.').max(60).regex(/^[a-zA-Z0-9_]+$/, 'Use only letters, numbers and underscores.'),
  email: z.string().trim().email('Enter a valid email address.').max(254), password: z.string().min(12, 'Use at least 12 characters.').max(128, 'Use 128 characters or fewer.'), confirmPassword: z.string(),
}).refine((values) => values.password === values.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match.' });
export const complaintSchema = z.object({ title: z.string().trim().min(3, 'Add a short title (at least 3 characters).').max(200), description: z.string().trim().min(10, 'Add a few more details (at least 10 characters).').max(5000), location: z.string().trim().min(1, 'Enter a campus location.').max(200) });
export const lostFoundSchema = z.object({ kind: z.enum(['LOST', 'FOUND']), category: z.string().trim().min(1).max(80), description: z.string().trim().min(5).max(3000), color: z.string().trim().max(80), location: z.string().trim().min(1).max(200), occurred_at: z.string().min(1), private_details: z.string().trim().max(2000) });
export const commentSchema = z.object({ text: z.string().trim().min(1, 'Add a message.').max(3000) });
export const feedbackSchema = z.object({ rating: z.number().int().min(1).max(5), text: z.string().trim().min(1, 'Add a short comment.').max(3000) });
export const resourceSchema = z.object({ title: z.string().trim().min(1).max(200), description: z.string().trim().max(3000), subject: z.string().trim().min(1).max(150), semester: z.coerce.number().int().min(1).max(12) });
export const profileSchema = z.object({ display_name: z.string().trim().max(100), semester: z.union([z.literal(''), z.coerce.number().int().min(1).max(12)]), language: z.enum(['en', 'hi', 'gu']) });
export const passwordChangeSchema = z.object({ current_password: z.string().min(1).max(128), new_password: z.string().min(12).max(128), confirm_new_password: z.string() }).refine((values) => values.new_password === values.confirm_new_password, { path: ['confirm_new_password'], message: 'Passwords do not match.' });
export const scheduleSchema = z.object({ subject: z.string().trim().min(1).max(150), semester: z.coerce.number().int().min(1).max(12), faculty_id: z.coerce.number().int().positive(), location_id: z.coerce.number().int().positive(), day: z.coerce.number().int().min(0).max(6), start_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), end_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/) }).refine((values) => values.start_time < values.end_time, { path: ['end_time'], message: 'End time must be after start time.' });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ComplaintInput = z.infer<typeof complaintSchema>;
export type LostFoundInput = z.infer<typeof lostFoundSchema>;
export type FeedbackInput = z.infer<typeof feedbackSchema>;
export type ResourceInput = z.infer<typeof resourceSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type PasswordChangeInput = z.infer<typeof passwordChangeSchema>;
export type ScheduleInput = z.infer<typeof scheduleSchema>;
