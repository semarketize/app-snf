-- Atualizar função para inicializar créditos com pool único de 50 créditos
CREATE OR REPLACE FUNCTION public.initialize_user_credits(p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Pool único de 50 créditos mensais para todas as funcionalidades
  INSERT INTO public.user_credits (user_id, credit_type, credits_remaining, credits_total, reset_date)
  VALUES (p_user_id, 'geral', 50, 50, NOW() + INTERVAL '1 month')
  ON CONFLICT (user_id, credit_type) DO UPDATE
  SET credits_total = 50,
      credits_remaining = GREATEST(public.user_credits.credits_remaining, 50);
END;
$$;

-- Atualizar ou criar créditos para todos os usuários existentes
DO $$
DECLARE
  user_record RECORD;
BEGIN
  -- Para cada perfil existente
  FOR user_record IN SELECT id FROM public.profiles LOOP
    -- Deletar créditos antigos específicos por tipo
    DELETE FROM public.user_credits 
    WHERE user_id = user_record.id 
    AND credit_type IN ('plano_marketing', 'avaliacao_instagram', 'campanha_vse');
    
    -- Criar o novo pool de 50 créditos
    INSERT INTO public.user_credits (user_id, credit_type, credits_remaining, credits_total, reset_date)
    VALUES (user_record.id, 'geral', 50, 50, NOW() + INTERVAL '1 month')
    ON CONFLICT (user_id, credit_type) DO UPDATE
    SET credits_total = 50,
        credits_remaining = GREATEST(public.user_credits.credits_remaining, 50),
        reset_date = NOW() + INTERVAL '1 month';
  END LOOP;
END $$;