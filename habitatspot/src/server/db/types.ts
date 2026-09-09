/**
 * Database types.
 *
 * The first part of this file is GENERATED from the live database with
 * `node scripts/db.mjs types` (Supabase CLI: `supabase gen types typescript`).
 * Do not hand-edit it: change the schema with a migration, push it, then
 * regenerate. The last part (the plain-English unions and the TableRow /
 * TableInsert / TableUpdate helpers) is hand-maintained and kept in step with
 * the check constraints in supabase/migrations.
 *
 * Last generated: 2026-09-09 from project qejonbtwlpnmlgwgdkyt (migrations 001, 002, 003).
 */
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      admin_config: {
        Row: {
          description: string | null
          key: string
          updated_at: string
          updated_by: string | null
          value: Json
        }
        Insert: {
          description?: string | null
          key: string
          updated_at?: string
          updated_by?: string | null
          value: Json
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          actor_type: string
          after: Json | null
          before: Json | null
          created_at: string
          id: string
          reason: string | null
          rule: string | null
          target_id: string
          target_type: string
        }
        Insert: {
          action: string
          actor_id?: string | null
          actor_type: string
          after?: Json | null
          before?: Json | null
          created_at?: string
          id?: string
          reason?: string | null
          rule?: string | null
          target_id: string
          target_type: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_type?: string
          after?: Json | null
          before?: Json | null
          created_at?: string
          id?: string
          reason?: string | null
          rule?: string | null
          target_id?: string
          target_type?: string
        }
        Relationships: []
      }
      consent: {
        Row: {
          account_id: string | null
          anonymous_key: string | null
          choices: Json
          created_at: string
          id: string
          ip_hash: string | null
          region_class: string
          version: string
        }
        Insert: {
          account_id?: string | null
          anonymous_key?: string | null
          choices?: Json
          created_at?: string
          id?: string
          ip_hash?: string | null
          region_class?: string
          version: string
        }
        Update: {
          account_id?: string | null
          anonymous_key?: string | null
          choices?: Json
          created_at?: string
          id?: string
          ip_hash?: string | null
          region_class?: string
          version?: string
        }
        Relationships: []
      }
      contact_message: {
        Row: {
          body: string
          created_at: string
          email: string
          id: string
          name: string
          region_class: string
          subject: string
          ticket_id: string | null
        }
        Insert: {
          body: string
          created_at?: string
          email: string
          id?: string
          name: string
          region_class?: string
          subject: string
          ticket_id?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          email?: string
          id?: string
          name?: string
          region_class?: string
          subject?: string
          ticket_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contact_message_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "ticket"
            referencedColumns: ["id"]
          },
        ]
      }
      data_request: {
        Row: {
          account_id: string
          completed_at: string | null
          created_at: string
          detail: Json | null
          download_path: string | null
          id: string
          kind: string
          status: string
        }
        Insert: {
          account_id: string
          completed_at?: string | null
          created_at?: string
          detail?: Json | null
          download_path?: string | null
          id?: string
          kind: string
          status?: string
        }
        Update: {
          account_id?: string
          completed_at?: string | null
          created_at?: string
          detail?: Json | null
          download_path?: string | null
          id?: string
          kind?: string
          status?: string
        }
        Relationships: []
      }
      rate_limit: {
        Row: {
          bucket: string
          key: string
          tokens: number
          updated_at: string
        }
        Insert: {
          bucket: string
          key: string
          tokens?: number
          updated_at?: string
        }
        Update: {
          bucket?: string
          key?: string
          tokens?: number
          updated_at?: string
        }
        Relationships: []
      }
      report: {
        Row: {
          category: string
          cluster_id: string | null
          created_at: string
          detail: string | null
          id: string
          reporter_id: string | null
          status: string
          target_id: string
          target_type: string
          ticket_id: string | null
          weight: number
        }
        Insert: {
          category: string
          cluster_id?: string | null
          created_at?: string
          detail?: string | null
          id?: string
          reporter_id?: string | null
          status?: string
          target_id: string
          target_type: string
          ticket_id?: string | null
          weight?: number
        }
        Update: {
          category?: string
          cluster_id?: string | null
          created_at?: string
          detail?: string | null
          id?: string
          reporter_id?: string | null
          status?: string
          target_id?: string
          target_type?: string
          ticket_id?: string | null
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "report_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "ticket"
            referencedColumns: ["id"]
          },
        ]
      }
      takedown_log: {
        Row: {
          action: string
          created_at: string
          created_by: string | null
          domain_verified: boolean
          id: string
          order_reference: string | null
          previous_hash: string | null
          restore_note: string | null
          row_hash: string
          sender: string
          sender_domain: string
          seq: number
          target_id: string
          target_type: string
        }
        Insert: {
          action: string
          created_at?: string
          created_by?: string | null
          domain_verified?: boolean
          id?: string
          order_reference?: string | null
          previous_hash?: string | null
          restore_note?: string | null
          row_hash: string
          sender: string
          sender_domain: string
          seq?: never
          target_id: string
          target_type: string
        }
        Update: {
          action?: string
          created_at?: string
          created_by?: string | null
          domain_verified?: boolean
          id?: string
          order_reference?: string | null
          previous_hash?: string | null
          restore_note?: string | null
          row_hash?: string
          sender?: string
          sender_domain?: string
          seq?: never
          target_id?: string
          target_type?: string
        }
        Relationships: []
      }
      ticket: {
        Row: {
          acknowledge_due_at: string
          acknowledged_at: string | null
          category: string
          created_at: string
          escalation_state: string
          id: string
          kind: string
          outcome: string | null
          raised_by: string | null
          resolve_due_at: string
          resolved_at: string | null
          status: string
          subject: string | null
          tracker_id: string
          updated_at: string
        }
        Insert: {
          acknowledge_due_at?: string
          acknowledged_at?: string | null
          category: string
          created_at?: string
          escalation_state?: string
          id?: string
          kind: string
          outcome?: string | null
          raised_by?: string | null
          resolve_due_at?: string
          resolved_at?: string | null
          status?: string
          subject?: string | null
          tracker_id?: string
          updated_at?: string
        }
        Update: {
          acknowledge_due_at?: string
          acknowledged_at?: string | null
          category?: string
          created_at?: string
          escalation_state?: string
          id?: string
          kind?: string
          outcome?: string | null
          raised_by?: string | null
          resolve_due_at?: string
          resolved_at?: string | null
          status?: string
          subject?: string | null
          tracker_id?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      consume_token: {
        Args: {
          p_bucket: string
          p_capacity: number
          p_cost?: number
          p_key: string
          p_refill_seconds: number
        }
        Returns: {
          allowed: boolean
          retry_after_seconds: number
          tokens_left: number
        }[]
      }
      prune_rate_limits: {
        Args: { p_older_than_hours?: number }
        Returns: number
      }
      security_row_security_report: {
        Args: never
        Returns: {
          policy_count: number
          row_security_enabled: boolean
          table_name: string
        }[]
      }
      submit_report: {
        Args: {
          p_reason: string
          p_target: string
          p_target_type?: string
          p_text?: string
        }
        Returns: string
      }
      ticket_public_status: {
        Args: { p_tracker: string }
        Returns: {
          acknowledged_at: string
          category: string
          created_at: string
          kind: string
          outcome: string
          resolve_due_at: string
          resolved_at: string
          status: string
          tracker_id: string
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const

// ---- Hand-maintained: the values each column may hold, and row helpers ----

export type TicketKind = "report" | "contact" | "grievance";

/** Where a ticket has got to. */
export type TicketStatus = "open" | "acknowledged" | "resolved" | "closed";

/** Whether a ticket has been pushed up the chain, or missed its clock. */
export type TicketEscalation = "none" | "escalated" | "breached";

/** What a report points at. */
export type ReportTarget = "listing" | "message" | "conversation" | "account";

/**
 * Why somebody reported something. A fixed list, because the reasons are
 * picked from a menu and never typed (product spec §3.10) — and the database
 * refuses anything that is not on it.
 */
export type ReportCategory =
  | "not_the_real_owner"
  | "already_rented_or_sold"
  | "wrong_price"
  | "duplicate"
  | "photos_not_of_this_place"
  | "asked_me_for_money"
  | "abusive_or_threatening"
  | "discriminatory_wording"
  | "appears_under_18"
  | "illegal_content";

/** How a report ended. */
export type ReportStatus = "open" | "upheld" | "dismissed";

/** What somebody asked us to do with their data. */
export type DataRequestKind =
  | "download"
  | "correct"
  | "delete"
  | "withdraw_consent"
  | "nominate";

/** Where a data request has got to. */
export type DataRequestStatus =
  | "received"
  | "in_progress"
  | "completed"
  | "refused";

/** Who or what performed an audited action. */
export type AuditActor = "system" | "admin" | "account" | "rule";

/** What we did about a legal order. */
export type TakedownAction = "hide" | "restore" | "refuse" | "no_action";

/** Which privacy regime the reader falls under, for consent wording. */
export type RegionClass = "eu" | "uk" | "us" | "other";

export type TableRow<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];

/** Shorthand: the fields accepted when creating a row. */
export type TableInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];

/** Shorthand: the fields accepted when changing a row. */
export type TableUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];
