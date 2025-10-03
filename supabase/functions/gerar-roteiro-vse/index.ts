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
    const { plano, tomVoz, objetivoCTA } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY não configurada');
    }

    const prompt = `Você é um especialista em criação de roteiros de vídeo para Instagram (VSE - Vídeo de Super Engajamento).

Com base no plano de marketing fornecido, crie um roteiro de VSE otimizado para engajamento máximo.

INFORMAÇÕES DA EMPRESA:
- Nome: ${plano.nome_empresa}
- Tipo de negócio: ${plano.tipo_negocio}
- Público-alvo: ${plano.analise_gerada?.resumo_publico_alvo || 'Não especificado'}

PARÂMETROS DO ROTEIRO:
- Tom de voz: ${tomVoz}
- Objetivo/CTA: ${objetivoCTA}

Crie um roteiro com:
1. Título impactante e chamativo
2. Duração estimada (60-90 segundos idealmente)
3. Roteiro detalhado com 5-8 cenas, cada uma contendo:
   - Narração/legenda (o que será dito ou escrito)
   - Descrição visual (o que aparecerá na tela)
4. Observações de edição (ritmo, transições, efeitos recomendados)

O roteiro deve seguir a estrutura de gancho → problema → solução → CTA e ser altamente engajador.`;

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
    console.error('Erro:', error);
    const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
