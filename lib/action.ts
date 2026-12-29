import { z } from 'zod';

export type ActionState = { ok: boolean; message: string } | null;
export const ok = (message: string): ActionState => ({ ok: true, message });
export const fail = (message: string): ActionState => ({ ok: false, message });

/** First validation problem, phrased with its field name. */
export function issue(error: z.ZodError) {
  const i = error.issues[0];
  return i.path.length ? `${String(i.path[0])}: ${i.message}` : i.message;
}
