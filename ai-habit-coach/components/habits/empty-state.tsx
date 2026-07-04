import { Sparkles } from "lucide-react";
import { CreateHabitDialog } from "@/components/habits/create-habit-dialog";

export function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-16 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Sparkles className="h-6 w-6" />
      </div>
      <h3 className="font-display text-lg font-semibold">No habits yet</h3>
      <p className="mt-1 max-w-xs text-sm text-muted-foreground">
        Add your first habit and check in whenever you complete it.
      </p>
      <div className="mt-6">
        <CreateHabitDialog />
      </div>
    </div>
  );
}
