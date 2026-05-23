import { useState } from "react";
import { Car, Utensils, Monitor, Home, Bike, Loader2, PlusCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { FACTORS } from "@/lib/eco";
import { toast } from "sonner";

export function LogActivityView({ userId, onLogged }: { userId: string; onLogged: () => void }) {
  const [tab, setTab] = useState<"transport" | "diet" | "digital" | "home">("transport");
  type Details = Record<string, string | number | boolean>;
  const [miles, setMiles] = useState(10);
  const [transitInstead, setTransitInstead] = useState(false);
  const [meatMeals, setMeatMeals] = useState(0);
  const [plantMeals, setPlantMeals] = useState(0);
  const [streamHours, setStreamHours] = useState(2);
  const [ecoMode, setEcoMode] = useState(false);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    let emitted = 0, saved = 0, details: Record<string, unknown> = {};
    if (tab === "transport") {
      if (transitInstead) {
        saved = miles * FACTORS.transitSavingPerMile;
        details = { miles, mode: "transit" };
      } else {
        emitted = miles * FACTORS.drivePerMile;
        details = { miles, mode: "drive" };
      }
    } else if (tab === "diet") {
      emitted = meatMeals * FACTORS.meatMeal;
      saved = plantMeals * FACTORS.plantSavingVsMeat;
      details = { meatMeals, plantMeals };
    } else if (tab === "digital") {
      emitted = streamHours * FACTORS.streamingPerHour;
      details = { streamHours };
    } else if (tab === "home") {
      if (ecoMode) saved = FACTORS.ecoModeSaving;
      details = { ecoMode };
    }

    if (emitted === 0 && saved === 0) {
      toast.error("Nothing to log yet — adjust the sliders or toggles.");
      setSaving(false); return;
    }

    const { error } = await supabase.from("activities").insert({
      user_id: userId, category: tab,
      emitted_kg: +emitted.toFixed(3), saved_kg: +saved.toFixed(3), details,
    });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success(`Logged ${emitted > 0 ? `+${emitted.toFixed(2)}kg emitted` : ""}${emitted && saved ? " · " : ""}${saved > 0 ? `−${saved.toFixed(2)}kg saved` : ""}`);
    onLogged();
  };

  const tabs = [
    { id: "transport" as const, label: "Transport", icon: Car },
    { id: "diet" as const, label: "Diet", icon: Utensils },
    { id: "digital" as const, label: "Digital", icon: Monitor },
    { id: "home" as const, label: "Home", icon: Home },
  ];

  return (
    <div className="glass rounded-3xl p-6 max-w-3xl">
      <h2 className="text-xl font-semibold mb-1">Log today's activity</h2>
      <p className="text-sm text-muted-foreground mb-6">Pick a category, set your values, hit log.</p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-8">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex flex-col items-center gap-2 p-4 rounded-2xl border transition ${
              tab === id ? "bg-primary text-primary-foreground border-transparent glow-eco" : "bg-surface-2 border-border hover:border-primary/50"
            }`}>
            <Icon className="size-5" />
            <span className="text-sm font-medium">{label}</span>
          </button>
        ))}
      </div>

      {tab === "transport" && (
        <div className="space-y-6">
          <SliderRow label="Miles driven today" value={miles} setValue={setMiles} max={200} unit="mi"
            hint={`= ${(miles * FACTORS.drivePerMile).toFixed(2)} kg CO₂`} />
          <ToggleRow label="Took transit or biked instead" desc="Saves vs. driving the same distance" value={transitInstead} setValue={setTransitInstead} icon={<Bike className="size-4" />} />
        </div>
      )}
      {tab === "diet" && (
        <div className="space-y-6">
          <CounterRow label="Meat-based meals" hint={`= ${(meatMeals * FACTORS.meatMeal).toFixed(2)} kg CO₂`} value={meatMeals} setValue={setMeatMeals} />
          <CounterRow label="Plant-based meals" hint={`saves ${(plantMeals * FACTORS.plantSavingVsMeat).toFixed(2)} kg CO₂`} value={plantMeals} setValue={setPlantMeals} variant="eco" />
        </div>
      )}
      {tab === "digital" && (
        <SliderRow label="Hours of HD streaming" value={streamHours} setValue={setStreamHours} max={12} step={0.5} unit="h"
          hint={`= ${(streamHours * FACTORS.streamingPerHour).toFixed(3)} kg CO₂`} />
      )}
      {tab === "home" && (
        <ToggleRow label="Eco-mode used today" desc="AC up, cold-water wash, lights off" value={ecoMode} setValue={setEcoMode} icon={<Home className="size-4" />} />
      )}

      <button onClick={submit} disabled={saving}
        className="mt-8 w-full py-3 rounded-xl gradient-eco text-primary-foreground font-semibold glow-eco hover:opacity-95 transition disabled:opacity-60 flex items-center justify-center gap-2">
        {saving ? <Loader2 className="size-4 animate-spin" /> : <PlusCircle className="size-4" />}
        Log entry
      </button>
    </div>
  );
}

function SliderRow({ label, value, setValue, max, step = 1, unit, hint }: any) {
  return (
    <div>
      <div className="flex justify-between mb-2">
        <label className="text-sm font-medium">{label}</label>
        <span className="text-sm text-muted-foreground">{value} {unit} · <span className="text-eco">{hint}</span></span>
      </div>
      <input type="range" min={0} max={max} step={step} value={value} onChange={(e) => setValue(Number(e.target.value))}
        className="w-full accent-[var(--eco)]" />
    </div>
  );
}

function ToggleRow({ label, desc, value, setValue, icon }: any) {
  return (
    <div className="flex items-center justify-between p-4 rounded-2xl bg-surface-2 border border-border">
      <div className="flex items-center gap-3">
        <div className="size-10 rounded-xl bg-primary/10 grid place-items-center text-eco">{icon}</div>
        <div>
          <div className="font-medium text-sm">{label}</div>
          <div className="text-xs text-muted-foreground">{desc}</div>
        </div>
      </div>
      <button onClick={() => setValue(!value)}
        className={`relative w-12 h-6 rounded-full transition ${value ? "bg-primary" : "bg-border"}`}>
        <span className={`absolute top-0.5 size-5 bg-white rounded-full transition ${value ? "left-6" : "left-0.5"}`} />
      </button>
    </div>
  );
}

function CounterRow({ label, hint, value, setValue, variant }: any) {
  return (
    <div className="flex items-center justify-between p-4 rounded-2xl bg-surface-2 border border-border">
      <div>
        <div className="font-medium text-sm">{label}</div>
        <div className={`text-xs ${variant === "eco" ? "text-eco" : "text-emit"}`}>{hint}</div>
      </div>
      <div className="flex items-center gap-3">
        <button onClick={() => setValue(Math.max(0, value - 1))} className="size-9 rounded-full bg-background border border-border hover:border-primary/50">−</button>
        <span className="w-8 text-center font-semibold">{value}</span>
        <button onClick={() => setValue(value + 1)} className="size-9 rounded-full bg-background border border-border hover:border-primary/50">+</button>
      </div>
    </div>
  );
}
