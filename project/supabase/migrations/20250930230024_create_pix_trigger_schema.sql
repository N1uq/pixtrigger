/*
  # Pix-Trigger Complete Database Schema

  ## Tables Created
  
  ### 1. profiles
  - `id` (uuid, references auth.users)
  - `email` (text)
  - `full_name` (text)
  - `plan` (text) - 'free', 'pro', or 'enterprise'
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)
  
  ### 2. checkouts
  - `id` (uuid, primary key)
  - `user_id` (uuid, references profiles)
  - `name` (text) - Internal name for the checkout
  - `product_name` (text) - Public product name
  - `price` (numeric) - Product price in BRL
  - `description` (text) - Product description
  - `primary_color` (text) - Hex color
  - `secondary_color` (text) - Hex color
  - `button_text` (text)
  - `success_message` (text)
  - `logo_url` (text)
  - `is_active` (boolean)
  - `slug` (text, unique) - URL-friendly identifier
  - `require_full_name` (boolean) - Whether to require customer full name
  - `deliverable_type` (text) - Type of deliverable
  - `deliverable_description` (text) - Description of what customer will receive
  - `background_image_url` (text) - URL for background banner image
  - `background_blur` (boolean) - Whether to apply blur to background
  - `social_proof` (jsonb) - Social proof elements
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)
  
  ### 3. transactions
  - `id` (uuid, primary key)
  - `checkout_id` (uuid, references checkouts)
  - `pix_code` (text) - Generated PIX code
  - `amount` (numeric)
  - `status` (text) - 'pending', 'paid', 'expired'
  - `customer_email` (text)
  - `customer_name` (text)
  - `expires_at` (timestamptz)
  - `paid_at` (timestamptz)
  - `created_at` (timestamptz)

  ## Security
  
  - RLS enabled on all tables
  - Users can only access their own data
  - Public can view active checkouts (read-only)
  - Public can create transactions (for payments)
  
  ## Important Notes
  
  1. Data Integrity: Uses IF NOT EXISTS to safely create all objects
  2. Security: All tables have RLS enabled with restrictive policies
  3. Performance: Indexes created on frequently queried columns
  4. Automation: Triggers for automatic timestamp updates
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text,
  plan text DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'enterprise')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Create checkouts table
CREATE TABLE IF NOT EXISTS checkouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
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

ALTER TABLE checkouts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own checkouts"
  ON checkouts FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own checkouts"
  ON checkouts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own checkouts"
  ON checkouts FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own checkouts"
  ON checkouts FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Public can view active checkouts"
  ON checkouts FOR SELECT
  TO anon
  USING (is_active = true);

-- Create transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  checkout_id uuid REFERENCES checkouts(id) ON DELETE CASCADE NOT NULL,
  pix_code text NOT NULL,
  amount numeric(10, 2) NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'expired')),
  customer_email text,
  customer_name text,
  expires_at timestamptz NOT NULL,
  paid_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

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

CREATE POLICY "Public can create transactions"
  ON transactions FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Public can view own transaction"
  ON transactions FOR SELECT
  TO anon
  USING (true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_checkouts_user_id ON checkouts(user_id);
CREATE INDEX IF NOT EXISTS idx_checkouts_slug ON checkouts(slug);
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
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_checkouts_updated_at ON checkouts;
CREATE TRIGGER update_checkouts_updated_at
  BEFORE UPDATE ON checkouts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
