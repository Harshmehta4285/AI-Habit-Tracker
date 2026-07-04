"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { RotateCcw, Trash2 } from "lucide-react";
import { useHabits } from "@/lib/hooks/use-habits";
import { restoreHabitAction, permanentlyDeleteHabitAction } from "@/lib/actions/habits";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatDistanceToNow } from "date-fns";

export function TrashList() {
  const { data: habits, isLoading } = useHabits(true);
  const queryClient = useQueryClient();

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["habits"] });

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Loading trash…</p>;
  }

  if (!habits || habits.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border py-16 text-center text-sm text-muted-foreground">
        Trash is empty.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {habits.map((habit) => (
        <Card key={habit.id} className="flex items-center justify-between gap-4 p-4">
          <div className="min-w-0">
            <p className="truncate font-medium">{habit.title}</p>
            <p className="text-xs text-muted-foreground">
              Deleted {habit.deleted_at ? formatDistanceToNow(new Date(habit.deleted_at), { addSuffix: true }) : "recently"}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await restoreHabitAction(habit.id);
                toast.success("Habit restored");
                invalidate();
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Restore
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={async () => {
                if (!confirm(`Permanently delete "${habit.title}"? This can't be undone.`)) return;
                await permanentlyDeleteHabitAction(habit.id);
                toast.success("Permanently deleted");
                invalidate();
              }}
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete forever
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
}
