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
  dados: z.object({
    nome_empresa: z.string().min(1).max(200),
    tipo_negocio: z.string().min(1).max(200),
    descricao_negocio: z.string().max(2000),
    regiao_atendimento: z.string().max(300),
    endereco_completo: z.string().max(500),
    bairro: z.string().max(100),
    cidade: z.string().max(100),
    estado: z.string().max(50),
    alcance_negocio: z.string().max(100),
    porte_empresa: z.string().max(50),
  }),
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
      .eq('function_name', 'gerar-plano-marketing')
      .gte('created_at', oneHourAgo);

    if (!rateLimitError && recentCalls && recentCalls.length >= 5) {
      return new Response(JSON.stringify({ error: 'Limite de requisições excedido. Tente novamente em 1 hora.' }), {
        status: 429,
        headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Retry-After': '3600' },
      });
    }

    // Validate input
    const body = await req.json();
    const validated = requestSchema.parse(body);
    const { dados } = validated;
    
    // Record this API call for rate limiting
    await supabaseClient.from('rate_limits').insert({
      user_id: user.id,
      function_name: 'gerar-plano-marketing',
    });
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY não configurada');
    }

    const prompt = `Você é um especialista em marketing digital e análise de mercado. Com base nas informações fornecidas sobre a empresa, crie uma análise completa de marketing.

Dados da empresa:
- Nome: ${dados.nome_empresa}
- Tipo de negócio: ${dados.tipo_negocio}
- Região: ${dados.regiao_atendimento}
- Endereço: ${dados.endereco_completo}, ${dados.bairro}, ${dados.cidade}/${dados.estado}
- Alcance: ${dados.alcance_negocio}
- Porte: ${dados.porte_empresa}
- Descrição: ${dados.descricao_negocio}

Crie uma análise detalhada e profissional incluindo:
1. Resumo do público-alvo (máximo 200 palavras)
2. 2 buyer personas principais com nome, idade, ocupação, características (máx 3) e dores (máx 3)
3. Comportamento de compra (máximo 150 palavras)
4. Necessidades dos clientes (máximo 5 itens)
5. Análise de concorrência (máximo 150 palavras)
6. Matriz SWOT completa (máximo 5 itens por categoria)
7. Mix de Marketing (4Ps) - cada item máximo 100 palavras
8. 4Cs do Marketing - cada item máximo 100 palavras
9. Comportamentos e interesses do público (máximo 5 itens)
10. Jornada de compra detalhada - cada fase máximo 100 palavras

IMPORTANTE: Seja conciso mas informativo. Priorize qualidade sobre quantidade.`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 50000);

    try {
      const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${LOVABLE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: 'Você é um especialista em marketing digital. Responda em português brasileiro de forma profissional, concisa e objetiva. Mantenha respostas dentro dos limites especificados.' },
          { role: 'user', content: prompt }
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "plano_marketing",
            schema: {
              type: "object",
              properties: {
                resumo_publico_alvo: { type: "string" },
                buyer_personas: {
                  type: "array",
                  maxItems: 2,
                  items: {
                    type: "object",
                    properties: {
                      nome: { type: "string" },
                      idade: { type: "string" },
                      ocupacao: { type: "string" },
                      caracteristicas: { type: "array", items: { type: "string" }, maxItems: 3 },
                      dores: { type: "array", items: { type: "string" }, maxItems: 3 }
                    }
                  }
                },
                comportamento_compra: { type: "string" },
                necessidades_clientes: { type: "array", items: { type: "string" }, maxItems: 5 },
                analise_concorrencia: { type: "string" },
                matriz_swot: {
                  type: "object",
                  properties: {
                    forcas: { type: "array", items: { type: "string" }, maxItems: 5 },
                    fraquezas: { type: "array", items: { type: "string" }, maxItems: 5 },
                    oportunidades: { type: "array", items: { type: "string" }, maxItems: 5 },
                    ameacas: { type: "array", items: { type: "string" }, maxItems: 5 }
                  }
                },
                mix_marketing: {
                  type: "object",
                  properties: {
                    produto: { type: "string" },
                    preco: { type: "string" },
                    praca: { type: "string" },
                    promocao: { type: "string" }
                  }
                },
                quatro_cs: {
                  type: "object",
                  properties: {
                    cliente: { type: "string" },
                    custo: { type: "string" },
                    conveniencia: { type: "string" },
                    comunicacao: { type: "string" }
                  }
                },
                comportamentos_interesses: { type: "array", items: { type: "string" }, maxItems: 5 },
                jornada_compra: {
                  type: "object",
                  properties: {
                    conhecimento: { type: "string" },
                    consideracao: { type: "string" },
                    decisao: { type: "string" },
                    retencao: { type: "string" }
                  }
                }
              },
              required: ["resumo_publico_alvo", "buyer_personas", "matriz_swot", "mix_marketing"]
            }
          }
        }
      }),
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
      const errorText = await response.text();
      console.error('Erro na API:', response.status, errorText);
      throw new Error(`Erro na geração: ${response.status}`);
    }

      const data = await response.json();
      const analise = JSON.parse(data.choices[0].message.content);

      return new Response(JSON.stringify({ analise }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    } catch (fetchError: unknown) {
      clearTimeout(timeoutId);
      if (fetchError instanceof Error && fetchError.name === 'AbortError') {
        throw new Error('Tempo limite excedido ao gerar plano de marketing');
      }
      throw fetchError;
    }
  } catch (error) {
    // Safe server-side logging
    console.error('Function error:', {
      function: 'gerar-plano-marketing',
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
