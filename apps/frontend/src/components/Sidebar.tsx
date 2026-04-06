type SidebarItem = {
  key: string;
  label: string;
};

type SidebarProps = {
  title: string;
  items: SidebarItem[];
  activeKey: string;
  onSelect: (key: string) => void;
};

export function Sidebar({ title, items, activeKey, onSelect }: SidebarProps) {
  return (
    <aside className="rounded-[32px] bg-pine p-4 text-paper shadow-panel">
      <div className="mb-6 rounded-[24px] bg-white/10 p-4">
        <p className="text-xs uppercase tracking-[0.3em] text-paper/60">Hakobin</p>
        <h1 className="mt-2 text-2xl font-semibold">{title}</h1>
        <p className="mt-2 text-sm text-paper/70">配送、点呼、給与、書類を一画面で管理</p>
      </div>
      <nav className="space-y-2">
        {items.map((item) => {
          const active = item.key === activeKey;
          return (
            <button
              key={item.key}
              className={`w-full rounded-2xl px-4 py-3 text-left text-sm transition ${
                active
                  ? "bg-paper text-pine"
                  : "bg-white/5 text-paper/75 hover:bg-white/10 hover:text-paper"
              }`}
              onClick={() => onSelect(item.key)}
              type="button"
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

