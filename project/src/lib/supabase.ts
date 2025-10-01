import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          plan: 'free' | 'pro' | 'enterprise';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          plan?: 'free' | 'pro' | 'enterprise';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          plan?: 'free' | 'pro' | 'enterprise';
          created_at?: string;
          updated_at?: string;
        };
      };
      checkouts: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          product_name: string;
          price: number;
          description: string;
          primary_color: string;
          secondary_color: string;
          button_text: string;
          success_message: string;
          logo_url: string | null;
          is_active: boolean;
          slug: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          product_name: string;
          price: number;
          description?: string;
          primary_color?: string;
          secondary_color?: string;
          button_text?: string;
          success_message?: string;
          logo_url?: string | null;
          is_active?: boolean;
          slug: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          product_name?: string;
          price?: number;
          description?: string;
          primary_color?: string;
          secondary_color?: string;
          button_text?: string;
          success_message?: string;
          logo_url?: string | null;
          is_active?: boolean;
          slug?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      transactions: {
        Row: {
          id: string;
          checkout_id: string;
          pix_code: string;
          amount: number;
          status: 'pending' | 'paid' | 'expired';
          customer_email: string | null;
          customer_name: string | null;
          expires_at: string;
          paid_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          checkout_id: string;
          pix_code: string;
          amount: number;
          status?: 'pending' | 'paid' | 'expired';
          customer_email?: string | null;
          customer_name?: string | null;
          expires_at: string;
          paid_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          checkout_id?: string;
          pix_code?: string;
          amount?: number;
          status?: 'pending' | 'paid' | 'expired';
          customer_email?: string | null;
          customer_name?: string | null;
          expires_at?: string;
          paid_at?: string | null;
          created_at?: string;
        };
      };
    };
  };
};
