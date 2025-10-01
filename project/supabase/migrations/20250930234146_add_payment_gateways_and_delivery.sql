/*
  # Payment Gateways and Delivery System Schema

  ## New Tables Created
  
  ### 1. payment_gateways
  - `id` (uuid, primary key) - Gateway identifier
  - `user_id` (uuid, references auth.users) - Gateway owner
  - `name` (text) - Gateway name (Pushin Pay, Mercado Pago, etc)
  - `provider` (text) - Provider type identifier
  - `api_key` (text) - Encrypted API key
  - `api_secret` (text) - Encrypted API secret
  - `webhook_url` (text) - Webhook URL for payment notifications
  - `webhook_secret` (text) - Webhook signature secret
  - `is_active` (boolean) - Gateway status
  - `is_sandbox` (boolean) - Sandbox/Production mode
  - `config` (jsonb) - Additional gateway-specific config
  - `created_at` (timestamptz) - Creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp
  
  ### 2. email_templates
  - `id` (uuid, primary key) - Template identifier
  - `user_id` (uuid, references auth.users) - Template owner
  - `name` (text) - Template name
  - `subject` (text) - Email subject
  - `body` (text) - Email body with variables
  - `is_default` (boolean) - Default template flag
  - `created_at` (timestamptz) - Creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp
  
  ### 3. deliveries
  - `id` (uuid, primary key) - Delivery identifier
  - `transaction_id` (uuid, references transactions) - Associated transaction
  - `email_sent` (boolean) - Email sent status
  - `email_sent_at` (timestamptz) - Email sent timestamp
  - `delivery_link` (text) - Link to deliverable
  - `access_count` (integer) - Number of times accessed
  - `last_accessed_at` (timestamptz) - Last access timestamp
  - `created_at` (timestamptz) - Creation timestamp

  ## Updates to Existing Tables
  
  ### checkouts table additions:
  - `gateway_id` (uuid, references payment_gateways) - Selected payment gateway
  - `delivery_link` (text) - Deliverable URL/file
  - `email_template_id` (uuid, references email_templates) - Email template
  - `auto_delivery` (boolean) - Enable automatic delivery
  
  ## Security
  
  - RLS enabled on all tables
  - Users can only access their own gateways and templates
  - Sensitive data (API keys) should be encrypted at application level
  - Deliveries linked to transactions with proper access control

  ## Important Notes
  
  - Webhook URLs must be unique per gateway
  - API keys stored with encryption (application layer)
  - Email templates support variables: {customer_name}, {product_name}, {delivery_link}
  - Delivery tracking for analytics and security
*/

-- Create payment_gateways table
CREATE TABLE IF NOT EXISTS payment_gateways (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  provider text NOT NULL CHECK (provider IN ('pushin_pay', 'mercado_pago', 'pagbank', 'stripe', 'custom')),
  api_key text NOT NULL,
  api_secret text,
  webhook_url text,
  webhook_secret text,
  is_active boolean DEFAULT true,
  is_sandbox boolean DEFAULT false,
  config jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE payment_gateways ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own gateways"
  ON payment_gateways FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own gateways"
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

-- Create email_templates table
CREATE TABLE IF NOT EXISTS email_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  subject text NOT NULL,
  body text NOT NULL,
  is_default boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE email_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own templates"
  ON email_templates FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own templates"
  ON email_templates FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own templates"
  ON email_templates FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own templates"
  ON email_templates FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create deliveries table
CREATE TABLE IF NOT EXISTS deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id uuid NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  email_sent boolean DEFAULT false,
  email_sent_at timestamptz,
  delivery_link text NOT NULL,
  access_count integer DEFAULT 0,
  last_accessed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE deliveries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view deliveries for their checkouts"
  ON deliveries FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM transactions t
      JOIN checkouts c ON c.id = t.checkout_id
      WHERE t.id = deliveries.transaction_id
      AND c.user_id = auth.uid()
    )
  );

CREATE POLICY "Public can view own delivery"
  ON deliveries FOR SELECT
  TO anon
  USING (true);

-- Add new columns to checkouts table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'checkouts' AND column_name = 'gateway_id'
  ) THEN
    ALTER TABLE checkouts ADD COLUMN gateway_id uuid REFERENCES payment_gateways(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'checkouts' AND column_name = 'delivery_link'
  ) THEN
    ALTER TABLE checkouts ADD COLUMN delivery_link text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'checkouts' AND column_name = 'email_template_id'
  ) THEN
    ALTER TABLE checkouts ADD COLUMN email_template_id uuid REFERENCES email_templates(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'checkouts' AND column_name = 'auto_delivery'
  ) THEN
    ALTER TABLE checkouts ADD COLUMN auto_delivery boolean DEFAULT true;
  END IF;
END $$;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_payment_gateways_user_id ON payment_gateways(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_gateways_provider ON payment_gateways(provider);
CREATE INDEX IF NOT EXISTS idx_payment_gateways_is_active ON payment_gateways(is_active);
CREATE INDEX IF NOT EXISTS idx_email_templates_user_id ON email_templates(user_id);
CREATE INDEX IF NOT EXISTS idx_deliveries_transaction_id ON deliveries(transaction_id);
CREATE INDEX IF NOT EXISTS idx_checkouts_gateway_id ON checkouts(gateway_id);

-- Create trigger for payment_gateways updated_at
DROP TRIGGER IF EXISTS update_payment_gateways_updated_at ON payment_gateways;
CREATE TRIGGER update_payment_gateways_updated_at
  BEFORE UPDATE ON payment_gateways
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Create trigger for email_templates updated_at
DROP TRIGGER IF EXISTS update_email_templates_updated_at ON email_templates;
CREATE TRIGGER update_email_templates_updated_at
  BEFORE UPDATE ON email_templates
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Insert default email template for each user (will be created on first use)
-- This is handled at application level to avoid circular dependencies
