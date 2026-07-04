"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { habitFormSchema } from "@/lib/validations/habit";
import { computeStreaks } from "@/lib/utils/streak";

export type ActionResult<T = null> = { data: T | null; error: string | null };

export async function createHabitAction(formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { data: null, error: "Not authenticated" };

  const parsed = habitFormSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description") || undefined,
    category: formData.get("category") || "general",
    frequency: formData.get("frequency") || "daily",
    target_days_per_week: formData.get("target_days_per_week") || 7,
    reminder_time: formData.get("reminder_time") || undefined,
    color: formData.get("color") || "#6366f1",
  });
  if (!parsed.success) {
    return { data: null, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { error } = await supabase.from("habits").insert({
    user_id: user.id,
    title: parsed.data.title,
    description: parsed.data.description || null,
    category: parsed.data.category,
    frequency: parsed.data.frequency,
    target_days_per_week: parsed.data.target_days_per_week,
    reminder_time: parsed.data.reminder_time || null,
    color: parsed.data.color,
  });
  if (error) return { data: null, error: error.message };

  await supabase.rpc("log_activity", {
    p_action: "habit.created",
    p_entity_type: "habit",
    p_entity_id: undefined as unknown as string,
    p_metadata: { title: parsed.data.title },
  });

  revalidatePath("/habits");
  revalidatePath("/dashboard");
  return { data: null, error: null };
}

export async function updateHabitAction(habitId: string, formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const parsed = habitFormSchema.partial().safeParse({
    title: formData.get("title") || undefined,
    description: formData.get("description") || undefined,
    category: formData.get("category") || undefined,
    frequency: formData.get("frequency") || undefined,
    target_days_per_week: formData.get("target_days_per_week") || undefined,
    reminder_time: formData.get("reminder_time") || undefined,
    color: formData.get("color") || undefined,
  });
  if (!parsed.success) {
    return { data: null, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { error } = await supabase.from("habits").update(parsed.data).eq("id", habitId);
  if (error) return { data: null, error: error.message };

  await supabase.rpc("log_activity", {
    p_action: "habit.updated",
    p_entity_type: "habit",
    p_entity_id: habitId,
    p_metadata: parsed.data as Record<string, unknown>,
  });

  revalidatePath("/habits");
  revalidatePath(`/habits/${habitId}`);
  return { data: null, error: null };
}

/** Soft delete: moves the habit to Trash instead of removing it. */
export async function softDeleteHabitAction(habitId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { data: null, error: "Not authenticated" };

  const { error } = await supabase
    .from("habits")
    .update({ is_deleted: true, deleted_at: new Date().toISOString(), deleted_by: user.id })
    .eq("id", habitId);
  if (error) return { data: null, error: error.message };

  await supabase.rpc("log_activity", {
    p_action: "habit.trashed",
    p_entity_type: "habit",
    p_entity_id: habitId,
  });

  revalidatePath("/habits");
  revalidatePath("/trash");
  revalidatePath("/dashboard");
  return { data: null, error: null };
}

export async function restoreHabitAction(habitId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("habits")
    .update({ is_deleted: false, deleted_at: null, deleted_by: null })
    .eq("id", habitId);
  if (error) return { data: null, error: error.message };

  await supabase.rpc("log_activity", {
    p_action: "habit.restored",
    p_entity_type: "habit",
    p_entity_id: habitId,
  });

  revalidatePath("/habits");
  revalidatePath("/trash");
  revalidatePath("/dashboard");
  return { data: null, error: null };
}

export async function permanentlyDeleteHabitAction(habitId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("habits").delete().eq("id", habitId);
  if (error) return { data: null, error: error.message };

  revalidatePath("/trash");
  return { data: null, error: null };
}

/** Toggle today's check-in for a habit and recompute streaks. */
export async function toggleHabitCheckInAction(habitId: string, dateISO: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { data: null, error: "Not authenticated" };

  const { data: existing } = await supabase
    .from("habit_logs")
    .select("id")
    .eq("habit_id", habitId)
    .eq("completed_on", dateISO)
    .eq("is_deleted", false)
    .maybeSingle();

  if (existing) {
    await supabase.from("habit_logs").delete().eq("id", existing.id);
  } else {
    const { error: insertError } = await supabase
      .from("habit_logs")
      .insert({ habit_id: habitId, user_id: user.id, completed_on: dateISO });
    if (insertError) return { data: null, error: insertError.message };
  }

  // Recompute streaks from the full log history.
  const { data: logs } = await supabase
    .from("habit_logs")
    .select("completed_on")
    .eq("habit_id", habitId)
    .eq("is_deleted", false)
    .order("completed_on", { ascending: false });

  const { currentStreak, longestStreak } = computeStreaks((logs ?? []).map((l) => l.completed_on));

  await supabase
    .from("habits")
    .update({ current_streak: currentStreak, longest_streak: longestStreak })
    .eq("id", habitId);

  await supabase.rpc("log_activity", {
    p_action: existing ? "habit.checkin_removed" : "habit.checkin_added",
    p_entity_type: "habit",
    p_entity_id: habitId,
    p_metadata: { date: dateISO },
  });

  revalidatePath("/habits");
  revalidatePath("/dashboard");
  return { data: null, error: null };
}
