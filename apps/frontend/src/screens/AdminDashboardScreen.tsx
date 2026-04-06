import { StatCard } from "../components/StatCard";
import { StatusPill } from "../components/StatusPill";
import type { AppSnapshot } from "../types";

export function AdminDashboardScreen({ snapshot }: { snapshot: AppSnapshot }) {
  const urgentTasks = snapshot.tasks.filter((task) => task.priority === "high" && task.status !== "done");
  const attentionVehicles = snapshot.vehicles.filter((vehicle) => vehicle.status !== "retired");

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-8">
        <StatCard label="期限超過タスク" value={snapshot.summary.overdueTasks} accent="#dc2626" />
        <StatCard label="承認待ちシフト" value={snapshot.summary.pendingShiftRequests} accent="#d97706" />
        <StatCard label="未確認報告" value={snapshot.summary.unreadReports} accent="#0f766e" />
        <StatCard label="未読通知" value={snapshot.summary.unreadNotifications} accent="#1d4ed8" />
        <StatCard label="未処理給与" value={snapshot.summary.pendingPayrolls} accent="#7c3aed" />
        <StatCard label="未処理書類" value={snapshot.summary.pendingDocuments} accent="#b45309" />
        <StatCard label="期限接近車両" value={snapshot.summary.expiringVehicles} accent="#1d4d4f" />
        <StatCard label="稼働中ドライバー" value={snapshot.summary.activeDrivers} accent="#2563eb" />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="rounded-[32px] bg-paper p-6 shadow-panel">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Attention</p>
              <h2 className="mt-2 text-2xl font-semibold text-ink">本日の対応優先</h2>
            </div>
            <StatusPill label={`${urgentTasks.length} 件`} tone="danger" />
          </div>
          <div className="mt-5 space-y-4">
            {urgentTasks.map((task) => (
              <article key={task.taskId} className="rounded-3xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <StatusPill label={task.status} tone={task.status === "todo" ? "danger" : "warn"} />
                  <p className="text-sm text-slate-500">期限 {task.dueDate}</p>
                </div>
                <h3 className="mt-3 text-lg font-semibold text-ink">{task.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{task.description}</p>
                <p className="mt-3 text-xs uppercase tracking-[0.2em] text-slate-500">
                  担当: {task.assigneeNames.join(" / ")}
                </p>
              </article>
            ))}
          </div>
        </div>

        <div className="rounded-[32px] bg-white p-6 shadow-panel">
          <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Fleet</p>
          <h2 className="mt-2 text-2xl font-semibold text-ink">期限ウォッチ</h2>
          <div className="mt-5 space-y-4">
            {attentionVehicles.map((vehicle) => (
              <div key={vehicle.vehicleId} className="rounded-3xl bg-mist p-4">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-ink">{vehicle.carName}</p>
                  <StatusPill
                    label={vehicle.status === "scheduled_for_retirement" ? "廃車予定" : "稼働中"}
                    tone={vehicle.status === "scheduled_for_retirement" ? "warn" : "good"}
                  />
                </div>
                <p className="mt-3 text-sm text-slate-600">車検 {vehicle.inspectionExpiry}</p>
                <p className="text-sm text-slate-600">任意保険 {vehicle.insuranceExpiry}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
