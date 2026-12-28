'use client';

import { useRouter } from 'next/navigation';
import { startTransition, useActionState, useEffect, useRef } from 'react';
import type { ActionState } from '@/lib/action';

type Result = (ActionState & { url?: string }) | null;

/** Form bound to a server action. Keeps what was typed if the action reports a problem. */
export function ActionForm({ action, children, submit, className, resetOnSuccess, confirm: question, buttonClass = 'btn' }: {
  action: (state: ActionState, form: FormData) => Promise<Result>;
  children?: React.ReactNode; submit: string; className?: string; resetOnSuccess?: boolean; confirm?: string; buttonClass?: string;
}) {
  const [state, dispatch, pending] = useActionState<Result, FormData>(action, null);
  const ref = useRef<HTMLFormElement>(null);
  const router = useRouter();
  useEffect(() => {
    if (state?.ok && state.url) router.push(state.url);
    else if (state?.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess, router]);
  return (
    <form
      ref={ref}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        if (question && !window.confirm(question)) return;
        const data = new FormData(e.currentTarget);
        startTransition(() => dispatch(data));
      }}
    >
      {children}
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button className={buttonClass} disabled={pending}>{pending ? 'Working…' : submit}</button>
        <p role="status" className={`text-sm ${state?.ok ? 'text-bottle' : 'text-oxblood'}`}>{state?.message}</p>
      </div>
    </form>
  );
}
