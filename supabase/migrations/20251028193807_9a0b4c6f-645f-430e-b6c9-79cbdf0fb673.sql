-- Fix Security Issues: Add authorization checks and cleanup

-- 1. Add authorization check to consume_credit function
CREATE OR REPLACE FUNCTION public.consume_credit(
  p_user_id UUID,
  p_credit_type TEXT,
  p_metadata JSONB DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_credits_remaining INTEGER;
  v_new_balance INTEGER;
BEGIN
  -- SECURITY: Verify caller is consuming their own credits
  IF p_user_id != auth.uid() THEN
    RAISE EXCEPTION 'Unauthorized: Cannot consume credits for other users';
  END IF;

  -- Verificar se precisa resetar créditos
  PERFORM public.reset_monthly_credits();
  
  -- Obter saldo atual
  SELECT credits_remaining INTO v_credits_remaining
  FROM public.user_credits
  WHERE user_id = p_user_id AND credit_type = p_credit_type
  FOR UPDATE;
  
  -- Se não tem créditos ou não existe registro, retorna falso
  IF v_credits_remaining IS NULL OR v_credits_remaining <= 0 THEN
    RETURN FALSE;
  END IF;
  
  -- Consumir 1 crédito
  UPDATE public.user_credits
  SET 
    credits_remaining = credits_remaining - 1,
    updated_at = NOW()
  WHERE user_id = p_user_id AND credit_type = p_credit_type
  RETURNING credits_remaining INTO v_new_balance;
  
  -- Registrar transação
  INSERT INTO public.credit_transactions (
    user_id, credit_type, transaction_type, amount, balance_after, description, metadata
  ) VALUES (
    p_user_id, p_credit_type, 'usage', -1, v_new_balance, 'Crédito consumido', p_metadata
  );
  
  RETURN TRUE;
END;
$$;

-- 2. Add authorization check to initialize_user_credits
CREATE OR REPLACE FUNCTION public.initialize_user_credits(p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- SECURITY: Only allow initialization for authenticated user or from trigger
  -- Allow if called during user creation (auth.uid() may be null in trigger context)
  -- or if user is initializing their own credits
  IF auth.uid() IS NOT NULL AND p_user_id != auth.uid() THEN
    RAISE EXCEPTION 'Unauthorized: Cannot initialize credits for other users';
  END IF;

  -- Pool único de 50 créditos mensais para todas as funcionalidades
  INSERT INTO public.user_credits (user_id, credit_type, credits_remaining, credits_total, reset_date)
  VALUES (p_user_id, 'geral', 50, 50, NOW() + INTERVAL '1 month')
  ON CONFLICT (user_id, credit_type) DO UPDATE
  SET credits_total = 50,
      credits_remaining = GREATEST(public.user_credits.credits_remaining, 50);
END;
$$;

-- 3. Drop deprecated rate_limits table
DROP TABLE IF EXISTS public.rate_limits;

-- 4. Drop the cleanup function that's no longer needed
DROP FUNCTION IF EXISTS public.cleanup_old_rate_limits();

COMMENT ON FUNCTION public.consume_credit IS 'Consumes one credit for a user with authorization check';
COMMENT ON FUNCTION public.initialize_user_credits IS 'Initializes credits for a new user with authorization check';