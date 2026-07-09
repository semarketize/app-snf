
DROP POLICY IF EXISTS "Users can view active plans" ON public.subscription_plans;
CREATE POLICY "Authenticated users can view active plans"
  ON public.subscription_plans
  FOR SELECT
  TO authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "Service role can manage secure config" ON public.secure_config;
CREATE POLICY "Service role can manage secure config"
  ON public.secure_config
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
