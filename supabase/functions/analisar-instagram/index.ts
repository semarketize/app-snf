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
    const { imageBase64 } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY não configurada');
    }

    const prompt = `Analise esta imagem de um perfil do Instagram e extraia as seguintes informações:
1. Nome de usuário (@username)
2. Número de seguidores
3. Texto da biografia
4. Se tem contato visível na bio (sim/não)
5. Se tem destaques (sim/não)
6. Avaliação da foto de perfil (profissional, casual, precisa melhorar)

Seja preciso e retorne as informações exatas que você vê na imagem.`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { 
            role: 'user', 
            content: [
              { type: 'text', text: prompt },
              { type: 'image_url', image_url: { url: imageBase64 } }
            ]
          }
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "analise_instagram",
            schema: {
              type: "object",
              properties: {
                nome_usuario: { type: "string" },
                num_seguidores: { type: "number" },
                biografia_texto: { type: "string" },
                tem_contato_visivel: { type: "boolean" },
                tem_destaques: { type: "boolean" },
                foto_perfil_avaliacao: { type: "string", enum: ["profissional", "casual", "precisa_melhorar"] }
              },
              required: ["nome_usuario", "num_seguidores", "biografia_texto"]
            }
          }
        }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Erro na API:', response.status, errorText);
      throw new Error(`Erro na análise: ${response.status}`);
    }

    const data = await response.json();
    const extracted = JSON.parse(data.choices[0].message.content);

    return new Response(JSON.stringify({ extracted }), {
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
