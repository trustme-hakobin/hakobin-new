import { useRef, useState } from "react";
import { EmptyState } from "../components/EmptyState";
import { StatusPill } from "../components/StatusPill";
import type { CreateVehicleInput, UpdateVehicleInput, Vehicle, VehicleListQuery, VehicleStatus } from "../types";

type VehicleDraft = {
  plateNumber: string;
  carName: string;
  status: VehicleStatus;
  inspectionExpiry: string;
  insuranceExpiry: string;
};

type VehiclesScreenProps = {
  filters: VehicleListQuery;
  isSubmitting: boolean;
  onCreateVehicle: (input: CreateVehicleInput) => Promise<void>;
  onFiltersChange: (filters: VehicleListQuery) => void;
  onUpdateVehicle: (vehicleId: string, input: UpdateVehicleInput) => Promise<void>;
  vehicles: Vehicle[];
};

function buildVehicleDraft(vehicle: Vehicle): VehicleDraft {
  return {
    plateNumber: vehicle.plateNumber,
    carName: vehicle.carName,
    status: vehicle.status,
    inspectionExpiry: vehicle.inspectionExpiry,
    insuranceExpiry: vehicle.insuranceExpiry,
  };
}

export function VehiclesScreen({
  filters,
  isSubmitting,
  onCreateVehicle,
  onFiltersChange,
  onUpdateVehicle,
  vehicles,
}: VehiclesScreenProps) {
  const hasActiveFilters = Object.values(filters).some(Boolean);
  const plateInputRef = useRef<HTMLInputElement | null>(null);
  const [form, setForm] = useState<VehicleDraft>({
    plateNumber: "",
    carName: "",
    status: "active",
    inspectionExpiry: "",
    insuranceExpiry: "",
  });
  const [drafts, setDrafts] = useState<Record<string, VehicleDraft>>({});

  return (
    <div className="space-y-6">
      <div className="rounded-[32px] bg-paper p-6 shadow-panel">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Vehicle Filters</p>
            <h2 className="mt-2 text-2xl font-semibold text-ink">車両管理</h2>
          </div>
          <p className="text-xs uppercase tracking-[0.18em] text-slate-400">{vehicles.length} 件表示</p>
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
        <div className="mt-6 max-w-sm">
          <label className="text-sm text-slate-600">
            ステータス
            <select
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              onChange={(event) =>
                onFiltersChange({ ...filters, status: (event.target.value || undefined) as VehicleStatus | undefined })
              }
              value={filters.status ?? ""}
            >
              <option value="">すべて</option>
              <option value="active">active</option>
              <option value="scheduled_for_retirement">scheduled_for_retirement</option>
              <option value="retired">retired</option>
            </select>
          </label>
        </div>
      </div>

      <div className="rounded-[32px] bg-paper p-6 shadow-panel">
        <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Create Vehicle</p>
        <h3 className="mt-2 text-xl font-semibold text-ink">車両登録</h3>
        <form
          className="mt-5 grid gap-4 rounded-[28px] bg-mist p-5 lg:grid-cols-[1fr_1fr_180px_180px_180px_auto]"
          onSubmit={async (event) => {
            event.preventDefault();
            await onCreateVehicle({
              plateNumber: form.plateNumber.trim(),
              carName: form.carName.trim(),
              status: form.status,
              inspectionExpiry: form.inspectionExpiry || undefined,
              insuranceExpiry: form.insuranceExpiry || undefined,
            });
            setForm({
              plateNumber: "",
              carName: "",
              status: "active",
              inspectionExpiry: "",
              insuranceExpiry: "",
            });
          }}
        >
          <label className="text-sm text-slate-600">
            ナンバー
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, plateNumber: event.target.value }))}
              ref={plateInputRef}
              required
              value={form.plateNumber}
            />
          </label>
          <label className="text-sm text-slate-600">
            車両名
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, carName: event.target.value }))}
              required
              value={form.carName}
            />
          </label>
          <label className="text-sm text-slate-600">
            ステータス
            <select
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, status: event.target.value as VehicleStatus }))}
              value={form.status}
            >
              <option value="active">active</option>
              <option value="scheduled_for_retirement">scheduled_for_retirement</option>
              <option value="retired">retired</option>
            </select>
          </label>
          <label className="text-sm text-slate-600">
            車検期限
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, inspectionExpiry: event.target.value }))}
              type="date"
              value={form.inspectionExpiry}
            />
          </label>
          <label className="text-sm text-slate-600">
            保険期限
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, insuranceExpiry: event.target.value }))}
              type="date"
              value={form.insuranceExpiry}
            />
          </label>
          <button
            className="self-end rounded-2xl bg-pine px-5 py-3 text-sm font-semibold text-paper disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            登録
          </button>
        </form>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {vehicles.map((vehicle) => {
          const draft = drafts[vehicle.vehicleId] ?? buildVehicleDraft(vehicle);
          return (
            <article key={vehicle.vehicleId} className="rounded-[32px] bg-paper p-6 shadow-panel">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm text-slate-500">{vehicle.vehicleId}</p>
                  <h2 className="mt-2 text-xl font-semibold text-ink">{vehicle.carName}</h2>
                </div>
                <StatusPill
                  label={
                    vehicle.status === "scheduled_for_retirement"
                      ? "廃車予定"
                      : vehicle.status === "retired"
                        ? "廃車済み"
                        : "稼働中"
                  }
                  tone={vehicle.status === "scheduled_for_retirement" ? "warn" : vehicle.status === "retired" ? "neutral" : "good"}
                />
              </div>
              <div className="mt-6 grid gap-4">
                <label className="text-sm text-slate-600">
                  ナンバー
                  <input
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                    disabled={isSubmitting}
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [vehicle.vehicleId]: { ...draft, plateNumber: event.target.value },
                      }))
                    }
                    value={draft.plateNumber}
                  />
                </label>
                <label className="text-sm text-slate-600">
                  車両名
                  <input
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                    disabled={isSubmitting}
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [vehicle.vehicleId]: { ...draft, carName: event.target.value },
                      }))
                    }
                    value={draft.carName}
                  />
                </label>
                <div className="grid gap-4">
                  <label className="text-sm text-slate-600">
                    ステータス
                    <select
                      className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                      disabled={isSubmitting}
                      onChange={(event) =>
                        setDrafts((current) => ({
                          ...current,
                          [vehicle.vehicleId]: { ...draft, status: event.target.value as VehicleStatus },
                        }))
                      }
                      value={draft.status}
                    >
                      <option value="active">active</option>
                      <option value="scheduled_for_retirement">scheduled_for_retirement</option>
                      <option value="retired">retired</option>
                    </select>
                  </label>
                  <label className="text-sm text-slate-600">
                    車検期限
                    <input
                      className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                      disabled={isSubmitting}
                      onChange={(event) =>
                        setDrafts((current) => ({
                          ...current,
                          [vehicle.vehicleId]: { ...draft, inspectionExpiry: event.target.value },
                        }))
                      }
                      type="date"
                      value={draft.inspectionExpiry}
                    />
                  </label>
                  <label className="text-sm text-slate-600">
                    保険期限
                    <input
                      className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                      disabled={isSubmitting}
                      onChange={(event) =>
                        setDrafts((current) => ({
                          ...current,
                          [vehicle.vehicleId]: { ...draft, insuranceExpiry: event.target.value },
                        }))
                      }
                      type="date"
                      value={draft.insuranceExpiry}
                    />
                  </label>
                </div>
                <button
                  className="rounded-full bg-lagoon px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                  disabled={isSubmitting}
                  onClick={() =>
                    void onUpdateVehicle(vehicle.vehicleId, {
                      plateNumber: draft.plateNumber.trim(),
                      carName: draft.carName.trim(),
                      status: draft.status,
                      inspectionExpiry: draft.inspectionExpiry || undefined,
                      insuranceExpiry: draft.insuranceExpiry || undefined,
                    })
                  }
                  type="button"
                >
                  保存
                </button>
              </div>
            </article>
          );
        })}
        {vehicles.length === 0 && (
          <EmptyState
            actionLabel={hasActiveFilters ? "絞り込みをクリア" : "車両登録を始める"}
            description={
              hasActiveFilters
                ? "条件に一致する車両はありません。絞り込みを戻して再確認してください。"
                : "まだ車両情報は登録されていません。上の登録フォームから追加できます。"
            }
            onAction={() => {
              if (hasActiveFilters) {
                onFiltersChange({});
                return;
              }
              plateInputRef.current?.focus();
            }}
            title={hasActiveFilters ? "該当車両なし" : "車両未登録"}
          />
        )}
      </div>
    </div>
  );
}
