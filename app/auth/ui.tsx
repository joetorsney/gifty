import type { ComponentProps, ReactNode } from "react";

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <h1 className="text-center text-3xl font-semibold tracking-tight">{title}</h1>
        {children}
      </div>
    </main>
  );
}

export function Field({ label, ...input }: { label: string } & ComponentProps<"input">) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium">
      {label}
      <input
        {...input}
        className="h-11 rounded-lg border border-black/15 bg-transparent px-3 font-normal outline-none focus:border-foreground dark:border-white/20"
      />
    </label>
  );
}

export function SubmitButton({ pending, children }: { pending: boolean; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="h-11 rounded-lg bg-foreground font-medium text-background transition-opacity hover:opacity-85 disabled:opacity-50"
    >
      {pending ? "Please wait…" : children}
    </button>
  );
}

export function FormMessage({ state }: { state: { error?: string; message?: string } | null }) {
  if (state?.error) {
    return <p role="alert" className="text-sm text-red-600">{state.error}</p>;
  }
  if (state?.message) {
    return <p aria-live="polite" className="text-sm text-green-700 dark:text-green-500">{state.message}</p>;
  }
  return null;
}

export function Divider() {
  return (
    <div className="flex items-center gap-3 text-xs uppercase text-zinc-500">
      <span className="h-px flex-1 bg-black/10 dark:bg-white/15" />
      or
      <span className="h-px flex-1 bg-black/10 dark:bg-white/15" />
    </div>
  );
}
