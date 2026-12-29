import Link from 'next/link';
import { formatMoney } from '@/lib/money';

export const Head = ({ title, action }: { title: string; action?: { href: string; label: string } }) => <div className="mb-8 flex flex-wrap items-center justify-between gap-4"><h1 className="text-3xl">{title}</h1>{action && <Link href={action.href} className="btn btn-sm">{action.label}</Link>}</div>;

export function Field({ name, label, value, hint, area, ...rest }: { name: string; label: string; value?: string | number | null; hint?: string; area?: number } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value'>) {
  return <label className="block"><span className="label">{label}</span>{area ? <textarea name={name} rows={area} defaultValue={value ?? ''} className="field" required={rest.required} /> : <input name={name} defaultValue={value ?? ''} className="field" {...rest} />}{hint && <span className="hint block">{hint}</span>}</label>;
}
export const Check = ({ name, label, checked }: { name: string; label: string; checked?: boolean }) => <label className="flex items-start gap-3"><input type="checkbox" name={name} defaultChecked={checked} className="mt-1 size-4 shrink-0 accent-bottle" /><span>{label}</span></label>;
export const pounds = (p: number | null | undefined) => (p == null ? '' : (p / 100).toFixed(2));
export const day = (d: Date | null) => d?.toISOString().slice(0, 10) ?? '';

/** Daily revenue. One series, so no legend; exact values on hover and in the table. */
export function RevenueChart({ data }: { data: { day: string; total: number }[] }) {
  const max = Math.max(...data.map((d) => d.total), 1);
  const peak = data.findIndex((d) => d.total === max);
  const label = (iso: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(iso));
  if (data.every((d) => d.total === 0)) return <p className="py-10 text-moss">No paid orders in the last 30 days.</p>;
  return (
    <figure>
      <div className="flex h-52 gap-0.5 border-b border-ink/60 pt-10">
        {data.map((d, i) => (
          <div key={d.day} tabIndex={0} aria-label={`${label(d.day)}: ${formatMoney(d.total)}`} className="group relative flex h-full flex-1 items-end justify-center">
            <div className="w-full max-w-6 rounded-t bg-bottle group-hover:bg-oxblood group-focus:bg-oxblood" style={{ height: `${(d.total / max) * 100}%` }} />
            <span className={`pointer-events-none absolute -top-9 z-10 bg-white px-1.5 py-0.5 text-xs whitespace-nowrap shadow-sm ring-1 ring-line group-hover:block group-focus:block ${i < 4 ? 'left-0' : i > 25 ? 'right-0' : ''} ${i === peak ? 'block' : 'hidden'}`}>{label(d.day)}: {formatMoney(d.total)}</span>
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-xs text-moss"><span>{label(data[0].day)}</span><span>{label(data[data.length - 1].day)}</span></div>
      <details className="mt-3 text-sm"><summary className="link w-fit">Show as a table</summary><table className="table mt-2 max-w-sm"><thead><tr><th>Day</th><th>Revenue</th></tr></thead><tbody>{data.filter((d) => d.total).map((d) => <tr key={d.day}><td>{label(d.day)}</td><td className="tabular-nums">{formatMoney(d.total)}</td></tr>)}</tbody></table></details>
    </figure>
  );
}

const SAVED: Record<string, string> = { '1': 'Saved.', emailed: 'Saved, and the customer has been emailed.', 'no-email': 'Saved, but the email could not be sent. Check email settings.' };
export const SavedNote = ({ code }: { code?: string }) => <p role="status" className={code && SAVED[code] ? 'mb-6 bg-mist p-4' : ''}>{code && SAVED[code]}</p>;
