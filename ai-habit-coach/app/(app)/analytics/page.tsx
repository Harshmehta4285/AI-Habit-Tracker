import { format, subDays } from "date-fns";
import { createClient } from "@/lib/supabase/server";
import { CategoryDistributionChart } from "@/components/dashboard/category-distribution-chart";
import { MoodTrendChart } from "@/components/dashboard/mood-trend-chart";

export default async function AnalyticsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: habits } = await supabase
    .from("habits")
    .select("category")
    .eq("user_id", user!.id)
    .eq("is_deleted", false);

  const categoryCounts = (habits ?? []).reduce<Record<string, number>>((acc, h) => {
    acc[h.category] = (acc[h.category] ?? 0) + 1;
    return acc;
  }, {});
  const categoryData = Object.entries(categoryCounts).map(([name, value]) => ({ name, value }));

  const fourteenDaysAgo = format(subDays(new Date(), 13), "yyyy-MM-dd");
  const { data: moods } = await supabase
    .from("mood_entries")
    .select("logged_on, score")
    .eq("user_id", user!.id)
    .eq("is_deleted", false)
    .gte("logged_on", fourteenDaysAgo);

  const moodData = Array.from({ length: 14 }).map((_, i) => {
    const date = subDays(new Date(), 13 - i);
    const iso = format(date, "yyyy-MM-dd");
    const entry = (moods ?? []).find((m) => m.logged_on === iso);
    return { day: format(date, "MMM d"), score: entry ? entry.score : null };
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Analytics</h1>
        <p className="text-sm text-muted-foreground">Trends across your habits and mood.</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <MoodTrendChart data={moodData} />
        <CategoryDistributionChart data={categoryData} />
      </div>
    </div>
  );
}
