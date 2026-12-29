'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { fail, issue, ok, type ActionState } from '@/lib/action';
import { db } from '@/lib/db';
import { requireUser } from '@/lib/session';

const addressSchema = z.object({
  fullName: z.string().trim().min(1, 'Required').max(100), line1: z.string().trim().min(1, 'Required').max(150), line2: z.string().trim().max(150),
  city: z.string().trim().min(1, 'Required').max(100), county: z.string().trim().max(100), postcode: z.string().trim().min(3, 'Enter a postcode').max(12),
});

export async function addAddress(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser('/account/addresses');
  const parsed = addressSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(issue(parsed.error));
  const existing = await db.address.count({ where: { userId: user.id } });
  if (existing >= 10) return fail('You can save up to 10 addresses.');
  await db.address.create({ data: { ...parsed.data, userId: user.id, isDefault: existing === 0 } });
  revalidatePath('/account/addresses');
  return ok('Address saved.');
}

export async function updateAddress(form: FormData) {
  const user = await requireUser('/account/addresses');
  const id = String(form.get('id'));
  // Every query is scoped to the signed-in user so an ID from another account does nothing.
  if (form.get('intent') === 'delete') await db.address.deleteMany({ where: { id, userId: user.id } });
  else if (await db.address.count({ where: { id, userId: user.id } })) {
    await db.$transaction([
      db.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } }),
      db.address.updateMany({ where: { id, userId: user.id }, data: { isDefault: true } }),
    ]);
  }
  revalidatePath('/account/addresses');
}
