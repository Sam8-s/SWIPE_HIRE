export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          name: string;
          avatar_url: string | null;
          headline: string;
          bio: string;
          location: string;
          skills: Json;
          education: Json;
          experience: Json;
          target_roles: string[];
          preferred_work_mode: string;
          expected_salary: Json;
          links: Json;
          current_situation: string | null;
          years_experience: number;
          resume_url: string | null;
          resume_file_name: string | null;
          onboarding_complete: boolean;
          profile_strength: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email?: string;
          name?: string;
          avatar_url?: string | null;
          headline?: string;
          bio?: string;
          location?: string;
          skills?: Json;
          education?: Json;
          experience?: Json;
          target_roles?: string[];
          preferred_work_mode?: string;
          expected_salary?: Json;
          links?: Json;
          current_situation?: string | null;
          years_experience?: number;
          resume_url?: string | null;
          resume_file_name?: string | null;
          onboarding_complete?: boolean;
          profile_strength?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          name?: string;
          avatar_url?: string | null;
          headline?: string;
          bio?: string;
          location?: string;
          skills?: Json;
          education?: Json;
          experience?: Json;
          target_roles?: string[];
          preferred_work_mode?: string;
          expected_salary?: Json;
          links?: Json;
          current_situation?: string | null;
          years_experience?: number;
          resume_url?: string | null;
          resume_file_name?: string | null;
          onboarding_complete?: boolean;
          profile_strength?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      jobs: {
        Row: {
          id: string;
          source: string;
          source_id: string;
          dedup_hash: string | null;
          title: string;
          company: string;
          company_logo_url: string | null;
          location: string;
          country: string | null;
          work_mode: string;
          employment_type: string;
          salary_min: number | null;
          salary_max: number | null;
          currency: string;
          description: string;
          responsibilities: string[];
          requirements: string[];
          required_skills: string[];
          nice_to_have_skills: string[];
          tags: string[];
          experience_level: string;
          apply_url: string | null;
          posted_at: string;
          fetched_at: string;
          last_seen_at: string;
          is_active: boolean;
          raw: Json | null;
        };
        Insert: {
          id?: string;
          source?: string;
          source_id: string;
          dedup_hash?: string | null;
          title: string;
          company: string;
          company_logo_url?: string | null;
          location?: string;
          country?: string | null;
          work_mode?: string;
          employment_type?: string;
          salary_min?: number | null;
          salary_max?: number | null;
          currency?: string;
          description?: string;
          responsibilities?: string[];
          requirements?: string[];
          required_skills?: string[];
          nice_to_have_skills?: string[];
          tags?: string[];
          experience_level?: string;
          apply_url?: string | null;
          posted_at?: string;
          fetched_at?: string;
          last_seen_at?: string;
          is_active?: boolean;
          raw?: Json | null;
        };
        Update: {
          id?: string;
          source?: string;
          source_id?: string;
          dedup_hash?: string | null;
          title?: string;
          company?: string;
          company_logo_url?: string | null;
          location?: string;
          country?: string | null;
          work_mode?: string;
          employment_type?: string;
          salary_min?: number | null;
          salary_max?: number | null;
          currency?: string;
          description?: string;
          responsibilities?: string[];
          requirements?: string[];
          required_skills?: string[];
          nice_to_have_skills?: string[];
          tags?: string[];
          experience_level?: string;
          apply_url?: string | null;
          posted_at?: string;
          fetched_at?: string;
          last_seen_at?: string;
          is_active?: boolean;
          raw?: Json | null;
        };
        Relationships: [];
      };
      swipes: {
        Row: {
          id: string;
          user_id: string;
          job_id: string;
          action: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          job_id: string;
          action: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          job_id?: string;
          action?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      matches: {
        Row: {
          id: string;
          user_id: string;
          job_id: string;
          score: number;
          score_breakdown: Json | null;
          status: string;
          matched_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          job_id: string;
          score?: number;
          score_breakdown?: Json | null;
          status?: string;
          matched_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          job_id?: string;
          score?: number;
          score_breakdown?: Json | null;
          status?: string;
          matched_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      saved_jobs: {
        Row: {
          id: string;
          user_id: string;
          job_id: string;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          job_id: string;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          job_id?: string;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      roadmap_steps: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          description: string;
          category: string;
          status: string;
          estimated_weeks: number;
          resources: Json;
          related_skill: string;
          sort_order: number;
          proof: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          description?: string;
          category?: string;
          status?: string;
          estimated_weeks?: number;
          resources?: Json;
          related_skill?: string;
          sort_order?: number;
          proof?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          description?: string;
          category?: string;
          status?: string;
          estimated_weeks?: number;
          resources?: Json;
          related_skill?: string;
          sort_order?: number;
          proof?: Json | null;
          created_at?: string;
        };
        Relationships: [];
      };
      copilot_messages: {
        Row: {
          id: string;
          user_id: string;
          role: string;
          content: string;
          context: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          role: string;
          content: string;
          context?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          role?: string;
          content?: string;
          context?: Json | null;
          created_at?: string;
        };
        Relationships: [];
      };
      ingestion_runs: {
        Row: {
          id: string;
          provider: string;
          started_at: string;
          finished_at: string | null;
          fetched: number;
          inserted: number;
          updated: number;
          error: string | null;
        };
        Insert: {
          id?: string;
          provider: string;
          started_at?: string;
          finished_at?: string | null;
          fetched?: number;
          inserted?: number;
          updated?: number;
          error?: string | null;
        };
        Update: {
          id?: string;
          provider?: string;
          started_at?: string;
          finished_at?: string | null;
          fetched?: number;
          inserted?: number;
          updated?: number;
          error?: string | null;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      get_unswiped_jobs: {
        Args: {
          p_user_id: string;
          p_limit?: number;
          p_offset?: number;
          p_work_mode?: string | null;
          p_experience_level?: string | null;
        };
        Returns: Database['public']['Tables']['jobs']['Row'][];
      };
    };
    Enums: Record<string, never>;
  };
}
