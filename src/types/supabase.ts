// src/types/supabase.ts

// Este é um tipo placeholder.
// Em um projeto real, este arquivo seria gerado automaticamente
// usando o comando 'supabase gen types typescript --schema public > src/types/supabase.ts'

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      // Adicione suas tabelas aqui conforme necessário
      profiles: {
        Row: {
          id: string
          username: string | null
          avatar_url: string | null
          full_name: string | null
          updated_at: string | null
        }
        Insert: {
          id: string
          username?: string | null
          avatar_url?: string | null
          full_name?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          username?: string | null
          avatar_url?: string | null
          full_name?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      products: {
        Row: {
          id: string
          name: string
          price: number
          description: string | null
          created_at: string
        }
        Insert: {
          name: string
          price: number
          description?: string | null
        }
        Update: {
          name?: string
          price?: number
          description?: string | null
        }
        Relationships: []
      }
      orders: {
        Row: {
          id: string
          user_id: string
          product_id: string
          quantity: number
          status: string
          created_at: string
        }
        Insert: {
          user_id: string
          product_id: string
          quantity: number
          status?: string
        }
        Update: {
          quantity?: number
          status?: string
        }
        Relationships: []
      }
      // ... outras tabelas
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}