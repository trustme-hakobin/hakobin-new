export function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: number | string;
  accent: string;
}) {
  return (
    <div className="rounded-[28px] bg-paper p-5 shadow-panel">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{label}</p>
        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: accent }} />
      </div>
      <p className="mt-4 text-4xl font-semibold text-ink">{value}</p>
    </div>
  );
}

