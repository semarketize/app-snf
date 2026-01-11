-- Create admin_notifications table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.admin_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL DEFAULT 'info',
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'info',
  is_read BOOLEAN NOT NULL DEFAULT false,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.admin_notifications ENABLE ROW LEVEL SECURITY;

-- Create policy for super_admin access only
CREATE POLICY "Super admins can manage notifications"
  ON public.admin_notifications
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'super_admin'
    )
  );

-- Create function to create admin notifications
CREATE OR REPLACE FUNCTION public.create_admin_notification(
  p_type TEXT,
  p_title TEXT,
  p_message TEXT,
  p_severity TEXT DEFAULT 'info',
  p_metadata JSONB DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id UUID;
BEGIN
  INSERT INTO public.admin_notifications (type, title, message, severity, metadata)
  VALUES (p_type, p_title, p_message, p_severity, p_metadata)
  RETURNING id INTO v_id;
  
  RETURN v_id;
END;
$$;

-- Create trigger function for new user notifications
CREATE OR REPLACE FUNCTION public.notify_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.create_admin_notification(
    'new_user',
    'Novo usuário cadastrado',
    'O usuário ' || NEW.full_name || ' (' || NEW.email || ') se cadastrou.',
    'info',
    jsonb_build_object('user_id', NEW.id, 'email', NEW.email)
  );
  RETURN NEW;
END;
$$;

-- Create trigger for new users
DROP TRIGGER IF EXISTS on_new_profile_notify ON public.profiles;
CREATE TRIGGER on_new_profile_notify
  AFTER INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_new_user();

-- Create trigger function for credits depleted
CREATE OR REPLACE FUNCTION public.notify_credits_depleted()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_email TEXT;
  v_user_name TEXT;
BEGIN
  IF NEW.credits_remaining = 0 AND OLD.credits_remaining > 0 THEN
    SELECT email, full_name INTO v_user_email, v_user_name
    FROM public.profiles
    WHERE id = NEW.user_id;
    
    PERFORM public.create_admin_notification(
      'credits_depleted',
      'Créditos esgotados',
      'O usuário ' || COALESCE(v_user_name, v_user_email) || ' ficou sem créditos.',
      'warning',
      jsonb_build_object('user_id', NEW.user_id, 'email', v_user_email)
    );
  END IF;
  RETURN NEW;
END;
$$;

-- Create trigger for credits depleted
DROP TRIGGER IF EXISTS on_credits_depleted_notify ON public.user_credits;
CREATE TRIGGER on_credits_depleted_notify
  AFTER UPDATE ON public.user_credits
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_credits_depleted();