import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { LogOut, Trash2, Mail, User as UserIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";

export function ProfileView({ userId, email, onReset }: { userId: string; email: string; onReset: () => void }) {
  const [resetting, setResetting] = useState(false);

  const logout = async () => { await supabase.auth.signOut(); };

  const reset = async () => {
    if (!confirm("Wipe all your activity & quest history? This cannot be undone.")) return;
    setResetting(true);
    await supabase.from("activities").delete().eq("user_id", userId);
    await supabase.from("quest_completions").delete().eq("user_id", userId);
    await supabase.from("profiles").update({ eco_points: 0, current_streak: 0, last_activity_date: null }).eq("id", userId);
    setResetting(false);
    toast.success("Account history reset");
    onReset();
  };

  return (
    <div className="glass rounded-3xl p-8 max-w-xl">
      <div className="flex items-center gap-4 mb-6">
        <div className="size-16 rounded-2xl gradient-eco grid place-items-center glow-eco">
          <UserIcon className="size-7 text-primary-foreground" />
        </div>
        <div>
          <div className="font-semibold text-lg">Your account</div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Mail className="size-3.5" /> {email}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <button onClick={logout}
          className="w-full flex items-center justify-between p-4 rounded-2xl bg-surface-2 border border-border hover:border-primary/50 transition">
          <span className="flex items-center gap-3"><LogOut className="size-4" /> Logout</span>
          <span className="text-xs text-muted-foreground">Sign out of EcoTrack</span>
        </button>

        <button onClick={reset} disabled={resetting}
          className="w-full flex items-center justify-between p-4 rounded-2xl bg-destructive/10 border border-destructive/30 text-destructive hover:bg-destructive/15 transition disabled:opacity-60">
          <span className="flex items-center gap-3">
            {resetting ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
            Reset account history
          </span>
          <span className="text-xs opacity-80">Purge all logs & points</span>
        </button>
      </div>
    </div>
  );
}
