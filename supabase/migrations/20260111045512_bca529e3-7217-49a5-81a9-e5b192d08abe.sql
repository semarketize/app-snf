-- Update system_settings table to add more settings (value is JSONB)
INSERT INTO public.system_settings (key, value, description)
VALUES 
  ('default_credits', '"50"', 'Número padrão de créditos para novos usuários'),
  ('max_credits', '"500"', 'Número máximo de créditos que um usuário pode ter'),
  ('credits_reset_day', '"1"', 'Dia do mês para reset de créditos'),
  ('maintenance_mode', 'false', 'Modo de manutenção ativado'),
  ('welcome_message', '"Bem-vindo ao App SNF! Explore nossas ferramentas de marketing."', 'Mensagem de boas-vindas'),
  ('support_email', '"suporte@appsnf.com"', 'Email de suporte'),
  ('feature_plano_marketing', 'true', 'Feature flag: Plano de Marketing'),
  ('feature_avaliador_instagram', 'true', 'Feature flag: Avaliador de Instagram'),
  ('feature_fanometro', 'true', 'Feature flag: Fanômetro'),
  ('feature_gerador_campanha', 'true', 'Feature flag: Gerador de Campanha')
ON CONFLICT (key) DO NOTHING;