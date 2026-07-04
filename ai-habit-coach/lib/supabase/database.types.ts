// NOTE: This file is hand-authored to match supabase/migrations/*.sql.
// Once you have a live Supabase project, regenerate with:
//   npm run db:types
// to keep it in perfect sync with the real schema.

export type AppRole =
  | "super_admin"
  | "admin"
  | "manager"
  | "coach"
  | "premium_user"
  | "free_user"
  | "guest";

export type HabitFrequency = "daily" | "weekly" | "custom";
export type HabitStatus = "active" | "paused" | "archived";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          avatar_url: string | null;
          role: AppRole;
          timezone: string;
          onboarded: boolean;
          created_at: string;
          updated_at: string;
          is_deleted: boolean;
          deleted_at: string | null;
          deleted_by: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["profiles"]["Row"]> & { id: string };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Row"]>;
      };
      habits: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          description: string | null;
          category: string;
          frequency: HabitFrequency;
          target_days_per_week: number;
          reminder_time: string | null;
          color: string;
          status: HabitStatus;
          current_streak: number;
          longest_streak: number;
          created_at: string;
          updated_at: string;
          is_deleted: boolean;
          deleted_at: string | null;
          deleted_by: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["habits"]["Row"]> & {
          user_id: string;
          title: string;
        };
        Update: Partial<Database["public"]["Tables"]["habits"]["Row"]>;
      };
      habit_logs: {
        Row: {
          id: string;
          habit_id: string;
          user_id: string;
          completed_on: string;
          note: string | null;
          created_at: string;
          is_deleted: boolean;
          deleted_at: string | null;
          deleted_by: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["habit_logs"]["Row"]> & {
          habit_id: string;
          user_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["habit_logs"]["Row"]>;
      };
      mood_entries: {
        Row: {
          id: string;
          user_id: string;
          logged_on: string;
          score: number;
          note: string | null;
          created_at: string;
          is_deleted: boolean;
          deleted_at: string | null;
          deleted_by: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["mood_entries"]["Row"]> & {
          user_id: string;
          score: number;
        };
        Update: Partial<Database["public"]["Tables"]["mood_entries"]["Row"]>;
      };
      journal_entries: {
        Row: {
          id: string;
          user_id: string;
          title: string | null;
          content: string;
          entry_date: string;
          created_at: string;
          updated_at: string;
          is_deleted: boolean;
          deleted_at: string | null;
          deleted_by: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["journal_entries"]["Row"]> & {
          user_id: string;
          content: string;
        };
        Update: Partial<Database["public"]["Tables"]["journal_entries"]["Row"]>;
      };
      ai_conversations: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          created_at: string;
          updated_at: string;
          is_deleted: boolean;
          deleted_at: string | null;
          deleted_by: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["ai_conversations"]["Row"]> & {
          user_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["ai_conversations"]["Row"]>;
      };
      ai_messages: {
        Row: {
          id: string;
          conversation_id: string;
          user_id: string;
          role: "user" | "assistant" | "system";
          content: string;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["ai_messages"]["Row"]> & {
          conversation_id: string;
          user_id: string;
          role: "user" | "assistant" | "system";
          content: string;
        };
        Update: Partial<Database["public"]["Tables"]["ai_messages"]["Row"]>;
      };
      activity_logs: {
        Row: {
          id: string;
          user_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          metadata: Record<string, unknown>;
          ip_address: string | null;
          user_agent: string | null;
          session_id: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["activity_logs"]["Row"]> & {
          action: string;
          entity_type: string;
        };
        Update: Partial<Database["public"]["Tables"]["activity_logs"]["Row"]>;
      };
      audit_logs: {
        Row: {
          id: string;
          entity_type: string;
          entity_id: string;
          field_name: string;
          previous_value: string | null;
          new_value: string | null;
          updated_by: string | null;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["audit_logs"]["Row"]> & {
          entity_type: string;
          entity_id: string;
          field_name: string;
        };
        Update: Partial<Database["public"]["Tables"]["audit_logs"]["Row"]>;
      };
    };
    Functions: {
      log_activity: {
        Args: {
          p_action: string;
          p_entity_type: string;
          p_entity_id: string;
          p_metadata?: Record<string, unknown>;
        };
        Returns: void;
      };
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
  };
}

export type Habit = Database["public"]["Tables"]["habits"]["Row"];
export type HabitLog = Database["public"]["Tables"]["habit_logs"]["Row"];
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type MoodEntry = Database["public"]["Tables"]["mood_entries"]["Row"];
export type JournalEntry = Database["public"]["Tables"]["journal_entries"]["Row"];
export type AiConversation = Database["public"]["Tables"]["ai_conversations"]["Row"];
export type AiMessage = Database["public"]["Tables"]["ai_messages"]["Row"];
