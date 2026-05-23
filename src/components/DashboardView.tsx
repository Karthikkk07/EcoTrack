import { useMemo, useState } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import { TrendingUp, TrendingDown, Sparkles, Leaf } from "lucide-react";
import { CATEGORY_META, type Category } from "@/lib/eco";

type Activity = { category: string; emitted_kg: number; saved_kg: number; created_at: string };

function isToday(iso: string) {
  const d = new Date(iso); const t = new Date();
  return d.getFullYear() === t.getFullYear() && d.getMonth() === t.getMonth() && d.getDate() === t.getDate();
}

export function DashboardView({ activities, lifetimeSavedBonus }: { activities: Activity[]; lifetimeSavedBonus: number }) {
  const [reducePct, setReducePct] = useState(20);

  const { todayEmitted, lifetimeSaved, pieData, weekData } = useMemo(() => {
    const today = activities.filter((a) => isToday(a.created_at));
    const todayEmitted = today.reduce((s, a) => s + Number(a.emitted_kg), 0);
    const lifetimeSaved = activities.reduce((s, a) => s + Number(a.saved_kg), 0) + lifetimeSavedBonus;

    const byCat: Record<string, number> = {};
    today.forEach((a) => { byCat[a.category] = (byCat[a.category] ?? 0) + Number(a.emitted_kg); });
    const pieData = (Object.keys(CATEGORY_META) as Category[])
      .map((k) => ({ name: CATEGORY_META[k].label, value: +(byCat[k] ?? 0).toFixed(2), color: CATEGORY_META[k].color }))
      .filter((d) => d.value > 0);

    const days: { label: string; emitted: number; saved: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const key = d.toDateString();
      const dayActs = activities.filter((a) => new Date(a.created_at).toDateString() === key);
      days.push({
        label: d.toLocaleDateString(undefined, { weekday: "short" }),
        emitted: +dayActs.reduce((s, a) => s + Number(a.emitted_kg), 0).toFixed(2),
        saved: +dayActs.reduce((s, a) => s + Number(a.saved_kg), 0).toFixed(2),
      });
    }
    return { todayEmitted, lifetimeSaved, pieData, weekData: days };
  }, [activities, lifetimeSavedBonus]);

  // Driving assumption for what-if: 10 miles/day baseline if no data
  const dailyDriveKg = useMemo(() => {
    const last7 = activities.filter((a) => a.category === "transport");
    const total = last7.reduce((s, a) => s + Number(a.emitted_kg), 0);
    return total > 0 ? total / 7 : 4; // ~10 mi * 0.4
  }, [activities]);
  const annualSavedTons = ((dailyDriveKg * (reducePct / 100)) * 365 / 1000).toFixed(2);

  return (
    <div className="space-y-6">
      {/* Hero counters */}
      <div className="grid md:grid-cols-2 gap-4">
        <StatCard
          icon={<TrendingUp className="size-5" />}
          label="Today's Carbon Footprint"
          value={todayEmitted.toFixed(2)}
          unit="kg CO₂"
          accent="emit"
          sub="Emitted today"
        />
        <StatCard
          icon={<Leaf className="size-5" />}
          label="Lifetime Carbon Saved"
          value={lifetimeSaved.toFixed(2)}
          unit="kg CO₂"
          accent="eco"
          sub="Total impact prevented"
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        {/* Pie */}
        <div className="glass rounded-3xl p-6 lg:col-span-1">
          <h3 className="font-semibold mb-1">Today's Breakdown</h3>
          <p className="text-xs text-muted-foreground mb-4">Emissions by category</p>
          <div className="h-56">
            {pieData.length === 0 ? (
              <EmptyChart msg="No emissions logged today" />
            ) : (
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                    {pieData.map((e, i) => <Cell key={i} fill={e.color} stroke="none" />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => `${v} kg`} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="flex flex-wrap gap-2 mt-2">
            {pieData.map((d) => (
              <span key={d.name} className="text-xs px-2 py-1 rounded-full bg-surface-2 inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full" style={{ background: d.color }} /> {d.name}
              </span>
            ))}
          </div>
        </div>

        {/* Week chart */}
        <div className="glass rounded-3xl p-6 lg:col-span-2">
          <h3 className="font-semibold mb-1">7-Day Carbon Trends</h3>
          <p className="text-xs text-muted-foreground mb-4">Emitted vs. Saved</p>
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={weekData}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.32 0.025 250)" />
                <XAxis dataKey="label" stroke="oklch(0.7 0.02 250)" fontSize={12} />
                <YAxis stroke="oklch(0.7 0.02 250)" fontSize={12} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="emitted" fill="var(--emit)" radius={[6, 6, 0, 0]} name="Emitted (kg)" />
                <Bar dataKey="saved" fill="var(--eco)" radius={[6, 6, 0, 0]} name="Saved (kg)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* What-If */}
      <div className="glass rounded-3xl p-6 relative overflow-hidden">
        <div className="absolute -top-20 -right-20 size-64 rounded-full gradient-eco opacity-10 blur-3xl" />
        <div className="flex items-center gap-2 mb-1">
          <Sparkles className="size-5 text-eco" />
          <h3 className="font-semibold">What-If Impact Simulator</h3>
        </div>
        <p className="text-xs text-muted-foreground mb-4">
          See your hypothetical annual impact from changing one habit.
        </p>
        <div className="grid md:grid-cols-2 gap-6 items-center">
          <div>
            <label className="text-sm text-muted-foreground">
              Reduce driving by <span className="text-foreground font-bold">{reducePct}%</span>
            </label>
            <input
              type="range" min={0} max={100} step={5} value={reducePct}
              onChange={(e) => setReducePct(Number(e.target.value))}
              className="w-full mt-3 accent-[var(--eco)]"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>0%</span><span>50%</span><span>100%</span>
            </div>
          </div>
          <div className="text-center md:text-right">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">You'd save</div>
            <div className="text-5xl font-bold gradient-eco bg-clip-text text-transparent mt-1">
              {annualSavedTons}t
            </div>
            <div className="text-sm text-muted-foreground">CO₂ per year 🌳</div>
          </div>
        </div>
      </div>
    </div>
  );
}

const tooltipStyle = {
  background: "oklch(0.22 0.022 250)",
  border: "1px solid oklch(0.32 0.025 250)",
  borderRadius: 12,
  color: "white",
  fontSize: 12,
};

function StatCard({ icon, label, value, unit, accent, sub }: {
  icon: React.ReactNode; label: string; value: string; unit: string; accent: "eco" | "emit"; sub: string;
}) {
  return (
    <div className="glass rounded-3xl p-6 relative overflow-hidden">
      <div className={`absolute -top-16 -right-16 size-48 rounded-full opacity-20 blur-2xl ${accent === "eco" ? "bg-[var(--eco)]" : "bg-[var(--emit)]"}`} />
      <div className="flex items-center gap-2 text-muted-foreground text-sm">
        <span className={accent === "eco" ? "text-eco" : "text-emit"}>{icon}</span>
        {label}
      </div>
      <div className="mt-4 flex items-baseline gap-2">
        <span className={`text-5xl font-bold tracking-tight bg-clip-text text-transparent ${accent === "eco" ? "gradient-eco" : "gradient-emit"}`}>
          {value}
        </span>
        <span className="text-muted-foreground">{unit}</span>
      </div>
      <div className="text-xs text-muted-foreground mt-2">{sub}</div>
    </div>
  );
}

function EmptyChart({ msg }: { msg: string }) {
  return (
    <div className="h-full grid place-items-center text-sm text-muted-foreground">
      <div className="text-center">
        <TrendingDown className="size-8 mx-auto mb-2 opacity-50" />
        {msg}
      </div>
    </div>
  );
}
