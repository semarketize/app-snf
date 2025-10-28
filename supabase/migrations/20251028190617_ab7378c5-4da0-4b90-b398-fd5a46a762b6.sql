-- Criar tabela de créditos de usuários
CREATE TABLE IF NOT EXISTS public.user_credits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  credit_type TEXT NOT NULL,
  credits_remaining INTEGER NOT NULL DEFAULT 0,
  credits_total INTEGER NOT NULL DEFAULT 0,
  reset_date TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(user_id, credit_type)
);

-- Habilitar RLS
ALTER TABLE public.user_credits ENABLE ROW LEVEL SECURITY;

-- Políticas RLS
CREATE POLICY "Usuários podem ver seus próprios créditos"
  ON public.user_credits FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Sistema pode inserir créditos"
  ON public.user_credits FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Sistema pode atualizar créditos"
  ON public.user_credits FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- Criar tabela de transações de créditos
CREATE TABLE IF NOT EXISTS public.credit_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  credit_type TEXT NOT NULL,
  transaction_type TEXT NOT NULL,
  amount INTEGER NOT NULL,
  balance_after INTEGER NOT NULL,
  description TEXT,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Habilitar RLS
ALTER TABLE public.credit_transactions ENABLE ROW LEVEL SECURITY;

-- Políticas RLS
CREATE POLICY "Usuários podem ver suas próprias transações"
  ON public.credit_transactions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Sistema pode inserir transações"
  ON public.credit_transactions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Função para inicializar créditos de um usuário
CREATE OR REPLACE FUNCTION public.initialize_user_credits(p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Planos de Marketing: 5 por mês
  INSERT INTO public.user_credits (user_id, credit_type, credits_remaining, credits_total, reset_date)
  VALUES (p_user_id, 'plano_marketing', 5, 5, NOW() + INTERVAL '1 month')
  ON CONFLICT (user_id, credit_type) DO NOTHING;
  
  -- Avaliações Instagram: 5 por mês
  INSERT INTO public.user_credits (user_id, credit_type, credits_remaining, credits_total, reset_date)
  VALUES (p_user_id, 'avaliacao_instagram', 5, 5, NOW() + INTERVAL '1 month')
  ON CONFLICT (user_id, credit_type) DO NOTHING;
  
  -- Campanhas VSE: 10 por mês
  INSERT INTO public.user_credits (user_id, credit_type, credits_remaining, credits_total, reset_date)
  VALUES (p_user_id, 'campanha_vse', 10, 10, NOW() + INTERVAL '1 month')
  ON CONFLICT (user_id, credit_type) DO NOTHING;
END;
$$;

-- Função para resetar créditos mensais
CREATE OR REPLACE FUNCTION public.reset_monthly_credits()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Registrar transações de reset antes de atualizar
  INSERT INTO public.credit_transactions (user_id, credit_type, transaction_type, amount, balance_after, description)
  SELECT 
    user_id,
    credit_type,
    'monthly_reset',
    credits_total,
    credits_total,
    'Reset mensal de créditos'
  FROM public.user_credits
  WHERE reset_date <= NOW();

  -- Resetar créditos que passaram da data de reset
  UPDATE public.user_credits
  SET 
    credits_remaining = credits_total,
    reset_date = reset_date + INTERVAL '1 month',
    updated_at = NOW()
  WHERE reset_date <= NOW();
END;
$$;

-- Função para consumir crédito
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

-- Função trigger para inicializar créditos ao criar perfil
CREATE OR REPLACE FUNCTION public.trigger_initialize_credits()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  PERFORM public.initialize_user_credits(NEW.id);
  RETURN NEW;
END;
$$;

-- Trigger para inicializar créditos quando novo usuário é criado
DROP TRIGGER IF EXISTS on_user_profile_created_initialize_credits ON public.profiles;
CREATE TRIGGER on_user_profile_created_initialize_credits
  AFTER INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.trigger_initialize_credits();

-- Inicializar créditos para usuários existentes
DO $$
DECLARE
  user_record RECORD;
BEGIN
  FOR user_record IN SELECT id FROM public.profiles LOOP
    PERFORM public.initialize_user_credits(user_record.id);
  END LOOP;
END $$;