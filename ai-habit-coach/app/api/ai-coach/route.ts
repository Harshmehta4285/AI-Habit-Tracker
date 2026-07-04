import OpenAI from "openai";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { messages, conversationId } = (await req.json()) as {
    messages: { role: "user" | "assistant"; content: string }[];
    conversationId: string;
  };

  // Ground the coach in the user's actual habit data.
  const { data: habits } = await supabase
    .from("habits")
    .select("title, category, current_streak, longest_streak, status")
    .eq("user_id", user.id)
    .eq("is_deleted", false);

  const { data: recentMood } = await supabase
    .from("mood_entries")
    .select("score, logged_on")
    .eq("user_id", user.id)
    .eq("is_deleted", false)
    .order("logged_on", { ascending: false })
    .limit(7);

  const systemPrompt = `You are an encouraging, practical AI habit coach inside the "AI Habit Coach" app.
You have access to the user's real habit data below. Use it to give specific, grounded advice —
reference actual habit names and streaks rather than speaking generically. Keep responses concise
(3-6 sentences unless asked for a detailed plan). Be warm but not saccharine; be honest when a
pattern looks unsustainable.

User's current habits:
${JSON.stringify(habits ?? [], null, 2)}

Recent mood scores (1-5 scale, most recent first):
${JSON.stringify(recentMood ?? [], null, 2)}`;

  const last = messages[messages.length - 1];

  const stream = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    stream: true,
    messages: [{ role: "system", content: systemPrompt }, ...messages],
  });

  // Persist the user's message immediately (fire and forget is fine here; await for correctness).
  if (last?.role === "user") {
    await supabase.from("ai_messages").insert({
      conversation_id: conversationId,
      user_id: user.id,
      role: "user",
      content: last.content,
    });
  }

  let fullResponse = "";
  const encoder = new TextEncoder();

  const readable = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of stream) {
          const token = chunk.choices[0]?.delta?.content ?? "";
          if (token) {
            fullResponse += token;
            controller.enqueue(encoder.encode(token));
          }
        }
      } finally {
        controller.close();
        if (fullResponse) {
          await supabase.from("ai_messages").insert({
            conversation_id: conversationId,
            user_id: user.id,
            role: "assistant",
            content: fullResponse,
          });
          await supabase
            .from("ai_conversations")
            .update({ updated_at: new Date().toISOString() })
            .eq("id", conversationId);
        }
      }
    },
  });

  return new Response(readable, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
