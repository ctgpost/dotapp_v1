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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      activities_report: {
        Row: {
          created_at: string
          gasht_count: number | null
          id: string
          notes: string | null
          report_date: string
          taleem_sessions: number | null
          unit_id: string
        }
        Insert: {
          created_at?: string
          gasht_count?: number | null
          id?: string
          notes?: string | null
          report_date: string
          taleem_sessions?: number | null
          unit_id: string
        }
        Update: {
          created_at?: string
          gasht_count?: number | null
          id?: string
          notes?: string | null
          report_date?: string
          taleem_sessions?: number | null
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activities_report_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_directives: {
        Row: {
          created_at: string
          directive_type: string
          id: string
          is_read: boolean
          message: string | null
          sender_user_id: string
          target_unit_id: string | null
          target_user_id: string | null
          title: string
        }
        Insert: {
          created_at?: string
          directive_type?: string
          id?: string
          is_read?: boolean
          message?: string | null
          sender_user_id: string
          target_unit_id?: string | null
          target_user_id?: string | null
          title: string
        }
        Update: {
          created_at?: string
          directive_type?: string
          id?: string
          is_read?: boolean
          message?: string | null
          sender_user_id?: string
          target_unit_id?: string | null
          target_user_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_directives_target_unit_id_fkey"
            columns: ["target_unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      bayan_recordings: {
        Row: {
          audio_url: string
          created_at: string
          created_by: string
          duration_minutes: number | null
          id: string
          is_global: boolean | null
          recording_date: string | null
          recording_type: string
          speaker_name: string | null
          title: string
          unit_id: string | null
        }
        Insert: {
          audio_url: string
          created_at?: string
          created_by: string
          duration_minutes?: number | null
          id?: string
          is_global?: boolean | null
          recording_date?: string | null
          recording_type: string
          speaker_name?: string | null
          title: string
          unit_id?: string | null
        }
        Update: {
          audio_url?: string
          created_at?: string
          created_by?: string
          duration_minutes?: number | null
          id?: string
          is_global?: boolean | null
          recording_date?: string | null
          recording_type?: string
          speaker_name?: string | null
          title?: string
          unit_id?: string | null
        }
        Relationships: []
      }
      baytul_mal: {
        Row: {
          amount: number
          category: string
          created_at: string
          created_by: string
          description: string | null
          id: string
          transaction_date: string
          transaction_type: string
          unit_id: string
        }
        Insert: {
          amount?: number
          category: string
          created_at?: string
          created_by: string
          description?: string | null
          id?: string
          transaction_date?: string
          transaction_type: string
          unit_id: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          transaction_date?: string
          transaction_type?: string
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "baytul_mal_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          contact_name: string
          contact_phone: string | null
          contact_user_id: string | null
          created_at: string
          id: string
          owner_user_id: string
          unit_id: string | null
        }
        Insert: {
          contact_name: string
          contact_phone?: string | null
          contact_user_id?: string | null
          created_at?: string
          id?: string
          owner_user_id: string
          unit_id?: string | null
        }
        Update: {
          contact_name?: string
          contact_phone?: string | null
          contact_user_id?: string | null
          created_at?: string
          id?: string
          owner_user_id?: string
          unit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contacts_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      current_jamaats: {
        Row: {
          created_at: string
          created_by: string
          destination_country: string | null
          destination_district: string | null
          destination_location: string | null
          expected_return_date: string | null
          id: string
          jamaat_type: string
          jimmadar_name: string | null
          sathi_count: number | null
          start_date: string
          status: string | null
          unit_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          destination_country?: string | null
          destination_district?: string | null
          destination_location?: string | null
          expected_return_date?: string | null
          id?: string
          jamaat_type: string
          jimmadar_name?: string | null
          sathi_count?: number | null
          start_date: string
          status?: string | null
          unit_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          destination_country?: string | null
          destination_district?: string | null
          destination_location?: string | null
          expected_return_date?: string | null
          id?: string
          jamaat_type?: string
          jimmadar_name?: string | null
          sathi_count?: number | null
          start_date?: string
          status?: string | null
          unit_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      global_category_stats: {
        Row: {
          category: string
          count: number | null
          created_at: string
          id: string
          region: string | null
          updated_at: string
          updated_by: string
        }
        Insert: {
          category: string
          count?: number | null
          created_at?: string
          id?: string
          region?: string | null
          updated_at?: string
          updated_by: string
        }
        Update: {
          category?: string
          count?: number | null
          created_at?: string
          id?: string
          region?: string | null
          updated_at?: string
          updated_by?: string
        }
        Relationships: []
      }
      internal_mashwara: {
        Row: {
          agenda: string | null
          created_at: string
          custom_data: Json | null
          decisions: string | null
          fund_balance: number | null
          id: string
          mashwara_date: string
          unit_id: string
        }
        Insert: {
          agenda?: string | null
          created_at?: string
          custom_data?: Json | null
          decisions?: string | null
          fund_balance?: number | null
          id?: string
          mashwara_date: string
          unit_id: string
        }
        Update: {
          agenda?: string | null
          created_at?: string
          custom_data?: Json | null
          decisions?: string | null
          fund_balance?: number | null
          id?: string
          mashwara_date?: string
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "internal_mashwara_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      jamaat_niyat: {
        Row: {
          amir_name: string | null
          created_at: string
          deposit_amount: number | null
          full_name: string
          id: string
          intended_date: string | null
          jamaat_type: string
          notes: string | null
          phone: string
          status: string
          unit_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amir_name?: string | null
          created_at?: string
          deposit_amount?: number | null
          full_name: string
          id?: string
          intended_date?: string | null
          jamaat_type: string
          notes?: string | null
          phone: string
          status?: string
          unit_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amir_name?: string | null
          created_at?: string
          deposit_amount?: number | null
          full_name?: string
          id?: string
          intended_date?: string | null
          jamaat_type?: string
          notes?: string | null
          phone?: string
          status?: string
          unit_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      mashwara_minutes: {
        Row: {
          assigned_to: string | null
          created_at: string
          created_by: string
          decision: string | null
          id: string
          meeting_date: string
          status: string
          topic: string
          unit_id: string
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          created_at?: string
          created_by: string
          decision?: string | null
          id?: string
          meeting_date?: string
          status?: string
          topic: string
          unit_id: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          created_by?: string
          decision?: string | null
          id?: string
          meeting_date?: string
          status?: string
          topic?: string
          unit_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mashwara_minutes_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          audio_duration: number | null
          audio_url: string | null
          created_at: string
          file_name: string | null
          file_type: string | null
          file_url: string | null
          id: string
          is_edited: boolean | null
          is_pinned: boolean | null
          is_read: boolean
          is_starred: boolean | null
          message_text: string
          receiver_id: string
          reply_to_id: string | null
          sender_id: string
          updated_at: string | null
        }
        Insert: {
          audio_duration?: number | null
          audio_url?: string | null
          created_at?: string
          file_name?: string | null
          file_type?: string | null
          file_url?: string | null
          id?: string
          is_edited?: boolean | null
          is_pinned?: boolean | null
          is_read?: boolean
          is_starred?: boolean | null
          message_text: string
          receiver_id: string
          reply_to_id?: string | null
          sender_id: string
          updated_at?: string | null
        }
        Update: {
          audio_duration?: number | null
          audio_url?: string | null
          created_at?: string
          file_name?: string | null
          file_type?: string | null
          file_url?: string | null
          id?: string
          is_edited?: boolean | null
          is_pinned?: boolean | null
          is_read?: boolean
          is_starred?: boolean | null
          message_text?: string
          receiver_id?: string
          reply_to_id?: string | null
          sender_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_reply_to_id_fkey"
            columns: ["reply_to_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string | null
          notification_type: string
          recipient_user_id: string
          sender_unit_id: string
          title: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string | null
          notification_type: string
          recipient_user_id: string
          sender_unit_id: string
          title: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string | null
          notification_type?: string
          recipient_user_id?: string
          sender_unit_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_sender_unit_id_fkey"
            columns: ["sender_unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          assigned_unit_id: string | null
          chilla_days: number | null
          created_at: string
          full_name: string | null
          id: string
          last_chilla_date: string | null
          last_three_day_date: string | null
          phone: string | null
          three_day_counts: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          assigned_unit_id?: string | null
          chilla_days?: number | null
          created_at?: string
          full_name?: string | null
          id?: string
          last_chilla_date?: string | null
          last_three_day_date?: string | null
          phone?: string | null
          three_day_counts?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          assigned_unit_id?: string | null
          chilla_days?: number | null
          created_at?: string
          full_name?: string | null
          id?: string
          last_chilla_date?: string | null
          last_three_day_date?: string | null
          phone?: string | null
          three_day_counts?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_assigned_unit_id_fkey"
            columns: ["assigned_unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      public_stats: {
        Row: {
          created_at: string
          id: string
          report_month: string
          total_jamaats: number | null
          total_members: number | null
          unit_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          report_month: string
          total_jamaats?: number | null
          total_members?: number | null
          unit_id: string
        }
        Update: {
          created_at?: string
          id?: string
          report_month?: string
          total_jamaats?: number | null
          total_members?: number | null
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "public_stats_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      sensitive_notes: {
        Row: {
          created_at: string
          created_by: string
          id: string
          note_content: string | null
          unit_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          note_content?: string | null
          unit_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          note_content?: string | null
          unit_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sensitive_notes_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: true
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      takaza_list: {
        Row: {
          created_at: string
          created_by: string
          current_count: number | null
          description: string | null
          id: string
          is_active: boolean | null
          takaza_type: string
          target_count: number | null
          title: string
          unit_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          current_count?: number | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          takaza_type: string
          target_count?: number | null
          title: string
          unit_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          current_count?: number | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          takaza_type?: string
          target_count?: number | null
          title?: string
          unit_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      units: {
        Row: {
          created_at: string
          custom_fields: Json | null
          description: string | null
          display_order: number | null
          id: string
          level: Database["public"]["Enums"]["unit_level"]
          name: string
          parent_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          custom_fields?: Json | null
          description?: string | null
          display_order?: number | null
          id?: string
          level: Database["public"]["Enums"]["unit_level"]
          name: string
          parent_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          custom_fields?: Json | null
          description?: string | null
          display_order?: number | null
          id?: string
          level?: Database["public"]["Enums"]["unit_level"]
          name?: string
          parent_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "units_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      upcoming_events: {
        Row: {
          created_at: string
          created_by: string
          description: string | null
          event_date: string
          event_time: string | null
          event_type: string
          id: string
          is_global: boolean | null
          location: string | null
          title: string
          unit_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          description?: string | null
          event_date: string
          event_time?: string | null
          event_type: string
          id?: string
          is_global?: boolean | null
          location?: string | null
          title: string
          unit_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string | null
          event_date?: string
          event_time?: string | null
          event_type?: string
          id?: string
          is_global?: boolean | null
          location?: string | null
          title?: string
          unit_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      unit_members: {
        Row: {
          created_at: string
          id: string
          is_new: boolean
          joined_at: string
          unit_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_new?: boolean
          joined_at?: string
          unit_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_new?: boolean
          joined_at?: string
          unit_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "unit_members_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          unit_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          unit_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          unit_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "super_admin" | "amir" | "shura" | "mamur"
      unit_level:
        | "global"
        | "country"
        | "division"
        | "district"
        | "upazila"
        | "union"
        | "village"
        | "unit"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["amir", "shura", "mamur"],
      unit_level: [
        "global",
        "country",
        "division",
        "district",
        "upazila",
        "union",
        "village",
        "unit",
      ],
    },
  },
} as const
