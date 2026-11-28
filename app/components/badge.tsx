const styles = {
  Running: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  Done: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  "Needs review": "bg-amber-500/10 text-amber-800 dark:text-amber-300",
};

export function Badge({ status = "Running" }: { status?: keyof typeof styles }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-medium ${styles[status]}`}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}
