type StatusTone = "good" | "warn" | "danger" | "neutral";

const toneClassMap: Record<StatusTone, string> = {
  good: "bg-lagoon/15 text-lagoon",
  warn: "bg-amber-100 text-amber-700",
  danger: "bg-rose-100 text-rose-700",
  neutral: "bg-slate-200 text-slate-700",
};

export function StatusPill({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: StatusTone;
}) {
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${toneClassMap[tone]}`}>
      {label}
    </span>
  );
}

