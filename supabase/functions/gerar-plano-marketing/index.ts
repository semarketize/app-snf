import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { dados } = await req.json();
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
1. Resumo do público-alvo
2. 3 buyer personas com nome, idade, ocupação, características e dores
3. Comportamento de compra
4. Necessidades dos clientes
5. Análise de concorrência
6. Matriz SWOT completa
7. Mix de Marketing (4Ps)
8. 4Cs do Marketing
9. Comportamentos e interesses do público
10. Jornada de compra detalhada`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);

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
          { role: 'system', content: 'Você é um especialista em marketing digital. Responda em português brasileiro de forma profissional e detalhada.' },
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
                  items: {
                    type: "object",
                    properties: {
                      nome: { type: "string" },
                      idade: { type: "string" },
                      ocupacao: { type: "string" },
                      caracteristicas: { type: "array", items: { type: "string" } },
                      dores: { type: "array", items: { type: "string" } }
                    }
                  }
                },
                comportamento_compra: { type: "string" },
                necessidades_clientes: { type: "array", items: { type: "string" } },
                analise_concorrencia: { type: "string" },
                matriz_swot: {
                  type: "object",
                  properties: {
                    forcas: { type: "array", items: { type: "string" } },
                    fraquezas: { type: "array", items: { type: "string" } },
                    oportunidades: { type: "array", items: { type: "string" } },
                    ameacas: { type: "array", items: { type: "string" } }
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
                comportamentos_interesses: { type: "array", items: { type: "string" } },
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
    console.error('Erro:', error);
    const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
