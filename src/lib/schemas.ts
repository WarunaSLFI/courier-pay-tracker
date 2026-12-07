import { z } from 'zod';

// Validation for the shift form. Kept out of the server action so it can be unit tested.

export const MAX_SHIFT_HOURS = 16;
export const MAX_SHIFT_PAY = 5000;

// An empty field means "no pay entered yet" (null), not €0.
const paySchema = z.preprocess(
  (v) => (v === '' || v === undefined ? null : v),
  z.coerce
    .number({ message: 'Enter the pay as a number, e.g. 64.50' })
    .min(0, 'Pay cannot be negative')
    .max(MAX_SHIFT_PAY, `Pay can be at most €${MAX_SHIFT_PAY} for one shift`)
    .transform((v) => Math.round(v * 100) / 100)
    .nullable(),
);

export const shiftSchema = z
  .object({
    jobId: z.string().min(1, 'Choose a job'),
    // Sent by the browser as ISO strings (converted from the user's local time)
    startedAt: z.coerce.date({ message: 'Enter a valid start time' }),
    endedAt: z.coerce.date({ message: 'Enter a valid end time' }),
    km: z
      .union([z.literal(''), z.coerce.number().min(0).max(2000)])
      .transform((v) => (v === '' ? null : v)),
    pay: paySchema,
    note: z.string().trim().max(200).default(''),
  })
  .refine((s) => s.endedAt > s.startedAt, { message: 'The shift must end after it starts' })
  .refine((s) => s.endedAt.getTime() - s.startedAt.getTime() <= MAX_SHIFT_HOURS * 3_600_000, {
    message: `A shift can be at most ${MAX_SHIFT_HOURS} hours`,
  });
