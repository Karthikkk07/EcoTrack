import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Leaf, LayoutDashboard, PlusCircle, Trophy, UserCircle, Loader2 } from "lucide-react";
import { Toaster } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { useEcoData } from "@/hooks/use-eco-data";
import { AuthGate } from "@/components/AuthGate";
import { DashboardView } from "@/components/DashboardView";
import { LogActivityView } from "@/components/LogActivityView";
import { QuestsView } from "@/components/QuestsView";
import { ProfileView } from "@/components/ProfileView";

export const Route = createFileRoute("/")({
  component: Index,
});

type View = "dashboard" | "log" | "quests" | "profile";

function Index() {
  const { user, loading } = useAuth();
  const [view, setView] = useState<View>("dashboard");

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center">
        <Loader2 className="size-6 animate-spin text-eco" />
      </div>
    );
  }

  return (
    <>
      <Toaster theme="dark" position="top-right" richColors />
      {!user ? <AuthGate /> : <AppShell userId={user.id} email={user.email ?? ""} view={view} setView={setView} />}
    </>
  );
}

function AppShell({ userId, email, view, setView }: { userId: string; email: string; view: View; setView: (v: View) => void }) {
  const { profile, activities, quests, refetchAll } = useEcoData(userId);

  const nav = [
    { id: "dashboard" as const, label: "Dashboard", icon: LayoutDashboard },
    { id: "log" as const, label: "Log Activity", icon: PlusCircle },
    { id: "quests" as const, label: "Quests", icon: Trophy },
    { id: "profile" as const, label: "Profile", icon: UserCircle },
  ];

  const ecoPoints = profile.data?.eco_points ?? 0;
  const streak = profile.data?.current_streak ?? 0;
  const completedToday = (quests.data ?? []).map((q) => q.quest_id);
  const questSavedBonus = (quests.data ?? []).reduce((s, q) => s + Number(q.saved_kg), 0);

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="md:w-64 md:min-h-screen p-4 md:p-6 border-b md:border-b-0 md:border-r border-border/50">
        <div className="flex items-center gap-3 mb-8">
          <div className="size-10 rounded-xl gradient-eco grid place-items-center glow-eco">
            <Leaf className="size-5 text-primary-foreground" />
          </div>
          <div>
            <div className="font-bold tracking-tight">EcoTrack</div>
            <div className="text-xs text-muted-foreground -mt-0.5">{streak}🔥 · {ecoPoints} pts</div>
          </div>
        </div>

        <nav className="flex md:flex-col gap-1 overflow-x-auto">
          {nav.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setView(id)}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition ${
                view === id ? "bg-primary/15 text-eco" : "text-muted-foreground hover:text-foreground hover:bg-surface-2"
              }`}>
              <Icon className="size-4" /> {label}
            </button>
          ))}
        </nav>
      </aside>

      {/* Main */}
      <main className="flex-1 p-4 md:p-8 max-w-7xl">
        <header className="mb-6">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
            {view === "dashboard" && "Dashboard"}
            {view === "log" && "Log Activity"}
            {view === "quests" && "Quests & Streaks"}
            {view === "profile" && "Profile"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {view === "dashboard" && "Your real-time carbon overview."}
            {view === "log" && "Track today's footprint."}
            {view === "quests" && "Complete quests, build streaks, earn EcoPoints."}
            {view === "profile" && "Manage your account and data."}
          </p>
        </header>

        {(activities.isLoading || profile.isLoading) ? (
          <div className="grid place-items-center py-20"><Loader2 className="size-6 animate-spin text-eco" /></div>
        ) : (
          <>
            {view === "dashboard" && (
              <DashboardView activities={activities.data ?? []} lifetimeSavedBonus={questSavedBonus} />
            )}
            {view === "log" && <LogActivityView userId={userId} onLogged={refetchAll} />}
            {view === "quests" && (
              <QuestsView
                userId={userId} ecoPoints={ecoPoints} streak={streak}
                completedToday={completedToday} onCompleted={refetchAll}
              />
            )}
            {view === "profile" && <ProfileView userId={userId} email={email} onReset={refetchAll} />}
          </>
        )}
      </main>
    </div>
  );
}
