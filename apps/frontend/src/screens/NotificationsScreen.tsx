import { useMemo, useRef, useState } from "react";
import { EmptyState } from "../components/EmptyState";
import { StatusPill } from "../components/StatusPill";
import type {
  CreateNotificationInput,
  Member,
  Notification,
  NotificationCategory,
  NotificationListQuery,
  NotificationTargetRole,
  UpdateNotificationInput,
} from "../types";

type NotificationsScreenProps = {
  filters: NotificationListQuery;
  isSubmitting: boolean;
  members: Member[];
  notifications: Notification[];
  onCreateNotification: (input: CreateNotificationInput) => Promise<void>;
  onFiltersChange: (filters: NotificationListQuery) => void;
  onUpdateNotification: (notificationId: string, input: UpdateNotificationInput) => Promise<void>;
};

const categories: NotificationCategory[] = ["task", "shift", "report", "rollcall", "system"];

function toneForCategory(category: NotificationCategory) {
  switch (category) {
    case "task":
      return "warn" as const;
    case "shift":
      return "good" as const;
    case "report":
      return "danger" as const;
    case "rollcall":
      return "neutral" as const;
    default:
      return "neutral" as const;
  }
}

export function NotificationsScreen({
  filters,
  isSubmitting,
  members,
  notifications,
  onCreateNotification,
  onFiltersChange,
  onUpdateNotification,
}: NotificationsScreenProps) {
  const hasActiveFilters = Boolean(filters.category || filters.unreadOnly);
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const [form, setForm] = useState({
    title: "",
    body: "",
    category: "system" as NotificationCategory,
    targetRole: "driver" as NotificationTargetRole,
    memberId: "",
    linkTab: "driver",
  });

  const targetMembers = useMemo(() => members.filter((member) => member.employmentStatus === "active"), [members]);

  return (
    <div className="space-y-6">
      <div className="rounded-[32px] bg-paper p-6 shadow-panel">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Notifications</p>
            <h2 className="mt-2 text-2xl font-semibold text-ink">通知</h2>
          </div>
          <p className="text-xs uppercase tracking-[0.18em] text-slate-400">{notifications.length} 件表示</p>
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
        <div className="mt-6 grid gap-4 rounded-[28px] border border-slate-200 p-5 lg:grid-cols-2">
          <label className="text-sm text-slate-600">
            カテゴリ
            <select
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              onChange={(event) =>
                onFiltersChange({
                  ...filters,
                  category: (event.target.value || undefined) as NotificationCategory | undefined,
                })
              }
              value={filters.category ?? ""}
            >
              <option value="">すべて</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-600">
            既読状態
            <select
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              onChange={(event) =>
                onFiltersChange({
                  ...filters,
                  unreadOnly: event.target.value === "unread" ? true : undefined,
                })
              }
              value={filters.unreadOnly ? "unread" : ""}
            >
              <option value="">すべて</option>
              <option value="unread">未読のみ</option>
            </select>
          </label>
        </div>
      </div>

      <div className="rounded-[32px] bg-paper p-6 shadow-panel">
        <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Send Notification</p>
        <h3 className="mt-2 text-xl font-semibold text-ink">通知送信</h3>
        <form
          className="mt-5 grid gap-4 rounded-[28px] bg-mist p-5 lg:grid-cols-[1fr_1.6fr_180px_180px_180px_auto]"
          onSubmit={async (event) => {
            event.preventDefault();
            await onCreateNotification({
              title: form.title.trim(),
              body: form.body.trim(),
              category: form.category,
              targetRole: form.targetRole,
              memberId: form.targetRole === "driver" ? form.memberId || null : null,
              linkTab: form.linkTab || null,
            });
            setForm({
              title: "",
              body: "",
              category: "system",
              targetRole: "driver",
              memberId: "",
              linkTab: "driver",
            });
          }}
        >
          <label className="text-sm text-slate-600">
            件名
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
            本文
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, body: event.target.value }))}
              required
              value={form.body}
            />
          </label>
          <label className="text-sm text-slate-600">
            カテゴリ
            <select
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) =>
                setForm((current) => ({ ...current, category: event.target.value as NotificationCategory }))
              }
              value={form.category}
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-600">
            宛先
            <select
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  targetRole: event.target.value as NotificationTargetRole,
                  memberId: event.target.value === "driver" ? current.memberId : "",
                  linkTab: event.target.value === "driver" ? "driver" : "notifications",
                }))
              }
              value={form.targetRole}
            >
              <option value="driver">driver</option>
              <option value="admin">admin</option>
            </select>
          </label>
          <label className="text-sm text-slate-600">
            対象ドライバー
            <select
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting || form.targetRole !== "driver"}
              onChange={(event) => setForm((current) => ({ ...current, memberId: event.target.value }))}
              value={form.memberId}
            >
              <option value="">全ドライバー</option>
              {targetMembers.map((member) => (
                <option key={member.memberId} value={member.memberId}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>
          <button
            className="self-end rounded-2xl bg-pine px-5 py-3 text-sm font-semibold text-paper disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            送信
          </button>
        </form>
      </div>

      <div className="space-y-4">
        {notifications.map((notification) => (
          <article key={notification.notificationId} className="rounded-[32px] bg-paper p-5 shadow-panel">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill label={notification.category} tone={toneForCategory(notification.category)} />
                  <StatusPill label={notification.readAt ? "既読" : "未読"} tone={notification.readAt ? "good" : "warn"} />
                </div>
                <h3 className="mt-3 text-lg font-semibold text-ink">{notification.title}</h3>
              </div>
              <p className="text-sm text-slate-500">{notification.createdAt}</p>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-600">{notification.body}</p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs uppercase tracking-[0.18em] text-slate-400">
                宛先 {notification.targetRole}
                {notification.memberId ? ` / ${notification.memberId}` : ""}
              </p>
              {!notification.readAt && (
                <button
                  className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                  disabled={isSubmitting}
                  onClick={() =>
                    void onUpdateNotification(notification.notificationId, {
                      readAt: new Date().toISOString(),
                    })
                  }
                  type="button"
                >
                  既読にする
                </button>
              )}
            </div>
          </article>
        ))}
        {notifications.length === 0 && (
          <EmptyState
            actionLabel={hasActiveFilters ? "絞り込みをクリア" : "通知送信を始める"}
            description={
              hasActiveFilters
                ? "条件に一致する通知はありません。絞り込みを戻して再確認してください。"
                : "まだ通知はありません。上のフォームから通知を送信できます。"
            }
            onAction={() => {
              if (hasActiveFilters) {
                onFiltersChange({});
                return;
              }
              titleInputRef.current?.focus();
            }}
            title={hasActiveFilters ? "該当通知なし" : "通知なし"}
          />
        )}
      </div>
    </div>
  );
}
