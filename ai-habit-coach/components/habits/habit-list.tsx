"use client";

import { useMemo } from "react";
import { useHabits, useTodayLogs } from "@/lib/hooks/use-habits";
import { HabitCard } from "@/components/habits/habit-card";
import { CreateHabitDialog } from "@/components/habits/create-habit-dialog";
import { HabitListSkeleton } from "@/components/habits/habit-list-skeleton";
import { EmptyState } from "@/components/habits/empty-state";

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function HabitList() {
  const { data: habits, isLoading } = useHabits(false);
  const habitIds = useMemo(() => (habits ?? []).map((h) => h.id), [habits]);
  const { data: checkedToday } = useTodayLogs(habitIds, todayISO());

  if (isLoading) return <HabitListSkeleton />;

  if (!habits || habits.length === 0) {
    return <EmptyState />;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold">Today</h2>
        <CreateHabitDialog />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {habits.map((habit) => (
          <HabitCard
            key={habit.id}
            habit={habit}
            isCheckedToday={checkedToday?.has(habit.id) ?? false}
            todayISO={todayISO()}
          />
        ))}
      </div>
    </div>
  );
}
