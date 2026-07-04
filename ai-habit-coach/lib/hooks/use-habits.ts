"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { toggleHabitCheckInAction, softDeleteHabitAction, restoreHabitAction } from "@/lib/actions/habits";
import type { Habit } from "@/lib/supabase/database.types";

const HABITS_KEY = ["habits"];

export function useHabits(includeDeleted = false) {
  return useQuery({
    queryKey: [...HABITS_KEY, { includeDeleted }],
    queryFn: async () => {
      const supabase = createClient();
      const query = supabase
        .from("habits")
        .select("*")
        .eq("is_deleted", includeDeleted)
        .order("created_at", { ascending: false });
      const { data, error } = await query;
      if (error) throw error;
      return data as Habit[];
    },
  });
}

export function useTodayLogs(habitIds: string[], dateISO: string) {
  return useQuery({
    queryKey: ["habit_logs", dateISO, habitIds],
    enabled: habitIds.length > 0,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("habit_logs")
        .select("habit_id")
        .eq("completed_on", dateISO)
        .eq("is_deleted", false)
        .in("habit_id", habitIds);
      if (error) throw error;
      return new Set((data ?? []).map((d) => d.habit_id));
    },
  });
}

export function useToggleCheckIn(dateISO: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (habitId: string) => toggleHabitCheckInAction(habitId, dateISO),
    onMutate: async (habitId: string) => {
      await queryClient.cancelQueries({ queryKey: ["habit_logs", dateISO] });
      const previous = queryClient.getQueryData<Set<string>>(["habit_logs", dateISO]);

      queryClient.setQueriesData<Set<string>>({ queryKey: ["habit_logs", dateISO] }, (old) => {
        const next = new Set(old ?? []);
        if (next.has(habitId)) next.delete(habitId);
        else next.add(habitId);
        return next;
      });

      return { previous };
    },
    onError: (_err, _habitId, context) => {
      if (context?.previous) {
        queryClient.setQueriesData({ queryKey: ["habit_logs", dateISO] }, context.previous);
      }
      toast.error("Couldn't save that check-in. Try again.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["habit_logs", dateISO] });
      queryClient.invalidateQueries({ queryKey: HABITS_KEY });
    },
  });
}

export function useTrashHabit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (habitId: string) => softDeleteHabitAction(habitId),
    onMutate: async (habitId: string) => {
      await queryClient.cancelQueries({ queryKey: HABITS_KEY });
      const previous = queryClient.getQueryData<Habit[]>([...HABITS_KEY, { includeDeleted: false }]);

      queryClient.setQueryData<Habit[]>(
        [...HABITS_KEY, { includeDeleted: false }],
        (old) => old?.filter((h) => h.id !== habitId) ?? []
      );

      return { previous };
    },
    onSuccess: (_data, habitId) => {
      toast("Habit moved to trash", {
        action: {
          label: "Undo",
          onClick: async () => {
            await restoreHabitAction(habitId);
            queryClient.invalidateQueries({ queryKey: HABITS_KEY });
          },
        },
        duration: 10000,
      });
    },
    onError: (_err, _habitId, context) => {
      if (context?.previous) {
        queryClient.setQueryData([...HABITS_KEY, { includeDeleted: false }], context.previous);
      }
      toast.error("Couldn't delete that habit.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: HABITS_KEY });
    },
  });
}
