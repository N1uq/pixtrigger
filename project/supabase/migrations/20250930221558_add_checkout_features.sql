/*
  # Add new checkout features

  ## Changes
  
  1. Add new columns to checkouts table:
    - `require_full_name` (boolean) - Whether to require customer full name
    - `deliverable_type` (text) - Type of deliverable (e.g., 'digital', 'physical', 'service')
    - `deliverable_description` (text) - Description of what customer will receive
    - `background_image_url` (text) - URL for background banner image
    - `background_blur` (boolean) - Whether to apply blur to background
    - `social_proof` (jsonb) - Social proof elements (reviews, badges, guarantees)
  
  2. Security
    - Maintain existing RLS policies
*/

-- Add new columns to checkouts table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'checkouts' AND column_name = 'require_full_name'
  ) THEN
    ALTER TABLE checkouts ADD COLUMN require_full_name boolean DEFAULT true;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'checkouts' AND column_name = 'deliverable_type'
  ) THEN
    ALTER TABLE checkouts ADD COLUMN deliverable_type text DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'checkouts' AND column_name = 'deliverable_description'
  ) THEN
    ALTER TABLE checkouts ADD COLUMN deliverable_description text DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'checkouts' AND column_name = 'background_image_url'
  ) THEN
    ALTER TABLE checkouts ADD COLUMN background_image_url text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'checkouts' AND column_name = 'background_blur'
  ) THEN
    ALTER TABLE checkouts ADD COLUMN background_blur boolean DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'checkouts' AND column_name = 'social_proof'
  ) THEN
    ALTER TABLE checkouts ADD COLUMN social_proof jsonb DEFAULT '{"reviews": [], "badges": [], "guarantee": ""}'::jsonb;
  END IF;
END $$;