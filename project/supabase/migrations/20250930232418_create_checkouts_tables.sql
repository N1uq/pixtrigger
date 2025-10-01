/*
  # Create Checkouts Database Schema

  ## Overview
  This migration creates the checkouts and transactions tables with proper foreign key constraints.

  ## Tables Created
  
  ### 1. checkouts
  - `id` (uuid, primary key) - Unique checkout identifier
  - `user_id` (uuid, references auth.users) - Owner of the checkout
  - `name` (text) - Internal name for the checkout
  - `product_name` (text) - Public product name displayed to customers
  - `price` (numeric) - Product price in BRL
  - `description` (text) - Product description
  - `primary_color` (text) - Primary brand color (hex)
  - `secondary_color` (text) - Secondary brand color (hex)
  - `button_text` (text) - Call-to-action button text
  - `success_message` (text) - Message shown after successful payment
  - `logo_url` (text) - URL to brand logo
  - `is_active` (boolean) - Whether checkout is currently active
  - `slug` (text, unique) - URL-friendly identifier
  - `require_full_name` (boolean) - Require customer full name
  - `deliverable_type` (text) - Type of deliverable
  - `deliverable_description` (text) - What customer will receive
  - `background_image_url` (text) - Background banner image
  - `background_blur` (boolean) - Apply blur to background
  - `social_proof` (jsonb) - Social proof elements (reviews, badges, guarantees)
  - `created_at` (timestamptz) - Record creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp
  
  ### 2. transactions
  - `id` (uuid, primary key) - Unique transaction identifier
  - `checkout_id` (uuid, references checkouts) - Associated checkout
  - `pix_code` (text) - Generated PIX payment code
  - `amount` (numeric) - Transaction amount in BRL
  - `status` (text) - Payment status: 'pending', 'paid', 'expired'
  - `customer_email` (text) - Customer email address
  - `customer_name` (text) - Customer full name
  - `expires_at` (timestamptz) - Payment expiration time
  - `paid_at` (timestamptz) - Payment completion timestamp
  - `created_at` (timestamptz) - Transaction creation timestamp

  ## Security
  
  1. RLS Policies for checkouts:
    - Authenticated users can view their own checkouts
    - Authenticated users can create checkouts (with user_id = auth.uid())
    - Authenticated users can update their own checkouts
    - Authenticated users can delete their own checkouts
    - Anonymous users can view active checkouts (for public checkout pages)
  
  2. RLS Policies for transactions:
    - Authenticated users can view transactions for their checkouts
    - Anonymous users can create transactions (for payments)
    - Anonymous users can view transactions (for payment status)

  ## Important Notes
  
  - All tables have RLS enabled for security
  - Foreign keys use CASCADE delete to maintain referential integrity
  - Indexes are created on frequently queried columns for performance
  - Default values are provided for better user experience
  - Timestamps are automatically managed with triggers
*/

-- Create checkouts table
CREATE TABLE IF NOT EXISTS checkouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  product_name text NOT NULL,
  price numeric(10, 2) NOT NULL CHECK (price >= 0),
  description text DEFAULT '',
  primary_color text DEFAULT '#3B82F6',
  secondary_color text DEFAULT '#1D4ED8',
  button_text text DEFAULT 'Copiar Código PIX',
  success_message text DEFAULT 'Obrigado pela compra! Verifique seu email.',
  logo_url text,
  is_active boolean DEFAULT true,
  slug text UNIQUE NOT NULL,
  require_full_name boolean DEFAULT true,
  deliverable_type text DEFAULT '',
  deliverable_description text DEFAULT '',
  background_image_url text,
  background_blur boolean DEFAULT false,
  social_proof jsonb DEFAULT '{"reviews": [], "badges": [], "guarantee": ""}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS on checkouts
ALTER TABLE checkouts ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for checkouts
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'checkouts' AND policyname = 'Users can view own checkouts'
  ) THEN
    CREATE POLICY "Users can view own checkouts"
      ON checkouts FOR SELECT
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'checkouts' AND policyname = 'Users can create own checkouts'
  ) THEN
    CREATE POLICY "Users can create own checkouts"
      ON checkouts FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'checkouts' AND policyname = 'Users can update own checkouts'
  ) THEN
    CREATE POLICY "Users can update own checkouts"
      ON checkouts FOR UPDATE
      TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'checkouts' AND policyname = 'Users can delete own checkouts'
  ) THEN
    CREATE POLICY "Users can delete own checkouts"
      ON checkouts FOR DELETE
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'checkouts' AND policyname = 'Public can view active checkouts'
  ) THEN
    CREATE POLICY "Public can view active checkouts"
      ON checkouts FOR SELECT
      TO anon
      USING (is_active = true);
  END IF;
END $$;

-- Create transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  checkout_id uuid NOT NULL REFERENCES checkouts(id) ON DELETE CASCADE,
  pix_code text NOT NULL,
  amount numeric(10, 2) NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'expired')),
  customer_email text,
  customer_name text,
  expires_at timestamptz NOT NULL,
  paid_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS on transactions
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for transactions
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'transactions' AND policyname = 'Users can view transactions for their checkouts'
  ) THEN
    CREATE POLICY "Users can view transactions for their checkouts"
      ON transactions FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM checkouts
          WHERE checkouts.id = transactions.checkout_id
          AND checkouts.user_id = auth.uid()
        )
      );
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'transactions' AND policyname = 'Public can create transactions'
  ) THEN
    CREATE POLICY "Public can create transactions"
      ON transactions FOR INSERT
      TO anon
      WITH CHECK (true);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'transactions' AND policyname = 'Public can view own transaction'
  ) THEN
    CREATE POLICY "Public can view own transaction"
      ON transactions FOR SELECT
      TO anon
      USING (true);
  END IF;
END $$;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_checkouts_user_id ON checkouts(user_id);
CREATE INDEX IF NOT EXISTS idx_checkouts_slug ON checkouts(slug);
CREATE INDEX IF NOT EXISTS idx_checkouts_is_active ON checkouts(is_active);
CREATE INDEX IF NOT EXISTS idx_transactions_checkout_id ON transactions(checkout_id);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON transactions(status);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
DROP TRIGGER IF EXISTS update_checkouts_updated_at ON checkouts;
CREATE TRIGGER update_checkouts_updated_at
  BEFORE UPDATE ON checkouts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
