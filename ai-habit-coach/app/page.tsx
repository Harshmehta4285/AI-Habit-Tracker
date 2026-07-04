import Link from "next/link";
import { ArrowRight, Flame, MessageCircle, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <span className="font-display text-lg font-semibold tracking-tight">
            AI Habit Coach
          </span>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" asChild>
              <Link href="/login">Log in</Link>
            </Button>
            <Button asChild>
              <Link href="/signup">Get started</Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-6 py-24 text-center">
          <p className="mb-4 text-sm font-medium uppercase tracking-widest text-primary">
            Streak 1 of your best year
          </p>
          <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-6xl">
            A coach that notices when
            <br className="hidden sm:block" /> you're about to quit.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
            Track habits, log your mood, and talk to an AI coach that actually
            remembers your patterns — so day 47 doesn't feel like day 1.
          </p>
          <div className="mt-10 flex items-center justify-center gap-4">
            <Button size="lg" asChild>
              <Link href="/signup">
                Start free <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="#features">See how it works</Link>
            </Button>
          </div>
        </section>

        <section id="features" className="border-t border-border/60 bg-secondary/40">
          <div className="mx-auto grid max-w-6xl gap-8 px-6 py-20 sm:grid-cols-3">
            <Feature
              icon={<Flame className="h-5 w-5" />}
              title="Streaks that mean something"
              body="Every check-in updates your streak in real time, with a history that shows exactly where you slipped and recovered."
            />
            <Feature
              icon={<MessageCircle className="h-5 w-5" />}
              title="An AI coach with memory"
              body="Ask for a weekly review or just vent about a rough day — your coach has context on every habit and mood entry."
            />
            <Feature
              icon={<BarChart3 className="h-5 w-5" />}
              title="Analytics you'll actually read"
              body="Completion trends, mood correlation, and category breakdowns — not vanity charts."
            />
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60 py-10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 text-sm text-muted-foreground">
          <span>© {new Date().getFullYear()} AI Habit Coach</span>
          <div className="flex gap-6">
            <Link href="/login" className="hover:text-foreground">Log in</Link>
            <Link href="/signup" className="hover:text-foreground">Sign up</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Feature({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
        {icon}
      </div>
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{body}</p>
    </div>
  );
}
