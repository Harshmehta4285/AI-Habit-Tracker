import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/layout/sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { CommandPalette } from "@/components/layout/command-palette";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .single();

  return (
    <div className="flex min-h-screen">
      <CommandPalette />
      <Sidebar />
      <div className="flex flex-1 flex-col">
        <AppHeader displayName={profile?.display_name ?? null} email={user.email ?? null} />
        <main className="flex-1 overflow-y-auto bg-secondary/20 p-6">{children}</main>
      </div>
    </div>
  );
}
