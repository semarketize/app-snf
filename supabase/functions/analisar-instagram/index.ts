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
  imageBase64: z.string().max(10485760, 'Imagem muito grande (máximo 10MB)'), // ~10MB base64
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
      .eq('function_name', 'analisar-instagram')
      .gte('created_at', oneHourAgo);

    if (!rateLimitError && recentCalls && recentCalls.length >= 10) {
      return new Response(JSON.stringify({ error: 'Limite de requisições excedido. Tente novamente em 1 hora.' }), {
        status: 429,
        headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Retry-After': '3600' },
      });
    }

    // Validate input
    const body = await req.json();
    const validated = requestSchema.parse(body);
    const { imageBase64 } = validated;
    
    // Record this API call for rate limiting
    await supabaseClient.from('rate_limits').insert({
      user_id: user.id,
      function_name: 'analisar-instagram',
    });
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY não configurada');
    }

    const prompt = `Analise esta imagem de um perfil do Instagram com MÁXIMA PRECISÃO e extraia as seguintes informações:

1. Nome de usuário (@username) - extraia EXATAMENTE como aparece, incluindo o @
2. Número EXATO de seguidores - conte com precisão, não estime
3. Texto COMPLETO da biografia - transcreva palavra por palavra
4. Contato visível na bio - verifique se há email, telefone, WhatsApp ou link de contato (true/false)
5. Destaques do perfil - verifique se existem circles/destaques abaixo da bio (true/false)
6. Avaliação da foto de perfil:
   - "profissional": foto clara, boa qualidade, rosto bem visível ou logo empresarial
   - "casual": selfie, foto pessoal comum
   - "precisa_melhorar": foto escura, distante, de baixa qualidade ou genérica

IMPORTANTE:
- Seja PRECISO nos números (seguidores)
- Transcreva a biografia COMPLETA sem resumir
- Avalie a foto de perfil criteriosamente
- Retorne EXATAMENTE as informações que você VÊ na imagem`;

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
    // Safe server-side logging
    console.error('Function error:', {
      function: 'analisar-instagram',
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
