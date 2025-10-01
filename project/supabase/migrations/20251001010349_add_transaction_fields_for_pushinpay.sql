/*
  # Add fields for Pushin Pay integration

  ## Changes to transactions table
  
  ### New Columns:
  - `qr_code_base64` (text) - QR Code image in base64 format
  - `customer_document` (text) - Customer CPF/CNPJ
  - `external_id` (text) - Pushin Pay payment ID for webhook matching
  - `paid_at` (timestamptz) - Timestamp when payment was confirmed
  
  ## Indexes
  
  - Add index on external_id for fast webhook lookups
  
  ## Notes
  
  - external_id is crucial for webhook processing
  - qr_code_base64 allows displaying QR code without regenerating
  - customer_document may be required by some payment gateways
*/

-- Add new columns to transactions table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'transactions' AND column_name = 'qr_code_base64'
  ) THEN
    ALTER TABLE transactions ADD COLUMN qr_code_base64 text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'transactions' AND column_name = 'customer_document'
  ) THEN
    ALTER TABLE transactions ADD COLUMN customer_document text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'transactions' AND column_name = 'external_id'
  ) THEN
    ALTER TABLE transactions ADD COLUMN external_id text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'transactions' AND column_name = 'paid_at'
  ) THEN
    ALTER TABLE transactions ADD COLUMN paid_at timestamptz;
  END IF;
END $$;

-- Create index on external_id for fast webhook lookups
CREATE INDEX IF NOT EXISTS idx_transactions_external_id ON transactions(external_id);

-- Create index on status for analytics queries
CREATE INDEX IF NOT EXISTS idx_transactions_status ON transactions(status);

-- Add updated_at if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'transactions' AND column_name = 'updated_at'
  ) THEN
    ALTER TABLE transactions ADD COLUMN updated_at timestamptz DEFAULT now();
  END IF;
END $$;

-- Create trigger for transactions updated_at
DROP TRIGGER IF EXISTS update_transactions_updated_at ON transactions;
CREATE TRIGGER update_transactions_updated_at
  BEFORE UPDATE ON transactions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
