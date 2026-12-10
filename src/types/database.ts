/**
 * Tipos do banco no formato gerado por `supabase gen types typescript`.
 * Depois de configurar o projeto, dá para regenerar com:
 *   SUPABASE_PROJECT_ID=xxxx npx supabase gen types typescript --project-id xxxx > src/types/database.ts
 * (ou `npm run gen:types`). Mantenha em sincronia com supabase/migrations.
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

type Timestamps = { created_at: string }

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          display_name: string
          avatar_url: string | null
          color: string
          emoji: string
          providers: number[]
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          display_name?: string
          avatar_url?: string | null
          color?: string
          emoji?: string
          providers?: number[]
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>
        Relationships: []
      }
      couples: {
        Row: { id: string; invite_code: string; name: string | null; created_by: string | null } & Timestamps
        Insert: { id?: string; invite_code: string; name?: string | null; created_by?: string | null; created_at?: string }
        Update: { name?: string | null }
        Relationships: []
      }
      couple_members: {
        Row: { couple_id: string; user_id: string; joined_at: string }
        Insert: { couple_id: string; user_id: string; joined_at?: string }
        Update: never
        Relationships: []
      }
      titles: {
        Row: {
          id: string
          tmdb_id: number
          media_type: Database['public']['Enums']['media_type']
          title: string
          original_title: string | null
          overview: string | null
          poster_path: string | null
          backdrop_path: string | null
          genre_ids: number[]
          genres: string[]
          runtime: number | null
          number_of_seasons: number | null
          number_of_episodes: number | null
          seasons: Json
          vote_average: number | null
          release_date: string | null
          release_year: number | null
          trailer_key: string | null
          providers: number[]
          providers_data: Json
          updated_at: string
        }
        Insert: never
        Update: never
        Relationships: []
      }
      list_items: {
        Row: {
          id: string
          title_id: string
          user_id: string | null
          couple_id: string | null
          status: Database['public']['Enums']['list_status']
          added_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          title_id: string
          user_id?: string | null
          couple_id?: string | null
          status?: Database['public']['Enums']['list_status']
        }
        Update: {
          user_id?: string | null
          couple_id?: string | null
          status?: Database['public']['Enums']['list_status']
        }
        Relationships: [
          { foreignKeyName: 'list_items_title_id_fkey'; columns: ['title_id']; isOneToOne: false; referencedRelation: 'titles'; referencedColumns: ['id'] },
        ]
      }
      custom_lists: {
        Row: {
          id: string
          name: string
          emoji: string
          color: string
          user_id: string | null
          couple_id: string | null
          created_by: string | null
        } & Timestamps
        Insert: { id?: string; name: string; emoji?: string; color?: string; user_id?: string | null; couple_id?: string | null }
        Update: { name?: string; emoji?: string; color?: string; user_id?: string | null; couple_id?: string | null }
        Relationships: []
      }
      custom_list_items: {
        Row: { list_id: string; title_id: string; added_by: string | null } & Timestamps
        Insert: { list_id: string; title_id: string }
        Update: never
        Relationships: [
          { foreignKeyName: 'custom_list_items_title_id_fkey'; columns: ['title_id']; isOneToOne: false; referencedRelation: 'titles'; referencedColumns: ['id'] },
          { foreignKeyName: 'custom_list_items_list_id_fkey'; columns: ['list_id']; isOneToOne: false; referencedRelation: 'custom_lists'; referencedColumns: ['id'] },
        ]
      }
      ratings: {
        Row: {
          user_id: string
          title_id: string
          score: number | null
          comment: string | null
          favorite: boolean
          created_at: string
          updated_at: string
        }
        Insert: { user_id?: string; title_id: string; score?: number | null; comment?: string | null; favorite?: boolean }
        Update: { score?: number | null; comment?: string | null; favorite?: boolean }
        Relationships: [
          { foreignKeyName: 'ratings_title_id_fkey'; columns: ['title_id']; isOneToOne: false; referencedRelation: 'titles'; referencedColumns: ['id'] },
        ]
      }
      watch_sessions: {
        Row: { id: string; title_id: string; user_id: string; together: boolean; watched_on: string } & Timestamps
        Insert: { id?: string; title_id: string; user_id?: string; together?: boolean; watched_on?: string }
        Update: never
        Relationships: [
          { foreignKeyName: 'watch_sessions_title_id_fkey'; columns: ['title_id']; isOneToOne: false; referencedRelation: 'titles'; referencedColumns: ['id'] },
        ]
      }
      series_progress: {
        Row: {
          id: string
          title_id: string
          user_id: string | null
          couple_id: string | null
          season: number
          episode: number
          updated_by: string | null
          updated_at: string
        }
        Insert: { id?: string; title_id: string; user_id?: string | null; couple_id?: string | null; season?: number; episode?: number }
        Update: { user_id?: string | null; couple_id?: string | null; season?: number; episode?: number }
        Relationships: [
          { foreignKeyName: 'series_progress_title_id_fkey'; columns: ['title_id']; isOneToOne: false; referencedRelation: 'titles'; referencedColumns: ['id'] },
        ]
      }
      swipe_sessions: {
        Row: {
          id: string
          couple_id: string
          created_by: string | null
          status: 'ativa' | 'encerrada'
          source: string
          filters: Json
          title_ids: string[]
          created_at: string
          ended_at: string | null
        }
        Insert: { id?: string; couple_id: string; created_by?: string | null; source?: string; filters?: Json; title_ids?: string[] }
        Update: { status?: 'ativa' | 'encerrada'; ended_at?: string | null; title_ids?: string[] }
        Relationships: []
      }
      swipe_votes: {
        Row: { session_id: string; user_id: string; title_id: string; liked: boolean } & Timestamps
        Insert: { session_id: string; user_id?: string; title_id: string; liked: boolean }
        Update: never
        Relationships: []
      }
      swipe_matches: {
        Row: { session_id: string; title_id: string } & Timestamps
        Insert: never
        Update: never
        Relationships: [
          { foreignKeyName: 'swipe_matches_title_id_fkey'; columns: ['title_id']; isOneToOne: false; referencedRelation: 'titles'; referencedColumns: ['id'] },
        ]
      }
      activity: {
        Row: {
          id: string
          couple_id: string | null
          actor_id: string | null
          type: string
          title_id: string | null
          data: Json
        } & Timestamps
        Insert: never
        Update: never
        Relationships: [
          { foreignKeyName: 'activity_title_id_fkey'; columns: ['title_id']; isOneToOne: false; referencedRelation: 'titles'; referencedColumns: ['id'] },
        ]
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      create_couple: { Args: { couple_name?: string | null }; Returns: Database['public']['Tables']['couples']['Row'] }
      join_couple: { Args: { code: string }; Returns: Database['public']['Tables']['couples']['Row'] }
      leave_couple: { Args: Record<string, never>; Returns: undefined }
      regenerate_invite_code: { Args: Record<string, never>; Returns: string }
      my_couple_id: { Args: Record<string, never>; Returns: string }
      partner_id: { Args: Record<string, never>; Returns: string }
    }
    Enums: {
      list_status: 'quero_ver' | 'assistindo' | 'ja_vi'
      media_type: 'movie' | 'tv'
    }
    CompositeTypes: { [_ in never]: never }
  }
}

type PublicSchema = Database['public']
export type Tables<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row']
export type TablesInsert<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Insert']
export type TablesUpdate<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Update']
export type Enums<T extends keyof PublicSchema['Enums']> = PublicSchema['Enums'][T]
