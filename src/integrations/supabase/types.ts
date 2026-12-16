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
      api_key_admin_audit: {
        Row: {
          action: string
          actor_user_id: string
          api_key_id: string
          created_at: string
          details: NonNullable<Json>
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id: string
          api_key_id: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
        }
        Update: {
          action?: string
          actor_user_id?: string
          api_key_id?: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "api_key_admin_audit_api_key_id_fkey"
            columns: ["api_key_id"]
            isOneToOne: false
            referencedRelation: "api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      api_keys: {
        Row: {
          created_at: string
          created_by: string
          expires_at: string | null
          id: string
          is_active: boolean
          key_hash: string
          last_used_at: string | null
          name: string
          permissions: NonNullable<Json>
          request_count: number
          retired_at: string | null
          retired_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          key_hash: string
          last_used_at?: string | null
          name: string
          permissions?: NonNullable<Json>
          request_count?: number
          retired_at?: string | null
          retired_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          key_hash?: string
          last_used_at?: string | null
          name?: string
          permissions?: NonNullable<Json>
          request_count?: number
          retired_at?: string | null
          retired_by?: string | null
        }
        Relationships: []
      }
      api_usage_logs: {
        Row: {
          api_key_id: string
          created_at: string
          endpoint: string
          error_message: string | null
          id: string
          ip_hash: string | null
          method: string
          request_params: Json | null
          response_time_ms: number | null
          status_code: number
        }
        ComputedFields: never
        Insert: {
          api_key_id: string
          created_at?: string
          endpoint?: string
          error_message?: string | null
          id?: string
          ip_hash?: string | null
          method?: string
          request_params?: Json | null
          response_time_ms?: number | null
          status_code: number
        }
        Update: {
          api_key_id?: string
          created_at?: string
          endpoint?: string
          error_message?: string | null
          id?: string
          ip_hash?: string | null
          method?: string
          request_params?: Json | null
          response_time_ms?: number | null
          status_code?: number
        }
        Relationships: [
          {
            foreignKeyName: "api_usage_logs_api_key_id_fkey"
            columns: ["api_key_id"]
            isOneToOne: false
            referencedRelation: "api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      app_config: {
        Row: {
          key: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      cron_health_snapshots: {
        Row: {
          active_jobs: number
          alert_error: string | null
          alert_recipients: string[] | null
          alert_sent: boolean
          failed_runs: number
          health_status: string
          id: string
          message: string | null
          recorded_at: string
          success_rate: number
          timeout_errors: number
          total_jobs: number
          total_runs: number
        }
        ComputedFields: never
        Insert: {
          active_jobs?: number
          alert_error?: string | null
          alert_recipients?: string[] | null
          alert_sent?: boolean
          failed_runs?: number
          health_status: string
          id?: string
          message?: string | null
          recorded_at?: string
          success_rate?: number
          timeout_errors?: number
          total_jobs?: number
          total_runs?: number
        }
        Update: {
          active_jobs?: number
          alert_error?: string | null
          alert_recipients?: string[] | null
          alert_sent?: boolean
          failed_runs?: number
          health_status?: string
          id?: string
          message?: string | null
          recorded_at?: string
          success_rate?: number
          timeout_errors?: number
          total_jobs?: number
          total_runs?: number
        }
        Relationships: []
      }
      cron_http_requests: {
        Row: {
          jobname: string
          request_id: number
          requested_at: string
        }
        ComputedFields: never
        Insert: {
          jobname: string
          request_id: number
          requested_at?: string
        }
        Update: {
          jobname?: string
          request_id?: number
          requested_at?: string
        }
        Relationships: []
      }
      delivery_health_alerts: {
        Row: {
          detail: string | null
          kind: string
          last_sent_at: string
        }
        ComputedFields: never
        Insert: {
          detail?: string | null
          kind: string
          last_sent_at: string
        }
        Update: {
          detail?: string | null
          kind?: string
          last_sent_at?: string
        }
        Relationships: []
      }
      email_events: {
        Row: {
          country_code: string | null
          created_at: string
          device_type: string | null
          email_client: string | null
          email_type: string
          event_type: string
          id: string
          ip_hash: string | null
          link_url: string | null
          region: string | null
          subscription_id: string | null
          timestamp_utc: string | null
          tracking_id: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          country_code?: string | null
          created_at?: string
          device_type?: string | null
          email_client?: string | null
          email_type: string
          event_type: string
          id?: string
          ip_hash?: string | null
          link_url?: string | null
          region?: string | null
          subscription_id?: string | null
          timestamp_utc?: string | null
          tracking_id: string
          user_agent?: string | null
        }
        Update: {
          country_code?: string | null
          created_at?: string
          device_type?: string | null
          email_client?: string | null
          email_type?: string
          event_type?: string
          id?: string
          ip_hash?: string | null
          link_url?: string | null
          region?: string | null
          subscription_id?: string | null
          timestamp_utc?: string | null
          tracking_id?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_events_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      email_sends: {
        Row: {
          article_id: string | null
          article_uid: string | null
          attempts: number
          created_at: string
          error: string | null
          id: string
          idempotency_key: string
          issue_id: string | null
          item_key: string
          kind: string
          last_event: string | null
          resend_id: string | null
          sent_at: string | null
          snapshot: Json | null
          status: string
          subscription_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          article_id?: string | null
          article_uid?: string | null
          attempts?: number
          created_at?: string
          error?: string | null
          id?: string
          idempotency_key: string
          issue_id?: string | null
          item_key: string
          kind: string
          last_event?: string | null
          resend_id?: string | null
          sent_at?: string | null
          snapshot?: Json | null
          status: string
          subscription_id: string
          updated_at?: string
        }
        Update: {
          article_id?: string | null
          article_uid?: string | null
          attempts?: number
          created_at?: string
          error?: string | null
          id?: string
          idempotency_key?: string
          issue_id?: string | null
          item_key?: string
          kind?: string
          last_event?: string | null
          resend_id?: string | null
          sent_at?: string | null
          snapshot?: Json | null
          status?: string
          subscription_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_sends_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "news_articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_sends_issue_id_fkey"
            columns: ["issue_id"]
            isOneToOne: false
            referencedRelation: "newsletter_issues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_sends_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      email_suppressions: {
        Row: {
          created_at: string
          email_hash: string
          reason: string
          source_event_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email_hash: string
          reason: string
          source_event_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email_hash?: string
          reason?: string
          source_event_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      incident_status_events: {
        Row: {
          amount_usd: number | null
          article_id: string | null
          article_uid: string
          created_at: string
          id: number
          kind: string
          previous_amount_usd: number | null
          snapshot: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          amount_usd?: number | null
          article_id?: string | null
          article_uid: string
          created_at?: string
          id?: never
          kind: string
          previous_amount_usd?: number | null
          snapshot: NonNullable<Json>
        }
        Update: {
          amount_usd?: number | null
          article_id?: string | null
          article_uid?: string
          created_at?: string
          id?: never
          kind?: string
          previous_amount_usd?: number | null
          snapshot?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "incident_status_events_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "news_articles"
            referencedColumns: ["id"]
          },
        ]
      }
      news_articles: {
        Row: {
          affected_technologies: string[] | null
          author: string | null
          category: string
          content: string | null
          created_at: string
          cve_id: string | null
          id: string
          is_processed: boolean | null
          link: string
          metadata: Json | null
          published_at: string
          raw_content: string | null
          search_vector: unknown
          severity: string
          source_name: string | null
          source_url: string | null
          summary: string | null
          tags: string[] | null
          title: string
          uid: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          affected_technologies?: string[] | null
          author?: string | null
          category?: string
          content?: string | null
          created_at?: string
          cve_id?: string | null
          id?: string
          is_processed?: boolean | null
          link: string
          metadata?: Json | null
          published_at: string
          raw_content?: string | null
          search_vector?: unknown
          severity?: string
          source_name?: string | null
          source_url?: string | null
          summary?: string | null
          tags?: string[] | null
          title: string
          uid: string
          updated_at?: string
        }
        Update: {
          affected_technologies?: string[] | null
          author?: string | null
          category?: string
          content?: string | null
          created_at?: string
          cve_id?: string | null
          id?: string
          is_processed?: boolean | null
          link?: string
          metadata?: Json | null
          published_at?: string
          raw_content?: string | null
          search_vector?: unknown
          severity?: string
          source_name?: string | null
          source_url?: string | null
          summary?: string | null
          tags?: string[] | null
          title?: string
          uid?: string
          updated_at?: string
        }
        Relationships: []
      }
      newsletter_issues: {
        Row: {
          content: NonNullable<Json>
          created_at: string
          error: string | null
          generated_at: string | null
          id: string
          kind: string
          period_end: string
          period_start: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content?: NonNullable<Json>
          created_at?: string
          error?: string | null
          generated_at?: string | null
          id?: string
          kind: string
          period_end: string
          period_start: string
          status?: string
          updated_at?: string
        }
        Update: {
          content?: NonNullable<Json>
          created_at?: string
          error?: string | null
          generated_at?: string | null
          id?: string
          kind?: string
          period_end?: string
          period_start?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      notification_log: {
        Row: {
          article_id: string | null
          error_message: string | null
          id: string
          sent_at: string
          status: string
          subscription_id: string | null
        }
        ComputedFields: never
        Insert: {
          article_id?: string | null
          error_message?: string | null
          id?: string
          sent_at?: string
          status?: string
          subscription_id?: string | null
        }
        Update: {
          article_id?: string | null
          error_message?: string | null
          id?: string
          sent_at?: string
          status?: string
          subscription_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notification_log_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "news_articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_log_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_scores: {
        Row: {
          badge_count: number
          character_rank: string
          created_at: string
          id: string
          score: number
          submission_name: string | null
          username: string
        }
        ComputedFields: never
        Insert: {
          badge_count?: number
          character_rank: string
          created_at?: string
          id?: string
          score: number
          submission_name?: string | null
          username: string
        }
        Update: {
          badge_count?: number
          character_rank?: string
          created_at?: string
          id?: string
          score?: number
          submission_name?: string | null
          username?: string
        }
        Relationships: []
      }
      quiz_sessions: {
        Row: {
          completed_at: string | null
          expires_at: string
          id: string
          ip_hash: string
          question_ids: number[]
          session_token: string
          started_at: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          expires_at?: string
          id?: string
          ip_hash: string
          question_ids: number[]
          session_token: string
          started_at?: string
        }
        Update: {
          completed_at?: string | null
          expires_at?: string
          id?: string
          ip_hash?: string
          question_ids?: number[]
          session_token?: string
          started_at?: string
        }
        Relationships: []
      }
      quiz_submission_log: {
        Row: {
          id: string
          ip_hash: string
          submitted_at: string
          username_hash: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          ip_hash: string
          submitted_at?: string
          username_hash: string
        }
        Update: {
          id?: string
          ip_hash?: string
          submitted_at?: string
          username_hash?: string
        }
        Relationships: []
      }
      rate_limit_counters: {
        Row: {
          expires_at: string
          identifier_hash: string
          request_count: number
          scope: string
          window_started_at: string
        }
        ComputedFields: never
        Insert: {
          expires_at: string
          identifier_hash: string
          request_count?: number
          scope: string
          window_started_at: string
        }
        Update: {
          expires_at?: string
          identifier_hash?: string
          request_count?: number
          scope?: string
          window_started_at?: string
        }
        Relationships: []
      }
      rss_feeds: {
        Row: {
          category: string
          created_at: string
          id: string
          is_active: boolean | null
          last_fetched_at: string | null
          name: string
          url: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          last_fetched_at?: string | null
          name: string
          url: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          last_fetched_at?: string | null
          name?: string
          url?: string
        }
        Relationships: []
      }
      security_keywords: {
        Row: {
          category: string
          created_at: string
          id: string
          keyword: string
          weight: number | null
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          id?: string
          keyword: string
          weight?: number | null
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          keyword?: string
          weight?: number | null
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          categories: string[]
          chains: string[]
          consent_ip_hash: string | null
          consent_source: string | null
          consented_at: string | null
          content_scope: string
          created_at: string
          email: string
          frequency: string
          id: string
          include_preliminary: boolean
          is_active: boolean
          is_verified: boolean
          last_notified_at: string | null
          name: string | null
          optin_pending: Json | null
          optin_token: string | null
          optin_token_expires_at: string | null
          preferred_day: number | null
          preferred_hour: number | null
          severity_threshold: string
          technologies: string[] | null
          timezone: string | null
          timezone_offset: number | null
          unsubscribed_at: string | null
          updated_at: string
          verification_token: string | null
          verification_token_expires_at: string | null
          wants_daily: boolean
          wants_realtime: boolean
          wants_weekly: boolean
        }
        ComputedFields: never
        Insert: {
          categories?: string[]
          chains?: string[]
          consent_ip_hash?: string | null
          consent_source?: string | null
          consented_at?: string | null
          content_scope?: string
          created_at?: string
          email: string
          frequency?: string
          id?: string
          include_preliminary?: boolean
          is_active?: boolean
          is_verified?: boolean
          last_notified_at?: string | null
          name?: string | null
          optin_pending?: Json | null
          optin_token?: string | null
          optin_token_expires_at?: string | null
          preferred_day?: number | null
          preferred_hour?: number | null
          severity_threshold?: string
          technologies?: string[] | null
          timezone?: string | null
          timezone_offset?: number | null
          unsubscribed_at?: string | null
          updated_at?: string
          verification_token?: string | null
          verification_token_expires_at?: string | null
          wants_daily?: boolean
          wants_realtime?: boolean
          wants_weekly?: boolean
        }
        Update: {
          categories?: string[]
          chains?: string[]
          consent_ip_hash?: string | null
          consent_source?: string | null
          consented_at?: string | null
          content_scope?: string
          created_at?: string
          email?: string
          frequency?: string
          id?: string
          include_preliminary?: boolean
          is_active?: boolean
          is_verified?: boolean
          last_notified_at?: string | null
          name?: string | null
          optin_pending?: Json | null
          optin_token?: string | null
          optin_token_expires_at?: string | null
          preferred_day?: number | null
          preferred_hour?: number | null
          severity_threshold?: string
          technologies?: string[] | null
          timezone?: string | null
          timezone_offset?: number | null
          unsubscribed_at?: string | null
          updated_at?: string
          verification_token?: string | null
          verification_token_expires_at?: string | null
          wants_daily?: boolean
          wants_realtime?: boolean
          wants_weekly?: boolean
        }
        Relationships: []
      }
      telegram_posts: {
        Row: {
          article_id: string | null
          article_uid: string
          attempts: number
          chat_id: string
          created_at: string
          edited_at: string | null
          id: string
          last_error: string | null
          message_id: number | null
          posted_severity: string | null
          posted_text: string | null
          posted_verification: string | null
          project_name: string | null
          sent_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          article_id?: string | null
          article_uid: string
          attempts?: number
          chat_id: string
          created_at?: string
          edited_at?: string | null
          id?: string
          last_error?: string | null
          message_id?: number | null
          posted_severity?: string | null
          posted_text?: string | null
          posted_verification?: string | null
          project_name?: string | null
          sent_at?: string | null
          status: string
        }
        Update: {
          article_id?: string | null
          article_uid?: string
          attempts?: number
          chat_id?: string
          created_at?: string
          edited_at?: string | null
          id?: string
          last_error?: string | null
          message_id?: number | null
          posted_severity?: string | null
          posted_text?: string | null
          posted_verification?: string | null
          project_name?: string | null
          sent_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "telegram_posts_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "news_articles"
            referencedColumns: ["id"]
          },
        ]
      }
      threat_intel_ingestion_runs: {
        Row: {
          attempted_at: string
          completed_at: string | null
          duration_ms: number | null
          error_summary: string | null
          id: string
          metadata: NonNullable<Json>
          pipeline: string
          records_found: number
          records_inserted: number
          records_invalid: number
          records_updated: number
          success: boolean
        }
        ComputedFields: never
        Insert: {
          attempted_at?: string
          completed_at?: string | null
          duration_ms?: number | null
          error_summary?: string | null
          id?: string
          metadata?: NonNullable<Json>
          pipeline: string
          records_found?: number
          records_inserted?: number
          records_invalid?: number
          records_updated?: number
          success?: boolean
        }
        Update: {
          attempted_at?: string
          completed_at?: string | null
          duration_ms?: number | null
          error_summary?: string | null
          id?: string
          metadata?: NonNullable<Json>
          pipeline?: string
          records_found?: number
          records_inserted?: number
          records_invalid?: number
          records_updated?: number
          success?: boolean
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      email_analytics_daily: {
        Row: {
          day: string | null
          email_type: string | null
          event_count: number | null
          event_type: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      advance_quillmonitor_sync_cursor: {
        Args: { candidate: string }
        Returns: string
      }
      cleanup_expired_quiz_sessions: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      cleanup_expired_rate_limits: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      cleanup_old_api_usage_logs: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      cleanup_old_health_snapshots: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      cleanup_old_submission_logs: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      consume_rate_limit: {
        Args: {
          _identifier_hash: string
          _max_attempts: number
          _scope: string
          _window_seconds?: number
        }
        Returns: Json
      }
      count_news_articles: {
        Args: {
          attack_type_filter?: string[]
          category_filter?: string[]
          chain_filter?: string[]
          date_from?: string
          provider_filter?: string[]
          search_query?: string
          severity_filter?: string[]
          source_filter?: string
          verification_filter?: string
          web3_incidents_only?: boolean
        }
        Returns: number
      }
      get_cron_auth_headers: { Args: Record<PropertyKey, never>; Returns: Json }
      get_cron_monitor_data: { Args: { hours_back?: number }; Returns: Json }
      get_delivery_health: { Args: Record<PropertyKey, never>; Returns: Json }
      get_subscriber_count: { Args: Record<PropertyKey, never>; Returns: Json }
      get_threat_intel_health: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_top_leaderboard_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      get_weekly_newsletter: { Args: { p_week_start: string }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      list_weekly_newsletters: { Args: { p_limit?: number }; Returns: Json }
      news_articles_search_vector: {
        Args: {
          affected_technologies: string[]
          content: string
          cve_id: string
          summary: string
          tags: string[]
          title: string
        }
        Returns: unknown
      }
      record_cron_http_request: {
        Args: {
          _body?: Json
          _jobname: string
          _timeout_milliseconds?: number
          _url: string
        }
        Returns: number
      }
      search_news_articles: {
        Args: {
          attack_type_filter?: string[]
          category_filter?: string[]
          chain_filter?: string[]
          date_from?: string
          provider_filter?: string[]
          result_limit?: number
          result_offset?: number
          search_query?: string
          severity_filter?: string[]
          sort_by?: string
          source_filter?: string
          verification_filter?: string
          web3_incidents_only?: boolean
        }
        Returns: {
          affected_technologies: string[]
          author: string
          category: string
          content: string
          created_at: string
          cve_id: string
          id: string
          is_processed: boolean
          link: string
          metadata: Json
          published_at: string
          rank: number
          severity: string
          source_name: string
          source_url: string
          summary: string
          tags: string[]
          title: string
        }[]
      }
      threat_intel_facets: {
        Args: { p_scope?: string; p_since?: string }
        Returns: Json
      }
      threat_intel_stats: {
        Args: {
          attack_type_filter?: string[]
          category_filter?: string[]
          chain_filter?: string[]
          date_from?: string
          provider_filter?: string[]
          search_query?: string
          severity_filter?: string[]
          source_filter?: string
          verification_filter?: string
          web3_incidents_only?: boolean
        }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
