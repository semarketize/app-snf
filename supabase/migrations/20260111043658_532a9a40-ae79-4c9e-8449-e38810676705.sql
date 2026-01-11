-- =====================================================
-- SUPER ADMIN PANEL - TABLES AND FUNCTIONS
-- =====================================================

-- 1. Create admin audit logs table for tracking all admin actions
CREATE TABLE public.admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  target_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action_type text NOT NULL,
  action_description text,
  details jsonb DEFAULT '{}',
  ip_address text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Create subscription plans table
CREATE TABLE public.subscription_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  monthly_credits integer NOT NULL DEFAULT 50,
  price decimal(10,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'BRL',
  billing_period text NOT NULL DEFAULT 'monthly',
  features jsonb DEFAULT '[]',
  is_active boolean NOT NULL DEFAULT true,
  is_default boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Create user subscriptions table
CREATE TABLE public.user_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id uuid REFERENCES public.subscription_plans(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'expired', 'pending', 'trial')),
  start_date timestamptz NOT NULL DEFAULT now(),
  end_date timestamptz,
  trial_ends_at timestamptz,
  cancelled_at timestamptz,
  cancelled_by uuid REFERENCES auth.users(id),
  cancellation_reason text,
  payment_method text,
  last_payment_date timestamptz,
  next_billing_date timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- 4. Create system settings table for admin configurations
CREATE TABLE public.system_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  value jsonb NOT NULL,
  description text,
  category text NOT NULL DEFAULT 'general',
  updated_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Add is_active and admin tracking columns to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true,
ADD COLUMN IF NOT EXISTS deactivated_at timestamptz,
ADD COLUMN IF NOT EXISTS deactivated_by uuid REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS last_login_at timestamptz,
ADD COLUMN IF NOT EXISTS login_count integer NOT NULL DEFAULT 0;

-- 6. Create is_super_admin function
CREATE OR REPLACE FUNCTION public.is_super_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = 'super_admin'
  )
$$;

