"use client";

import { Check, Flame, MoreVertical, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils/cn";
import type { Habit } from "@/lib/supabase/database.types";
import { useToggleCheckIn, useTrashHabit } from "@/lib/hooks/use-habits";

export function HabitCard({ habit, isCheckedToday, todayISO }: { habit: Habit; isCheckedToday: boolean; todayISO: string }) {
  const toggleCheckIn = useToggleCheckIn(todayISO);
  const trashHabit = useTrashHabit();

  return (
    <Card className="flex items-center gap-4 p-4">
      <button
        onClick={() => toggleCheckIn.mutate(habit.id)}
        aria-pressed={isCheckedToday}
        aria-label={isCheckedToday ? "Mark as not done today" : "Mark as done today"}
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
          isCheckedToday ? "border-transparent text-white" : "border-border text-transparent hover:border-primary"
        )}
        style={{ backgroundColor: isCheckedToday ? habit.color : "transparent" }}
      >
        <Check className="h-5 w-5" />
      </button>

      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{habit.title}</p>
        <div className="mt-0.5 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="capitalize">{habit.category}</span>
          <span className="flex items-center gap-1">
            <Flame className="h-3 w-3 text-orange-500" /> {habit.current_streak} day streak
          </span>
        </div>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Habit options">
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={() => trashHabit.mutate(habit.id)}
          >
            <Trash2 className="mr-2 h-4 w-4" /> Move to trash
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </Card>
  );
}
