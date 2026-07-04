import { createClient } from "@/lib/supabase/server";
import { AiCoachChat } from "@/components/dashboard/ai-coach-chat";

export default async function AiCoachPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Find the most recent conversation, or create one.
  let { data: conversation } = await supabase
    .from("ai_conversations")
    .select("id")
    .eq("user_id", user!.id)
    .eq("is_deleted", false)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!conversation) {
    const { data: created } = await supabase
      .from("ai_conversations")
      .insert({ user_id: user!.id, title: "New conversation" })
      .select("id")
      .single();
    conversation = created;
  }

  const { data: messages } = await supabase
    .from("ai_messages")
    .select("role, content")
    .eq("conversation_id", conversation!.id)
    .order("created_at", { ascending: true });

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4">
        <h1 className="font-display text-2xl font-semibold">AI Coach</h1>
        <p className="text-sm text-muted-foreground">Grounded in your real habits and streaks.</p>
      </div>
      <AiCoachChat
        conversationId={conversation!.id}
        initialMessages={(messages ?? []).map((m) => ({ role: m.role as "user" | "assistant", content: m.content }))}
      />
    </div>
  );
}
