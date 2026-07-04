import { Flame, ListChecks, TrendingUp, CalendarCheck } from "lucide-react";
import { subDays, format } from "date-fns";
import { createClient } from "@/lib/supabase/server";
import { StatCard } from "@/components/dashboard/stat-card";
import { WeeklyCompletionChart } from "@/components/dashboard/weekly-completion-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: habits } = await supabase
    .from("habits")
    .select("*")
    .eq("is_deleted", false)
    .eq("user_id", user!.id);

  const sevenDaysAgo = format(subDays(new Date(), 6), "yyyy-MM-dd");
  const { data: logs } = await supabase
    .from("habit_logs")
    .select("completed_on")
    .eq("user_id", user!.id)
    .eq("is_deleted", false)
    .gte("completed_on", sevenDaysAgo);

  const activeHabits = habits ?? [];
  const totalStreakDays = activeHabits.reduce((sum, h) => sum + h.current_streak, 0);
  const longestStreak = activeHabits.reduce((max, h) => Math.max(max, h.longest_streak), 0);

  // Build last 7 days completion series.
  const chartData = Array.from({ length: 7 }).map((_, i) => {
    const date = subDays(new Date(), 6 - i);
    const iso = format(date, "yyyy-MM-dd");
    const completed = (logs ?? []).filter((l) => l.completed_on === iso).length;
    return { day: format(date, "EEE"), completed, total: activeHabits.length };
  });

  const todayISO = format(new Date(), "yyyy-MM-dd");
  const completedToday = (logs ?? []).filter((l) => l.completed_on === todayISO).length;
  const completionRate = activeHabits.length > 0 ? Math.round((completedToday / activeHabits.length) * 100) : 0;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Here's how the week is going.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Active habits" value={String(activeHabits.length)} icon={ListChecks} />
        <StatCard
          label="Today's completion"
          value={`${completionRate}%`}
          icon={CalendarCheck}
          accent="bg-emerald-500/10 text-emerald-600"
        />
        <StatCard
          label="Combined streak days"
          value={String(totalStreakDays)}
          icon={Flame}
          accent="bg-orange-500/10 text-orange-600"
        />
        <StatCard
          label="Longest streak"
          value={`${longestStreak}d`}
          icon={TrendingUp}
          accent="bg-blue-500/10 text-blue-600"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <WeeklyCompletionChart data={chartData} />
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top streaks</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {activeHabits.length === 0 && (
              <p className="text-sm text-muted-foreground">Create a habit to start tracking streaks.</p>
            )}
            {[...activeHabits]
              .sort((a, b) => b.current_streak - a.current_streak)
              .slice(0, 5)
              .map((h) => (
                <div key={h.id} className="flex items-center justify-between text-sm">
                  <span className="truncate">{h.title}</span>
                  <span className="flex items-center gap-1 font-medium text-orange-600">
                    <Flame className="h-3.5 w-3.5" /> {h.current_streak}
                  </span>
                </div>
              ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
