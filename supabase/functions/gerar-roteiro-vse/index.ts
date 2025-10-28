import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Input validation schema
const requestSchema = z.object({
  plano: z.object({
    regiao_atendimento: z.string().optional(),
    bairro: z.string().optional(),
    cidade: z.string().optional(),
    estado: z.string().optional(),
    endereco: z.string().optional(),
    nome_empresa: z.string().optional(),
    tipo_negocio: z.string().optional(),
    descricao_negocio: z.string().optional(),
    analise_gerada: z.object({
      resumo_publico_alvo: z.string().optional(),
    }).optional(),
  }).passthrough(),
  tomVoz: z.string().max(100),
  objetivoCTA: z.string().max(100),
});

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Extract and validate user
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Não autorizado' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Não autorizado' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Rate limiting check
    const oneHourAgo = new Date(Date.now() - 3600000).toISOString();
    const { data: recentCalls, error: rateLimitError } = await supabaseClient
      .from('rate_limits')
      .select('*')
      .eq('user_id', user.id)
      .eq('function_name', 'gerar-roteiro-vse')
      .gte('created_at', oneHourAgo);

    if (!rateLimitError && recentCalls && recentCalls.length >= 20) {
      return new Response(JSON.stringify({ error: 'Limite de requisições excedido. Tente novamente em 1 hora.' }), {
        status: 429,
        headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Retry-After': '3600' },
      });
    }

    // Validate input
    const body = await req.json();
    const validated = requestSchema.parse(body);
    const { plano, tomVoz, objetivoCTA } = validated;
    
    // Record this API call for rate limiting
    await supabaseClient.from('rate_limits').insert({
      user_id: user.id,
      function_name: 'gerar-roteiro-vse',
    });
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY não configurada');
    }

    // Mapear objetivos de CTA para instruções específicas
    const ctaInstructions: Record<string, string> = {
      'venda_direta': "Finalize com CTA direto e urgente para ação comercial. Use verbos de ação fortes como 'Garanta', 'Reserve', 'Chame agora'. Inclua benefício emocional claro + elemento de urgência ou escassez. Exemplo: 'Chama no WhatsApp AGORA e garanta sua vaga com 20% OFF só hoje!' ou 'Vem me visitar e descobre como transformar seu problema!'",
      'engajamento': "Finalize pedindo engajamento com promessa de valor contínuo. Use frases como 'Segue aqui', 'Me acompanha', 'Salva esse post'. Justifique o benefício de seguir/salvar. Exemplo: 'Segue aqui no perfil pra não perder as próximas dicas que vão mudar sua vida!' ou 'Salva esse post e compartilha com aquele amigo que precisa ver!'",
      'branding': "Finalize com fechamento memorável que reforce a identidade da marca, SEM pedido de ação explícito. Foque em conexão emocional duradoura, valores da marca. Exemplo: 'E é assim que a gente faz a diferença aqui. Simples, próximo e de verdade.' ou 'Porque não é só sobre produto, é sobre valor emocional maior.'",
    };

    // Extrair dados geográficos
    const regiaoAtendimento = plano.regiao_atendimento || 'região local';
    const bairro = plano.bairro || '';
    const cidade = plano.cidade || '';
    const estado = plano.estado || '';
    const enderecoCompleto = [plano.endereco, bairro, cidade, estado].filter(Boolean).join(', ') || 'não informado';

    // Obter instrução de CTA
    const ctaInstruction = ctaInstructions[objetivoCTA] || ctaInstructions['venda_direta'];

    // Mapear tom de voz para descrição detalhada
    const tomVozDescriptions: Record<string, string> = {
      'ugc_autentico': 'Tom casual, pessoal e autêntico, como se fosse gravado por um cliente satisfeito ou morador local. Use gírias regionais, linguagem do dia a dia, e soe natural.',
      'storytelling_emocional': 'Narrativa envolvente focada em conexão emocional profunda e jornada transformadora. Conte uma história que toque o coração.',
      'educativo_confiavel': 'Tom profissional mas acessível, focado em ensinar e construir autoridade. Use fatos, dados quando relevante, mas mantenha linguagem simples.',
      'energetico_motivacional': 'Tom vibrante, inspirador e entusiasmado que motiva ação imediata. Use exclamações, energia positiva, ritmo acelerado.',
      'conversacional_proximo': 'Como se estivesse conversando com um amigo próximo, informal mas respeitoso. Use perguntas retóricas, pausas, naturalidade total.',
    };

    const tomVozDetail = tomVozDescriptions[tomVoz] || tomVoz;

    const prompt = `🎯 MISSÃO CRÍTICA: ROTEIRO VSE UGC PARA NEGÓCIO LOCAL

Crie um roteiro de vídeo VSE (Vídeo de Super Engajamento) com pegada UGC (User-Generated Content), EXTREMAMENTE DETALHADO, com duração OBRIGATÓRIA de 40 a 60 segundos. Foco em negócio local.

📍 LOCALIZAÇÃO É A ESTRELA:
O roteiro DEVE integrar de forma proeminente e criativa a localização do negócio: "${regiaoAtendimento}" ${bairro ? `e menções ao bairro "${bairro}"` : ''} ${cidade ? `ou cidade "${cidade}"` : ''}. Isso deve parecer natural, como um morador local falando. Ex: "Sabe aquele achado aqui em ${bairro || cidade || regiaoAtendimento} que todo mundo precisa conhecer?".

⏱️ REQUISITOS OBRIGATÓRIOS DE DURAÇÃO:
- MÍNIMO ABSOLUTO: 40 segundos
- MÁXIMO RECOMENDADO: 60 segundos
- CADA CENA: 5-8 segundos de conteúdo rico
- TOTAL DE CENAS: EXATAMENTE 7-9 cenas detalhadas (OBRIGATÓRIO)

🎬 ESTRUTURA OBRIGATÓRIA - Formato I·C·DC OTIMIZADO:

1. 🎯 [I] IDENTIFICAÇÃO (0-8 segundos - 2 cenas):
   - Cena 1 (0-4s): Hook visual IMPACTANTE + pergunta/afirmação provocativa
   - Cena 2 (4-8s): Amplificação da dor/desejo + conexão emocional direta
   - OBRIGATÓRIO: Usar dores/desejos específicos do público-alvo

2. 🧠 [C] CONTEXTO (8-45 segundos - 4-5 cenas - SEÇÃO PRINCIPAL):
   - Cenas 3-4 (8-20s): Aprofunde o problema apresentado com exemplos concretos
   - Cenas 5-6 (20-35s): Apresente a solução com storytelling envolvente
   - Cena 7 (35-45s): Diferenciais únicos + gatilhos mentais (prova social, escassez, etc.)

3. 🚀 [DC] DIREÇÃO CONDICIONADA (45-60 segundos - 2 cenas):
   - Cena 8 (45-52s): CTA Principal + benefício emocional + urgência/escassez
   - Cena 9 (52-60s): Fechamento memorável + call final reforçado

🚀 DIRETRIZES DE CTA (CALL TO ACTION):
Siga ESTRITAMENTE a seguinte instrução para o CTA no final do vídeo:
**Instrução de CTA:** ${ctaInstruction}

📝 DIRETRIZES DETALHADAS PARA CADA CENA:

Para DESCRIÇÃO VISUAL (campo "cena"):
- OBRIGATÓRIO: Mínimo 120-150 caracteres por cena
- Especifique EXATAMENTE o que aparece na tela (ângulos, movimentos, cenário, cores, transições)
- **SIMPLICIDADE DE EXECUÇÃO:** Use apenas elementos que qualquer pessoa possa filmar com celular
- **Evite:** equipamentos profissionais, cenários impossíveis, múltiplos figurantes
- **Prefira:** close-ups, planos médios, objetos do cotidiano, gestos simples, cenários acessíveis
- Exemplo: "Close-up no rosto do protagonista com expressão preocupada, câmera tremula simulando ansiedade. Ao fundo, ambiente de escritório desfocado. Corte rápido para as mãos digitando nervosamente no teclado. Transição com zoom out revelando pilhas de papéis na mesa."

Para NARRAÇÃO/LEGENDA (campo "narracao"):
- OBRIGATÓRIO: Mínimo 120-150 caracteres por cena
- Texto conversacional e envolvente, com pausas estratégicas (...) 
- Adapte rigorosamente ao tom de voz: ${tomVozDetail}
- Inclua marcadores [I], [C] ou [DC] no INÍCIO da narração para indicar fase da estrutura
- **SIMPLICIDADE DE LINGUAGEM:** Use palavras do dia a dia, evite jargões técnicos
- **AUTENTICIDADE:** Soe como uma pessoa real falando, NÃO como um anúncio corporativo
- Exemplo: "[C] Você já passou noites sem dormir... preocupado com as contas do mês? (pausa) Eu sei exatamente como você se sente... porque já estive no seu lugar. E descobri que existe um jeito muito mais simples de resolver isso, bem aqui em ${cidade || regiaoAtendimento}."

🎯 REGRAS DE EXECUÇÃO SIMPLES MAS IMPACTANTE:
- **Equipamentos:** Apenas celular + tripé básico (opcional)
- **Cenários:** Locais acessíveis (casa, escritório, rua, loja física)
- **Pessoas:** Máximo 1-2 pessoas por cena
- **Objetos:** Itens comuns e disponíveis no dia a dia
- **Movimentos:** Gestos naturais e simples (apontar, segurar, mostrar)
- **Transições:** Cortes simples, sem efeitos complexos de edição
- **Foco:** Storytelling e emoção, não produção hollywoodiana

📊 DADOS PARA PERSONALIZAÇÃO:
- **Empresa:** ${plano.nome_empresa}
- **Endereço:** ${enderecoCompleto}
- **Tipo de Negócio:** ${plano.tipo_negocio}
- **Descrição:** ${plano.descricao_negocio || 'Não especificado'}
- **Região Principal:** ${regiaoAtendimento}
- **Bairro:** ${bairro || 'Não especificado'}
- **Cidade:** ${cidade || 'Não especificado'}
- **Estado:** ${estado || 'Não especificado'}
- **Público-Alvo:** ${plano.analise_gerada?.resumo_publico_alvo || 'Público geral'}
- **Tom de Voz:** ${tomVozDetail}
- **Objetivo/CTA:** ${objetivoCTA}

⚠️ VALIDAÇÕES OBRIGATÓRIAS:
- CADA cena DEVE ter descrição visual com pelo menos 120 caracteres
- CADA cena DEVE ter narração com pelo menos 120 caracteres
- DEVE ter EXATAMENTE entre 7 e 9 cenas
- Duração estimada DEVE estar entre "40-60 segundos"
- TODAS as cenas devem incluir marcador [I], [C] ou [DC] na narração
- Localização DEVE aparecer naturalmente em pelo menos 2-3 cenas

📦 FORMATO DA RESPOSTA:
Retorne APENAS um objeto JSON válido com a estrutura:
{
  "titulo_impactante": "string de 30-50 caracteres",
  "duracao_estimada": "X-Y segundos (entre 40-60)",
  "roteiro_detalhado": [
    {
      "cena": "string de 120-150+ caracteres com descrição visual detalhada",
      "narracao": "string de 120-150+ caracteres com texto conversacional e marcador [I]/[C]/[DC]"
    }
  ],
  "observacoes_edicao": "string com instruções técnicas detalhadas (música, ritmo, efeitos, cores, fontes de legenda, transições)"
}

IMPORTANTE: O roteiro deve ser ACIONÁVEL imediatamente por qualquer pessoa com um celular. Seja específico, detalhado e prático.`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: 'Você é um especialista em copywriting e criação de conteúdo viral para redes sociais. Responda em português brasileiro.' },
          { role: 'user', content: prompt }
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "roteiro_vse",
            schema: {
              type: "object",
              properties: {
                titulo_impactante: { type: "string" },
                duracao_estimada: { type: "string" },
                roteiro_detalhado: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      cena: { type: "string" },
                      narracao: { type: "string" }
                    }
                  }
                },
                observacoes_edicao: { type: "string" }
              },
              required: ["titulo_impactante", "duracao_estimada", "roteiro_detalhado", "observacoes_edicao"]
            }
          }
        }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Erro na API:', response.status, errorText);
      throw new Error(`Erro na geração: ${response.status}`);
    }

    const data = await response.json();
    const roteiro = JSON.parse(data.choices[0].message.content);

    return new Response(JSON.stringify({ roteiro }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    // Safe server-side logging
    console.error('Function error:', {
      function: 'gerar-roteiro-vse',
      message: error instanceof Error ? error.message : 'Unknown',
      timestamp: new Date().toISOString(),
    });
    
    // Generic client response
    if (error instanceof z.ZodError) {
      return new Response(JSON.stringify({ error: 'Dados inválidos fornecidos' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    
    return new Response(JSON.stringify({ error: 'Erro ao processar solicitação' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
