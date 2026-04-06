import { useRef, useState } from "react";
import { EmptyState } from "../components/EmptyState";
import { StatusPill } from "../components/StatusPill";
import type { Member, Task, TaskListQuery, TaskPriority, TaskStatus } from "../types";

type TasksScreenProps = {
  filters: TaskListQuery;
  members: Member[];
  tasks: Task[];
  isSubmitting: boolean;
  onFiltersChange: (filters: TaskListQuery) => void;
  onCreateTask: (input: {
    title: string;
    description: string;
    dueDate: string;
    priority: "high" | "medium" | "low";
    assigneeMemberIds: string[];
  }) => Promise<void>;
  onUpdateTaskStatus: (taskId: string, status: Task["status"]) => Promise<void>;
};

export function TasksScreen({
  filters,
  members,
  tasks,
  isSubmitting,
  onCreateTask,
  onFiltersChange,
  onUpdateTaskStatus,
}: TasksScreenProps) {
  const hasActiveFilters = Object.values(filters).some(Boolean);
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const [form, setForm] = useState({
    title: "",
    description: "",
    dueDate: "",
    priority: "medium" as Task["priority"],
    assigneeMemberId: members[0]?.memberId ?? "",
  });

  return (
    <div className="rounded-[32px] bg-paper p-6 shadow-panel">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Tasks</p>
          <h2 className="mt-2 text-2xl font-semibold text-ink">タスク管理</h2>
        </div>
        <div className="text-right">
          <p className="text-sm text-slate-500">担当、期限、優先度を即確認</p>
          <p className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-400">{tasks.length} 件表示</p>
        </div>
      </div>
      <div className="mt-4 flex justify-end">
        <button
          className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 disabled:opacity-50"
          disabled={!hasActiveFilters}
          onClick={() => onFiltersChange({})}
          type="button"
        >
          絞り込みをクリア
        </button>
      </div>
      <div className="mt-6 grid gap-4 rounded-[28px] border border-slate-200 p-5 lg:grid-cols-5">
        <label className="text-sm text-slate-600">
          状態
          <select
            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
            onChange={(event) => onFiltersChange({ ...filters, status: (event.target.value || undefined) as TaskStatus | undefined })}
            value={filters.status ?? ""}
          >
            <option value="">すべて</option>
            <option value="todo">todo</option>
            <option value="in_progress">in_progress</option>
            <option value="done">done</option>
          </select>
        </label>
        <label className="text-sm text-slate-600">
          優先度
          <select
            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
            onChange={(event) =>
              onFiltersChange({ ...filters, priority: (event.target.value || undefined) as TaskPriority | undefined })
            }
            value={filters.priority ?? ""}
          >
            <option value="">すべて</option>
            <option value="high">high</option>
            <option value="medium">medium</option>
            <option value="low">low</option>
          </select>
        </label>
        <label className="text-sm text-slate-600">
          担当者
          <select
            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
            onChange={(event) => onFiltersChange({ ...filters, assigneeMemberId: event.target.value || undefined })}
            value={filters.assigneeMemberId ?? ""}
          >
            <option value="">すべて</option>
            {members.map((member) => (
              <option key={member.memberId} value={member.memberId}>
                {member.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm text-slate-600">
          期限From
          <input
            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
            onChange={(event) => onFiltersChange({ ...filters, dueDateFrom: event.target.value || undefined })}
            type="date"
            value={filters.dueDateFrom ?? ""}
          />
        </label>
        <label className="text-sm text-slate-600">
          期限To
          <input
            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
            onChange={(event) => onFiltersChange({ ...filters, dueDateTo: event.target.value || undefined })}
            type="date"
            value={filters.dueDateTo ?? ""}
          />
        </label>
      </div>
      <form
        className="mt-6 grid gap-4 rounded-[28px] bg-mist p-5 lg:grid-cols-[1.3fr_1.3fr_180px_160px_150px_auto]"
        onSubmit={async (event) => {
          event.preventDefault();
          await onCreateTask({
            title: form.title,
            description: form.description,
            dueDate: form.dueDate,
            priority: form.priority,
            assigneeMemberIds: form.assigneeMemberId ? [form.assigneeMemberId] : [],
          });
          setForm((current) => ({ ...current, title: "", description: "", dueDate: "" }));
        }}
      >
        <label className="text-sm text-slate-600">
          タイトル
          <input
            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
            disabled={isSubmitting}
            onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
            ref={titleInputRef}
            required
            value={form.title}
          />
        </label>
        <label className="text-sm text-slate-600">
          内容
          <input
            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
            disabled={isSubmitting}
            onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
            value={form.description}
          />
        </label>
        <label className="text-sm text-slate-600">
          期限
          <input
            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
            disabled={isSubmitting}
            onChange={(event) => setForm((current) => ({ ...current, dueDate: event.target.value }))}
            type="date"
            value={form.dueDate}
          />
        </label>
        <label className="text-sm text-slate-600">
          優先度
          <select
            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
            disabled={isSubmitting}
            onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value as Task["priority"] }))}
            value={form.priority}
          >
            <option value="high">high</option>
            <option value="medium">medium</option>
            <option value="low">low</option>
          </select>
        </label>
        <label className="text-sm text-slate-600">
          担当
          <select
            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
            disabled={isSubmitting}
            onChange={(event) => setForm((current) => ({ ...current, assigneeMemberId: event.target.value }))}
            value={form.assigneeMemberId}
          >
            {members.map((member) => (
              <option key={member.memberId} value={member.memberId}>
                {member.name}
              </option>
            ))}
          </select>
        </label>
        <button
          className="self-end rounded-2xl bg-pine px-5 py-3 text-sm font-semibold text-paper disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSubmitting}
          type="submit"
        >
          登録
        </button>
      </form>
      <div className="mt-6 overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="text-left text-slate-500">
            <tr>
              <th className="pb-3">タスク</th>
              <th className="pb-3">担当</th>
              <th className="pb-3">期限</th>
              <th className="pb-3">優先度</th>
              <th className="pb-3">状態</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tasks.map((task) => (
              <tr key={task.taskId}>
                <td className="py-4">
                  <p className="font-semibold text-ink">{task.title}</p>
                  <p className="mt-1 text-slate-500">{task.description}</p>
                </td>
                <td className="py-4 text-slate-600">{task.assigneeNames.join(" / ")}</td>
                <td className="py-4 text-slate-600">{task.dueDate}</td>
                <td className="py-4">
                  <StatusPill
                    label={task.priority}
                    tone={task.priority === "high" ? "danger" : task.priority === "medium" ? "warn" : "good"}
                  />
                </td>
                <td className="py-4">
                  <select
                    className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    disabled={isSubmitting}
                    onChange={async (event) =>
                      onUpdateTaskStatus(task.taskId, event.target.value as Task["status"])
                    }
                    value={task.status}
                  >
                    <option value="todo">todo</option>
                    <option value="in_progress">in_progress</option>
                    <option value="done">done</option>
                  </select>
                </td>
              </tr>
            ))}
            {tasks.length === 0 && (
              <tr>
                <td className="py-6" colSpan={5}>
                  <EmptyState
                    actionLabel={hasActiveFilters ? "絞り込みをクリア" : "タスク登録を始める"}
                    description={
                      hasActiveFilters
                        ? "条件に一致するタスクはありません。絞り込みを戻して再確認してください。"
                        : "まだタスクがありません。上の登録フォームから最初のタスクを追加できます。"
                    }
                    onAction={() => {
                      if (hasActiveFilters) {
                        onFiltersChange({});
                        return;
                      }
                      titleInputRef.current?.focus();
                    }}
                    title={hasActiveFilters ? "該当タスクなし" : "タスク未登録"}
                  />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