-- 7. Create function to log admin actions
CREATE OR REPLACE FUNCTION public.log_admin_action(
  p_action_type text,
  p_action_description text,
  p_target_user_id uuid DEFAULT NULL,
  p_details jsonb DEFAULT '{}'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_log_id uuid;
BEGIN
  IF NOT public.is_super_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized: Only super admins can log admin actions';
  END IF;

  INSERT INTO public.admin_audit_logs (
    admin_id,
    target_user_id,
    action_type,
    action_description,
    details
  ) VALUES (
    auth.uid(),
    p_target_user_id,
    p_action_type,
    p_action_description,
    p_details
  )
  RETURNING id INTO v_log_id;

  RETURN v_log_id;
END;
$$;

-- 8. Create function to get admin dashboard stats
CREATE OR REPLACE FUNCTION public.get_admin_stats()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_stats jsonb;
BEGIN
  IF NOT public.is_super_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized: Only super admins can view admin stats';
  END IF;

  SELECT jsonb_build_object(
    'total_users', (SELECT COUNT(*) FROM public.profiles),
    'active_users', (SELECT COUNT(*) FROM public.profiles WHERE is_active = true),
    'inactive_users', (SELECT COUNT(*) FROM public.profiles WHERE is_active = false),
    'super_admins', (SELECT COUNT(*) FROM public.user_roles WHERE role = 'super_admin'),
    'admins', (SELECT COUNT(*) FROM public.user_roles WHERE role = 'admin'),
    'total_credits_remaining', (SELECT COALESCE(SUM(credits_remaining), 0) FROM public.user_credits),
    'total_credits_consumed', (SELECT COALESCE(SUM(credits_total - credits_remaining), 0) FROM public.user_credits),
    'total_planos_marketing', (SELECT COUNT(*) FROM public.plano_marketing),
    'total_avaliacoes_instagram', (SELECT COUNT(*) FROM public.avaliacao_instagram),
    'total_roteiros_vse', (SELECT COUNT(*) FROM public.vse_roteiro),
    'total_campanhas_fanometro', (SELECT COUNT(*) FROM public.fanometro),
    'users_today', (SELECT COUNT(*) FROM public.profiles WHERE created_at >= CURRENT_DATE),
    'users_this_week', (SELECT COUNT(*) FROM public.profiles WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'),
    'users_this_month', (SELECT COUNT(*) FROM public.profiles WHERE created_at >= CURRENT_DATE - INTERVAL '30 days')
  ) INTO v_stats;

  RETURN v_stats;
END;
$$;

-- 9. Create function to manage user credits (admin only)
CREATE OR REPLACE FUNCTION public.admin_adjust_credits(
  p_user_id uuid,
  p_amount integer,
  p_operation text,
  p_reason text DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_current_credits integer;
  v_new_credits integer;
  v_credits_total integer;
BEGIN
  IF NOT public.is_super_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized: Only super admins can adjust credits';
  END IF;

  SELECT credits_remaining, credits_total INTO v_current_credits, v_credits_total
  FROM public.user_credits
  WHERE user_id = p_user_id AND credit_type = 'geral'
  FOR UPDATE;

  IF v_current_credits IS NULL THEN
    RAISE EXCEPTION 'User credits not found';
  END IF;

  CASE p_operation
    WHEN 'add' THEN
      v_new_credits := v_current_credits + p_amount;
    WHEN 'remove' THEN
      v_new_credits := GREATEST(0, v_current_credits - p_amount);
    WHEN 'set' THEN
      v_new_credits := p_amount;
    WHEN 'reset' THEN
      v_new_credits := v_credits_total;
    ELSE
      RAISE EXCEPTION 'Invalid operation: %', p_operation;
  END CASE;

  UPDATE public.user_credits
  SET 
    credits_remaining = v_new_credits,
    updated_at = now()
  WHERE user_id = p_user_id AND credit_type = 'geral';

  INSERT INTO public.credit_transactions (
    user_id,
    credit_type,
    transaction_type,
    amount,
    balance_after,
    description,
    metadata
  ) VALUES (
    p_user_id,
    'geral',
    'admin_adjustment',
    CASE p_operation
      WHEN 'add' THEN p_amount
      WHEN 'remove' THEN -p_amount
      WHEN 'set' THEN v_new_credits - v_current_credits
      WHEN 'reset' THEN v_credits_total - v_current_credits
    END,
    v_new_credits,
    COALESCE(p_reason, 'Ajuste administrativo'),
    jsonb_build_object('admin_id', auth.uid(), 'operation', p_operation, 'previous_balance', v_current_credits)
  );

  PERFORM public.log_admin_action(
    'credit_adjustment',
    format('Créditos ajustados: %s %s', p_operation, p_amount),
    p_user_id,
    jsonb_build_object('operation', p_operation, 'amount', p_amount, 'previous', v_current_credits, 'new', v_new_credits)
  );

  RETURN true;
END;
$$;

-- 10. Create function to toggle user status (admin only)
CREATE OR REPLACE FUNCTION public.admin_toggle_user_status(
  p_user_id uuid,
  p_is_active boolean,
  p_reason text DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_super_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized: Only super admins can toggle user status';
  END IF;

  IF p_user_id = auth.uid() AND NOT p_is_active THEN
    RAISE EXCEPTION 'Cannot deactivate your own account';
  END IF;

  UPDATE public.profiles
  SET 
    is_active = p_is_active,
    deactivated_at = CASE WHEN NOT p_is_active THEN now() ELSE NULL END,
    deactivated_by = CASE WHEN NOT p_is_active THEN auth.uid() ELSE NULL END,
    updated_at = now()
  WHERE id = p_user_id;

  PERFORM public.log_admin_action(
    CASE WHEN p_is_active THEN 'user_activated' ELSE 'user_deactivated' END,
    CASE WHEN p_is_active THEN 'Usuário ativado' ELSE 'Usuário desativado' END,
    p_user_id,
    jsonb_build_object('reason', p_reason, 'new_status', p_is_active)
  );

  RETURN true;
END;
$$;

-- 11. Create function to manage user roles (admin only)
CREATE OR REPLACE FUNCTION public.admin_set_user_role(
  p_user_id uuid,
  p_role app_role,
  p_action text DEFAULT 'add'
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_super_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized: Only super admins can manage roles';
  END IF;

  IF p_user_id = auth.uid() AND p_role = 'super_admin' AND p_action = 'remove' THEN
    RAISE EXCEPTION 'Cannot remove your own super_admin role';
  END IF;

  IF p_action = 'add' THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (p_user_id, p_role)
    ON CONFLICT (user_id, role) DO NOTHING;
  ELSIF p_action = 'remove' THEN
    DELETE FROM public.user_roles
    WHERE user_id = p_user_id AND role = p_role;
  ELSE
    RAISE EXCEPTION 'Invalid action: %', p_action;
  END IF;

  PERFORM public.log_admin_action(
    'role_change',
    format('Role %s: %s', p_action, p_role),
    p_user_id,
    jsonb_build_object('role', p_role, 'action', p_action)
  );

  RETURN true;
END;
$$;

-- 12. Enable RLS on new tables
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- 13. RLS Policies for admin_audit_logs
CREATE POLICY "Super admins can view all audit logs"
ON public.admin_audit_logs
FOR SELECT
USING (public.is_super_admin(auth.uid()));

CREATE POLICY "Super admins can insert audit logs"
ON public.admin_audit_logs
FOR INSERT
WITH CHECK (public.is_super_admin(auth.uid()));

-- 14. RLS Policies for subscription_plans
CREATE POLICY "Super admins can manage all plans"
ON public.subscription_plans
FOR ALL
USING (public.is_super_admin(auth.uid()));

CREATE POLICY "Users can view active plans"
ON public.subscription_plans
FOR SELECT
USING (is_active = true);

-- 15. RLS Policies for user_subscriptions
CREATE POLICY "Super admins can manage all subscriptions"
ON public.user_subscriptions
FOR ALL
USING (public.is_super_admin(auth.uid()));

CREATE POLICY "Users can view their own subscription"
ON public.user_subscriptions
FOR SELECT
USING (auth.uid() = user_id);

-- 16. RLS Policies for system_settings
CREATE POLICY "Super admins can manage system settings"
ON public.system_settings
FOR ALL
USING (public.is_super_admin(auth.uid()));

-- 17. Update profiles RLS to allow super_admin full access
CREATE POLICY "Super admins can view all profiles"
ON public.profiles
FOR SELECT
USING (public.is_super_admin(auth.uid()));

CREATE POLICY "Super admins can update all profiles"
ON public.profiles
FOR UPDATE
USING (public.is_super_admin(auth.uid()));

-- 18. Update user_credits RLS for super_admin access
CREATE POLICY "Super admins can view all credits"
ON public.user_credits
FOR SELECT
USING (public.is_super_admin(auth.uid()));

CREATE POLICY "Super admins can update all credits"
ON public.user_credits
FOR UPDATE
USING (public.is_super_admin(auth.uid()));

-- 19. Update credit_transactions RLS for super_admin access
CREATE POLICY "Super admins can view all transactions"
ON public.credit_transactions
FOR SELECT
USING (public.is_super_admin(auth.uid()));

CREATE POLICY "Super admins can insert transactions"
ON public.credit_transactions
FOR INSERT
WITH CHECK (public.is_super_admin(auth.uid()));

-- 20. Update other tables for super_admin access
CREATE POLICY "Super admins can view all plano_marketing"
ON public.plano_marketing
FOR SELECT
USING (public.is_super_admin(auth.uid()));

CREATE POLICY "Super admins can view all avaliacao_instagram"
ON public.avaliacao_instagram
FOR SELECT
USING (public.is_super_admin(auth.uid()));

CREATE POLICY "Super admins can view all vse_roteiro"
ON public.vse_roteiro
FOR SELECT
USING (public.is_super_admin(auth.uid()));

CREATE POLICY "Super admins can view all fanometro"
ON public.fanometro
FOR SELECT
USING (public.is_super_admin(auth.uid()));

CREATE POLICY "Super admins can view all notificacoes"
ON public.notificacao
FOR SELECT
USING (public.is_super_admin(auth.uid()));

CREATE POLICY "Super admins can manage all user_roles"
ON public.user_roles
FOR ALL
USING (public.is_super_admin(auth.uid()));

-- 21. Insert default free plan
INSERT INTO public.subscription_plans (name, description, monthly_credits, price, is_default, features, sort_order)
VALUES (
  'Gratuito',
  'Plano gratuito com acesso básico às funcionalidades',
  50,
  0,
  true,
  '["50 créditos mensais", "Plano de Marketing", "Avaliador Instagram", "Gerador de Campanhas", "Fanômetro"]'::jsonb,
  0
);

-- 22. Create trigger to update updated_at on new tables
CREATE TRIGGER update_subscription_plans_updated_at
BEFORE UPDATE ON public.subscription_plans
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_user_subscriptions_updated_at
BEFORE UPDATE ON public.user_subscriptions
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_system_settings_updated_at
BEFORE UPDATE ON public.system_settings
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

-- 23. Insert initial system settings
INSERT INTO public.system_settings (key, value, description, category)
VALUES 
  ('default_monthly_credits', '50'::jsonb, 'Créditos mensais padrão para novos usuários', 'credits'),
  ('max_credits_per_adjustment', '500'::jsonb, 'Máximo de créditos por ajuste manual', 'credits'),
  ('allow_negative_credits', 'false'::jsonb, 'Permitir créditos negativos', 'credits'),
  ('maintenance_mode', 'false'::jsonb, 'Modo de manutenção do sistema', 'system'),
  ('registration_enabled', 'true'::jsonb, 'Permitir novos registros', 'system')
ON CONFLICT (key) DO NOTHING;