import { z } from "zod";

export const habitFrequencyEnum = z.enum(["daily", "weekly", "custom"]);
export const habitStatusEnum = z.enum(["active", "paused", "archived"]);

export const habitFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters")
    .max(80, "Title must be under 80 characters"),
  description: z.string().trim().max(500).optional().or(z.literal("")),
  category: z.string().trim().min(1).max(40).default("general"),
  frequency: habitFrequencyEnum.default("daily"),
  target_days_per_week: z.coerce.number().int().min(1).max(7).default(7),
  reminder_time: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Use HH:MM format")
    .optional()
    .or(z.literal("")),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Must be a valid hex color")
    .default("#6366f1"),
});

export type HabitFormValues = z.infer<typeof habitFormSchema>;

export const habitLogSchema = z.object({
  habit_id: z.string().uuid(),
  completed_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  note: z.string().trim().max(280).optional().or(z.literal("")),
});
