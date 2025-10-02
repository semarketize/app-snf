-- Criar enum para cargo
CREATE TYPE public.cargo_type AS ENUM (
  'CEO', 'Diretor', 'Gerente', 'Coordenador', 'Supervisor', 
  'Analista', 'Assistente', 'Consultor', 'Sócio', 'Proprietário', 
  'Empreendedor', 'Outro'
);

-- Criar enum para faixa de faturamento
CREATE TYPE public.faixa_faturamento_type AS ENUM (
  'Até R$ 500 mil',
  'R$ 500 mil a R$ 2 milhões',
  'R$ 2 milhões a R$ 10 milhões',
  'Acima de R$ 10 milhões',
  'Prefiro não informar'
);

-- Criar enum para porte da empresa
CREATE TYPE public.porte_empresa_type AS ENUM (
  'Microempresa',
  'Pequena empresa',
  'Média empresa',
  'Grande empresa'
);

-- Criar enum para tipo de notificação
CREATE TYPE public.tipo_notificacao AS ENUM ('info', 'sucesso', 'aviso', 'erro');

-- Criar enum para tipo de campanha
CREATE TYPE public.tipo_campanha AS ENUM ('vse', 'nova_modalidade');

-- Tabela de perfis de usuário (extensão do auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
  nome_empresa TEXT,
  segmento TEXT,
  cargo cargo_type,
  faixa_faturamento faixa_faturamento_type,
  cnpj TEXT,
  cpf TEXT,
  instagram_handle TEXT,
  seguidores_iniciais INTEGER DEFAULT 0,
  remember_login BOOLEAN DEFAULT false,
  login_expiration TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabela de Planos de Marketing
CREATE TABLE public.plano_marketing (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nome_empresa TEXT NOT NULL,
  tipo_negocio TEXT NOT NULL,
  regiao_atendimento TEXT NOT NULL,
  endereco_completo TEXT NOT NULL,
  bairro TEXT NOT NULL,
  cidade TEXT NOT NULL,
  estado TEXT NOT NULL,
  alcance_negocio TEXT NOT NULL,
  porte_empresa porte_empresa_type NOT NULL,
  descricao_negocio TEXT NOT NULL,
  analise_gerada JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabela de Avaliação de Instagram
CREATE TABLE public.avaliacao_instagram (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  perfil_instagram TEXT NOT NULL,
  extracted_data JSONB NOT NULL,
  scores JSONB NOT NULL,
  screenshot_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabela do Fanômetro (Campanhas)
CREATE TABLE public.fanometro (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nome_campanha TEXT NOT NULL,
  link_vse TEXT,
  data_inicio DATE NOT NULL,
  data_termino DATE,
  investimento DECIMAL(10, 2) NOT NULL DEFAULT 0,
  visitas_perfil_antes INTEGER NOT NULL DEFAULT 0,
  visitas_perfil_depois INTEGER NOT NULL DEFAULT 0,
  seguidores_antes INTEGER NOT NULL DEFAULT 0,
  seguidores_depois INTEGER NOT NULL DEFAULT 0,
  alcance INTEGER NOT NULL DEFAULT 0,
  impressoes_totais INTEGER NOT NULL DEFAULT 0,
  visualizacoes_video INTEGER NOT NULL DEFAULT 0,
  custo_por_seguidor DECIMAL(10, 2),
  custo_por_visita DECIMAL(10, 2),
  crescimento_total INTEGER,
  cpm DECIMAL(10, 2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabela de Roteiros VSE
CREATE TABLE public.vse_roteiro (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plano_marketing_id UUID REFERENCES public.plano_marketing(id) ON DELETE SET NULL,
  titulo_impactante TEXT NOT NULL,
  duracao_estimada TEXT NOT NULL,
  roteiro_detalhado JSONB NOT NULL,
  observacoes_edicao TEXT,
  tipo_campanha tipo_campanha DEFAULT 'vse',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabela de Notificações
CREATE TABLE public.notificacao (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  titulo TEXT NOT NULL,
  mensagem TEXT NOT NULL,
  tipo tipo_notificacao NOT NULL DEFAULT 'info',
  lida BOOLEAN NOT NULL DEFAULT false,
  icone TEXT DEFAULT 'Bell',
  acao_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Habilitar RLS em todas as tabelas
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plano_marketing ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.avaliacao_instagram ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fanometro ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vse_roteiro ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notificacao ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para profiles
CREATE POLICY "Usuários podem ver seu próprio perfil"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Usuários podem atualizar seu próprio perfil"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Usuários podem inserir seu próprio perfil"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Políticas RLS para plano_marketing
CREATE POLICY "Usuários podem ver seus próprios planos"
  ON public.plano_marketing FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Usuários podem criar seus próprios planos"
  ON public.plano_marketing FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Usuários podem atualizar seus próprios planos"
  ON public.plano_marketing FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Usuários podem deletar seus próprios planos"
  ON public.plano_marketing FOR DELETE
  USING (auth.uid() = user_id);

-- Políticas RLS para avaliacao_instagram
CREATE POLICY "Usuários podem ver suas próprias avaliações"
  ON public.avaliacao_instagram FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Usuários podem criar suas próprias avaliações"
  ON public.avaliacao_instagram FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Usuários podem atualizar suas próprias avaliações"
  ON public.avaliacao_instagram FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Usuários podem deletar suas próprias avaliações"
  ON public.avaliacao_instagram FOR DELETE
  USING (auth.uid() = user_id);

-- Políticas RLS para fanometro
CREATE POLICY "Usuários podem ver suas próprias campanhas"
  ON public.fanometro FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Usuários podem criar suas próprias campanhas"
  ON public.fanometro FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Usuários podem atualizar suas próprias campanhas"
  ON public.fanometro FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Usuários podem deletar suas próprias campanhas"
  ON public.fanometro FOR DELETE
  USING (auth.uid() = user_id);

-- Políticas RLS para vse_roteiro
CREATE POLICY "Usuários podem ver seus próprios roteiros"
  ON public.vse_roteiro FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Usuários podem criar seus próprios roteiros"
  ON public.vse_roteiro FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Usuários podem atualizar seus próprios roteiros"
  ON public.vse_roteiro FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Usuários podem deletar seus próprios roteiros"
  ON public.vse_roteiro FOR DELETE
  USING (auth.uid() = user_id);

-- Políticas RLS para notificacao
CREATE POLICY "Usuários podem ver suas próprias notificações"
  ON public.notificacao FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Usuários podem criar suas próprias notificações"
  ON public.notificacao FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Usuários podem atualizar suas próprias notificações"
  ON public.notificacao FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Usuários podem deletar suas próprias notificações"
  ON public.notificacao FOR DELETE
  USING (auth.uid() = user_id);

-- Função para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers para atualizar updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_plano_marketing_updated_at
  BEFORE UPDATE ON public.plano_marketing
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_avaliacao_instagram_updated_at
  BEFORE UPDATE ON public.avaliacao_instagram
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_fanometro_updated_at
  BEFORE UPDATE ON public.fanometro
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_vse_roteiro_updated_at
  BEFORE UPDATE ON public.vse_roteiro
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Função e trigger para criar perfil automaticamente ao criar usuário
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();