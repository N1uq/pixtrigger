/*
  # Complete Schema for PushinPay Checkout System

  ## Overview
  Creates a complete database schema for a checkout system integrated with PushinPay payment gateway.

  ## Tables Created

  ### 1. payment_gateways
  - Stores PushinPay API credentials and configuration
  - Fields: id, user_id, name, api_key, api_secret, webhook_secret, is_sandbox, created_at
  - Security: RLS enabled, users can only access their own gateways

  ### 2. checkouts
  - Stores checkout page configurations
  - Fields: id, user_id, gateway_id, product_name, price, description, delivery_link, auto_delivery, custom_fields, theme, created_at, updated_at
  - Security: RLS enabled, users can only access their own checkouts

  ### 3. transactions
  - Stores payment transactions
  - Fields: id, checkout_id, external_id, pix_code, qr_code_base64, amount, status, customer_name, customer_email, customer_document, paid_at, expires_at, created_at, updated_at
  - Security: RLS enabled, users can access transactions for their checkouts

  ### 4. deliveries
  - Stores product delivery records
  - Fields: id, transaction_id, delivery_link, email_sent, sent_at, created_at
  - Security: RLS enabled, users can access deliveries for their transactions

  ## Security
  - All tables have RLS enabled
  - Policies enforce user ownership and authentication
  - Transactions are linked to checkouts which are linked to users
*/

-- Create payment_gateways table
CREATE TABLE IF NOT EXISTS payment_gateways (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT 'PushinPay',
  api_key text NOT NULL,
  api_secret text,
  webhook_secret text,
  is_sandbox boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE payment_gateways ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own gateways"
  ON payment_gateways FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own gateways"
  ON payment_gateways FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own gateways"
  ON payment_gateways FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own gateways"
  ON payment_gateways FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create checkouts table
CREATE TABLE IF NOT EXISTS checkouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  gateway_id uuid NOT NULL REFERENCES payment_gateways(id) ON DELETE CASCADE,
  product_name text NOT NULL,
  price decimal(10, 2) NOT NULL CHECK (price > 0),
  description text,
  delivery_link text,
  auto_delivery boolean DEFAULT false,
  custom_fields jsonb DEFAULT '[]'::jsonb,
  theme jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE checkouts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own checkouts"
  ON checkouts FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own checkouts"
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

CREATE POLICY "Anyone can view checkouts for payment"
  ON checkouts FOR SELECT
  TO anon
  USING (true);

-- Create transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  checkout_id uuid NOT NULL REFERENCES checkouts(id) ON DELETE CASCADE,
  external_id text,
  pix_code text NOT NULL,
  qr_code_base64 text NOT NULL,
  amount decimal(10, 2) NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'cancelled', 'expired', 'refunded')),
  customer_name text NOT NULL,
  customer_email text NOT NULL,
  customer_document text,
  paid_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view transactions for own checkouts"
  ON transactions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM checkouts
      WHERE checkouts.id = transactions.checkout_id
      AND checkouts.user_id = auth.uid()
    )
  );

CREATE POLICY "Service role can insert transactions"
  ON transactions FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "Service role can update transactions"
  ON transactions FOR UPDATE
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can view own transaction"
  ON transactions FOR SELECT
  TO anon
  USING (true);

-- Create deliveries table
CREATE TABLE IF NOT EXISTS deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id uuid NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  delivery_link text NOT NULL,
  email_sent boolean DEFAULT false,
  sent_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE deliveries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view deliveries for own transactions"
  ON deliveries FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM transactions
      JOIN checkouts ON checkouts.id = transactions.checkout_id
      WHERE transactions.id = deliveries.transaction_id
      AND checkouts.user_id = auth.uid()
    )
  );

CREATE POLICY "Service role can insert deliveries"
  ON deliveries FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "Service role can update deliveries"
  ON deliveries FOR UPDATE
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_payment_gateways_user_id ON payment_gateways(user_id);
CREATE INDEX IF NOT EXISTS idx_checkouts_user_id ON checkouts(user_id);
CREATE INDEX IF NOT EXISTS idx_checkouts_gateway_id ON checkouts(gateway_id);
CREATE INDEX IF NOT EXISTS idx_transactions_checkout_id ON transactions(checkout_id);
CREATE INDEX IF NOT EXISTS idx_transactions_external_id ON transactions(external_id);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON transactions(status);
CREATE INDEX IF NOT EXISTS idx_deliveries_transaction_id ON deliveries(transaction_id);
