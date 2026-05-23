import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useEcoData(userId: string | undefined) {
  const qc = useQueryClient();

  const profile = useQuery({
    queryKey: ["profile", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles").select("*").eq("id", userId!).maybeSingle();
      if (error) throw error;
      if (!data) {
        // fallback in case trigger lagged
        const ins = await supabase.from("profiles").insert({ id: userId! }).select().single();
        if (ins.error) throw ins.error;
        return ins.data;
      }
      return data;
    },
  });

  const activities = useQuery({
    queryKey: ["activities", userId],
    enabled: !!userId,
    queryFn: async () => {
      const since = new Date();
      since.setDate(since.getDate() - 30);
      const { data, error } = await supabase
        .from("activities").select("*")
        .eq("user_id", userId!)
        .gte("created_at", since.toISOString())
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const quests = useQuery({
    queryKey: ["quests", userId],
    enabled: !!userId,
    queryFn: async () => {
      const today = new Date().toISOString().slice(0, 10);
      const { data, error } = await supabase
        .from("quest_completions").select("*")
        .eq("user_id", userId!)
        .eq("completed_date", today);
      if (error) throw error;
      return data;
    },
  });

  const refetchAll = () => {
    qc.invalidateQueries({ queryKey: ["profile", userId] });
    qc.invalidateQueries({ queryKey: ["activities", userId] });
    qc.invalidateQueries({ queryKey: ["quests", userId] });
  };

  return { profile, activities, quests, refetchAll };
}
