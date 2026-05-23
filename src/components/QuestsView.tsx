import { Flame, Trophy, Check, Salad, Smartphone, Bike, Loader2 } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { QUESTS } from "@/lib/eco";
import { toast } from "sonner";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = { Salad, Smartphone, Bike };

export function QuestsView({
  userId, ecoPoints, streak, completedToday, onCompleted,
}: {
  userId: string; ecoPoints: number; streak: number;
  completedToday: string[]; onCompleted: () => void;
}) {
  const [loading, setLoading] = useState<string | null>(null);

  const complete = async (q: (typeof QUESTS)[number]) => {
    setLoading(q.id);
    const { error: insErr } = await supabase.from("quest_completions").insert({
      user_id: userId, quest_id: q.id, points: q.points, saved_kg: q.saved,
    });
    if (insErr) { setLoading(null); toast.error(insErr.message); return; }

    // log saved activity for dashboard impact
    await supabase.from("activities").insert({
      user_id: userId, category: q.id === "human" ? "transport" : q.id === "detox" ? "digital" : "diet",
      emitted_kg: 0, saved_kg: q.saved, details: { quest: q.id },
    });

    // bump points + streak
    const today = new Date().toISOString().slice(0, 10);
    const { data: prof } = await supabase.from("profiles").select("eco_points,current_streak,last_activity_date").eq("id", userId).single();
    const last = prof?.last_activity_date ?? null;
    const y = new Date(); y.setDate(y.getDate() - 1);
    const yesterday = y.toISOString().slice(0, 10);
    let nextStreak = prof?.current_streak ?? 0;
    if (last === today) nextStreak = prof?.current_streak ?? 1;
    else if (last === yesterday) nextStreak = (prof?.current_streak ?? 0) + 1;
    else nextStreak = 1;

    await supabase.from("profiles").update({
      eco_points: (prof?.eco_points ?? 0) + q.points,
      current_streak: nextStreak, last_activity_date: today,
    }).eq("id", userId);

    setLoading(null);
    toast.success(`+${q.points} EcoPoints · ${q.saved}kg saved 🌱`);
    onCompleted();
  };

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 gap-4">
        <div className="glass rounded-3xl p-6 relative overflow-hidden">
          <div className="absolute -top-10 -right-10 size-32 rounded-full bg-[var(--amber)] opacity-20 blur-2xl" />
          <div className="flex items-center gap-2 text-muted-foreground text-sm"><Trophy className="size-4 text-[var(--amber)]" /> EcoPoints</div>
          <div className="text-5xl font-bold mt-2 text-[var(--amber)]">{ecoPoints}</div>
          <div className="text-xs text-muted-foreground mt-1">Earned from quests</div>
        </div>
        <div className="glass rounded-3xl p-6 relative overflow-hidden">
          <div className="absolute -top-10 -right-10 size-32 rounded-full bg-[var(--emit)] opacity-20 blur-2xl" />
          <div className="flex items-center gap-2 text-muted-foreground text-sm"><Flame className="size-4 text-emit" /> Daily Streak</div>
          <div className="text-5xl font-bold mt-2 text-emit">{streak} <span className="text-base text-muted-foreground font-normal">days</span></div>
          <div className="text-xs text-muted-foreground mt-1">Keep it burning!</div>
        </div>
      </div>

      <div>
        <h3 className="font-semibold mb-1">Today's Sustainability Quests</h3>
        <p className="text-sm text-muted-foreground mb-4">Complete to earn points and save CO₂.</p>
        <div className="grid md:grid-cols-3 gap-4">
          {QUESTS.map((q) => {
            const done = completedToday.includes(q.id);
            const Icon = ICONS[q.icon];
            return (
              <div key={q.id} className={`glass rounded-3xl p-5 transition ${done ? "ring-2 ring-primary/60" : ""}`}>
                <div className={`size-12 rounded-2xl grid place-items-center mb-3 ${done ? "gradient-eco" : "bg-surface-2"}`}>
                  {done ? <Check className="size-6 text-primary-foreground" /> : <Icon className="size-6 text-eco" />}
                </div>
                <div className="font-semibold">{q.title}</div>
                <div className="text-xs text-muted-foreground mt-1 mb-4">{q.desc}</div>
                <div className="flex gap-2 mb-4 text-xs">
                  <span className="px-2 py-1 rounded-full bg-[var(--amber)]/15 text-[var(--amber)]">+{q.points} pts</span>
                  <span className="px-2 py-1 rounded-full bg-eco/15 text-eco">−{q.saved}kg CO₂</span>
                </div>
                <button onClick={() => complete(q)} disabled={done || loading === q.id}
                  className={`w-full py-2.5 rounded-xl font-medium text-sm transition flex items-center justify-center gap-2 ${
                    done ? "bg-primary/20 text-eco cursor-default" : "gradient-eco text-primary-foreground hover:opacity-95"
                  }`}>
                  {loading === q.id ? <Loader2 className="size-4 animate-spin" /> : done ? <><Check className="size-4" /> Completed</> : "Complete Quest"}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
