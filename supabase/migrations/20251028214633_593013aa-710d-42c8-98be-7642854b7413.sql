-- Create a secure configuration table for the encryption key
CREATE TABLE IF NOT EXISTS public.secure_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,
  value TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on secure_config table
ALTER TABLE public.secure_config ENABLE ROW LEVEL SECURITY;

-- Create a policy that only allows SECURITY DEFINER functions to read
CREATE POLICY "Only functions can read secure config"
  ON public.secure_config
  FOR SELECT
  USING (false); -- No direct access, only through SECURITY DEFINER functions

-- Insert the encryption key (this will be done once manually by admin)
-- The actual key should be inserted separately after migration

-- Update encrypt_pii function to retrieve key from secure_config
CREATE OR REPLACE FUNCTION public.encrypt_pii(plaintext text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  encryption_key text;
BEGIN
  IF plaintext IS NULL OR plaintext = '' THEN
    RETURN NULL;
  END IF;
  
  -- Retrieve encryption key from secure config
  SELECT value INTO encryption_key
  FROM public.secure_config
  WHERE key = 'pii_encryption_key'
  LIMIT 1;
  
  IF encryption_key IS NULL THEN
    RAISE EXCEPTION 'Encryption key not configured';
  END IF;
  
  RETURN encode(pgp_sym_encrypt(plaintext, encryption_key), 'base64');
END;
$$;

-- Update decrypt_pii function to retrieve key from secure_config  
CREATE OR REPLACE FUNCTION public.decrypt_pii(ciphertext text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  encryption_key text;
BEGIN
  IF ciphertext IS NULL OR ciphertext = '' THEN
    RETURN NULL;
  END IF;
  
  -- Retrieve encryption key from secure config
  SELECT value INTO encryption_key
  FROM public.secure_config
  WHERE key = 'pii_encryption_key'
  LIMIT 1;
  
  IF encryption_key IS NULL THEN
    RAISE EXCEPTION 'Encryption key not configured';
  END IF;
  
  RETURN pgp_sym_decrypt(decode(ciphertext, 'base64'), encryption_key);
EXCEPTION
  WHEN OTHERS THEN
    RETURN NULL;
END;
$$;