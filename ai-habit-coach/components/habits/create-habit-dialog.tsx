"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { habitFormSchema, type HabitFormValues } from "@/lib/validations/habit";
import { createHabitAction } from "@/lib/actions/habits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus } from "lucide-react";
import { useUIStore } from "@/store/ui-store";

const CATEGORIES = ["general", "health", "fitness", "mindfulness", "productivity", "learning", "finance"];
const COLORS = ["#6366f1", "#22c55e", "#f97316", "#ec4899", "#06b6d4", "#eab308"];

export function CreateHabitDialog() {
  const open = useUIStore((s) => s.createHabitOpen);
  const setOpen = useUIStore((s) => s.setCreateHabitOpen);
  const queryClient = useQueryClient();
  const [isPending, startTransition] = React.useTransition();
  const [selectedColor, setSelectedColor] = React.useState(COLORS[0]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<HabitFormValues>({
    resolver: zodResolver(habitFormSchema),
    defaultValues: {
      category: "general",
      frequency: "daily",
      target_days_per_week: 7,
      color: COLORS[0],
    },
  });

  const onSubmit = (values: HabitFormValues) => {
    const fd = new FormData();
    Object.entries({ ...values, color: selectedColor }).forEach(([k, v]) => {
      if (v !== undefined && v !== "") fd.set(k, String(v));
    });

    startTransition(async () => {
      const result = await createHabitAction(fd);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Habit created");
        reset();
        setOpen(false);
        queryClient.invalidateQueries({ queryKey: ["habits"] });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4" /> New habit
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create a habit</DialogTitle>
          <DialogDescription>Small and specific beats big and vague.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" placeholder="e.g. Read for 20 minutes" {...register("title")} />
            {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <select
              id="category"
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              {...register("category")}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c[0].toUpperCase() + c.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="frequency">Frequency</Label>
              <select
                id="frequency"
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                {...register("frequency")}
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="custom">Custom</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="reminder_time">Reminder</Label>
              <Input id="reminder_time" type="time" {...register("reminder_time")} />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Color</Label>
            <div className="flex gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setSelectedColor(c)}
                  className="h-7 w-7 rounded-full ring-offset-2 ring-offset-card transition-shadow"
                  style={{ backgroundColor: c, boxShadow: selectedColor === c ? `0 0 0 2px ${c}` : undefined }}
                  aria-label={`Choose color ${c}`}
                />
              ))}
            </div>
          </div>

          <Button type="submit" className="w-full" loading={isPending}>
            Create habit
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
