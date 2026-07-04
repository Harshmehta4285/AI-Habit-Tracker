"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { LayoutDashboard, ListChecks, MessageCircle, BarChart3, Trash2, Settings, Plus, Search } from "lucide-react";
import { useUIStore } from "@/store/ui-store";
import { cn } from "@/lib/utils/cn";

interface Command {
  id: string;
  label: string;
  group: "Navigate" | "Create";
  icon: React.ElementType;
  action: (router: ReturnType<typeof useRouter>, ui: ReturnType<typeof useUIStore.getState>) => void;
}

const COMMANDS: Command[] = [
  { id: "nav-dashboard", label: "Go to Dashboard", group: "Navigate", icon: LayoutDashboard, action: (r) => r.push("/dashboard") },
  { id: "nav-habits", label: "Go to My Habits", group: "Navigate", icon: ListChecks, action: (r) => r.push("/habits") },
  { id: "nav-coach", label: "Open AI Coach", group: "Navigate", icon: MessageCircle, action: (r) => r.push("/ai-coach") },
  { id: "nav-analytics", label: "Go to Analytics", group: "Navigate", icon: BarChart3, action: (r) => r.push("/analytics") },
  { id: "nav-trash", label: "Go to Trash", group: "Navigate", icon: Trash2, action: (r) => r.push("/trash") },
  { id: "nav-settings", label: "Go to Settings", group: "Navigate", icon: Settings, action: (r) => r.push("/settings") },
  {
    id: "create-habit",
    label: "Create new habit",
    group: "Create",
    icon: Plus,
    action: (r, ui) => {
      r.push("/habits");
      ui.setCreateHabitOpen(true);
    },
  },
];

export function CommandPalette() {
  const open = useUIStore((s) => s.commandPaletteOpen);
  const setOpen = useUIStore((s) => s.setCommandPaletteOpen);
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [activeIndex, setActiveIndex] = React.useState(0);

  const filtered = COMMANDS.filter((c) => c.label.toLowerCase().includes(query.toLowerCase()));

  React.useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!open);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, setOpen]);

  React.useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  function runCommand(cmd: Command) {
    cmd.action(router, useUIStore.getState());
    setOpen(false);
    setQuery("");
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" />
        <DialogPrimitive.Content
          className="fixed left-1/2 top-[20%] z-50 w-full max-w-lg -translate-x-1/2 overflow-hidden rounded-xl border border-border bg-card shadow-lg"
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActiveIndex((i) => Math.min(i + 1, filtered.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActiveIndex((i) => Math.max(i - 1, 0));
            } else if (e.key === "Enter" && filtered[activeIndex]) {
              runCommand(filtered[activeIndex]);
            }
          }}
        >
          <DialogPrimitive.Title className="sr-only">Command palette</DialogPrimitive.Title>
          <div className="flex items-center gap-2 border-b border-border px-4 py-3">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search pages, create a habit…"
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            <kbd className="rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">ESC</kbd>
          </div>
          <div className="max-h-80 overflow-y-auto p-2">
            {filtered.length === 0 && (
              <p className="px-3 py-6 text-center text-sm text-muted-foreground">No matching commands.</p>
            )}
            {filtered.map((cmd, i) => (
              <button
                key={cmd.id}
                onClick={() => runCommand(cmd)}
                onMouseEnter={() => setActiveIndex(i)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm",
                  i === activeIndex ? "bg-accent text-accent-foreground" : "hover:bg-accent/50"
                )}
              >
                <cmd.icon className="h-4 w-4" />
                {cmd.label}
              </button>
            ))}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
