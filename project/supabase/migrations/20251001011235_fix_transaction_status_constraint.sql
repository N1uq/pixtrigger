/*
  # Fix transaction status constraint
  
  ## Changes
  
  - Update status check constraint to include all possible statuses:
    - pending: Pagamento criado aguardando confirmação
    - paid: Pagamento confirmado
    - expired: Pagamento expirado
    - cancelled: Pagamento cancelado
    - refunded: Pagamento reembolsado
*/

-- Drop existing constraint
ALTER TABLE transactions DROP CONSTRAINT IF EXISTS transactions_status_check;

-- Add new constraint with all statuses
ALTER TABLE transactions ADD CONSTRAINT transactions_status_check 
  CHECK (status = ANY (ARRAY[
    'pending'::text, 
    'paid'::text, 
    'expired'::text,
    'cancelled'::text,
    'refunded'::text
  ]));
