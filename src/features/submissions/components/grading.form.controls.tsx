// Các điều khiển và nhóm nhập liệu thống nhất cho phiếu chấm của giáo viên.
import { useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { Check, type LucideIcon } from 'lucide-react'
import { CustomSelect, type CustomSelectProps } from '@/components/custom.select'

export function GradingFormSection({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon
  title: string
  description?: string
  children: ReactNode
}) {
  const id = useId()
  return (
    <section
      aria-labelledby={id}
      className="min-w-0 space-y-5 rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
          <Icon aria-hidden="true" className="size-4" />
        </span>
        <div className="min-w-0">
          <h3 id={id} className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {title}
          </h3>
          {description && (
            <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
              {description}
            </p>
          )}
        </div>
      </div>
      {children}
    </section>
  )
}

export function GradingTextArea({
  label,
  hint,
  className = '',
  value,
  maxLength,
  id: suppliedId,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string }) {
  const generatedId = useId()
  const id = suppliedId || generatedId
  return (
    <div className="min-w-0 space-y-2">
      <label
        htmlFor={id}
        className="block text-sm font-medium leading-6 text-slate-700 dark:text-slate-200"
      >
        {label}
      </label>
      <textarea
        {...props}
        id={id}
        value={value}
        maxLength={maxLength}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={`block min-h-28 w-full resize-y rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm font-normal leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950/30 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-900 ${className}`}
      />
      {(hint || maxLength != null) && (
        <div className="flex items-start justify-between gap-3 text-[11px] leading-5 text-slate-500 dark:text-slate-400">
          {hint ? (
            <p id={`${id}-hint`} className="min-w-0">
              {hint}
            </p>
          ) : (
            <span />
          )}
          {maxLength != null && (
            <span className="shrink-0 tabular-nums">
              {typeof value === 'string' ? value.length : 0}/{maxLength}
            </span>
          )}
        </div>
      )}
    </div>
  )
}

export function GradingSelect<TValue>(props: CustomSelectProps<TValue>) {
  return (
    <CustomSelect<TValue>
      {...props}
      className={`min-w-0 [&>button]:min-h-11 [&>button]:rounded-xl [&>button]:bg-slate-50/70 [&>button]:text-sm [&>button:focus-visible]:outline-2 [&>button:focus-visible]:outline-offset-2 [&>button:focus-visible]:outline-indigo-500 dark:[&>button]:bg-slate-950/30 ${
        props.className || ''
      }`}
    />
  )
}

export function GradingCheckbox({
  label,
  description,
  checked,
  className = '',
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: ReactNode
  description?: string
}) {
  return (
    <label
      className={`flex min-w-0 cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-sm transition has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60 ${
        checked
          ? 'border-indigo-300 bg-indigo-50/70 dark:border-indigo-800 dark:bg-indigo-950/30'
          : 'border-slate-200 bg-white hover:border-indigo-200 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-indigo-800'
      } ${className}`}
    >
      <span className="relative mt-0.5 flex size-5 shrink-0">
        <input
          {...props}
          type="checkbox"
          checked={checked}
          className="peer size-5 appearance-none rounded-md border border-slate-300 bg-white outline-none transition checked:border-indigo-600 checked:bg-indigo-600 focus-visible:ring-4 focus-visible:ring-indigo-500/20 dark:border-slate-600 dark:bg-slate-800 dark:checked:border-indigo-500 dark:checked:bg-indigo-500"
        />
        <Check
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 m-auto size-3.5 text-white opacity-0 peer-checked:opacity-100"
        />
      </span>
      <span className="min-w-0 leading-6 text-slate-700 dark:text-slate-200">
        <span className={checked ? 'font-medium text-indigo-800 dark:text-indigo-200' : ''}>
          {label}
        </span>
        {description && (
          <span className="mt-1 block text-xs font-normal leading-5 text-slate-500 dark:text-slate-400">
            {description}
          </span>
        )}
      </span>
    </label>
  )
}

export function GradingNumberInput({
  suffix,
  className = '',
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { suffix: string }) {
  return (
    <div className="relative min-w-0">
      <input
        {...props}
        type="number"
        inputMode="numeric"
        className={`h-14 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-4 pr-16 text-xl font-semibold tabular-nums text-slate-900 outline-none transition placeholder:text-sm placeholder:font-normal placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950/30 dark:text-slate-100 dark:focus:border-indigo-400 dark:focus:bg-slate-900 ${className}`}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-7 flex items-center text-xs font-medium text-slate-400 dark:text-slate-500"
      >
        {suffix}
      </span>
    </div>
  )
}
