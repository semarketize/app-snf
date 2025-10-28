import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Comprehensive input validation schema
const profileSchema = z.object({
  full_name: z.string().trim().max(100).optional(),
  email: z.string().trim().email().max(255).optional(),
  cargo: z.string().max(50).optional(),
  nome_empresa: z.string().max(200).optional(),
  segmento: z.string().max(100).optional(),
  cnpj: z.string().regex(/^\d{14}$/).optional().or(z.literal('')),
  cpf: z.string().regex(/^\d{11}$/).optional().or(z.literal('')),
  faixa_faturamento: z.string().max(50).optional(),
  instagram_handle: z.string().max(50).optional(),
  seguidores_iniciais: z.number().int().min(0).max(999999999).optional(),
});

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    // Authenticate user
    const {
      data: { user },
      error: authError,
    } = await supabaseClient.auth.getUser();

    if (authError || !user) {
      console.error('Authentication failed:', authError);
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const encryptionKey = Deno.env.get('PII_ENCRYPTION_KEY');
    if (!encryptionKey) {
      console.error('PII_ENCRYPTION_KEY not configured');
      return new Response(
        JSON.stringify({ error: 'Server configuration error' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (req.method === 'GET') {
      // Fetch and decrypt profile
      const { data: profile, error: fetchError } = await supabaseClient
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (fetchError) {
        console.error('Error fetching profile:', fetchError);
        return new Response(
          JSON.stringify({ error: 'Failed to fetch profile' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Decrypt CPF and CNPJ if they exist
      if (profile.cpf) {
        const { data: decryptedCpf, error: cpfError } = await supabaseClient.rpc(
          'decrypt_pii',
          { ciphertext: profile.cpf, encryption_key: encryptionKey }
        );
        if (!cpfError && decryptedCpf) {
          profile.cpf = decryptedCpf;
        }
      }

      if (profile.cnpj) {
        const { data: decryptedCnpj, error: cnpjError } = await supabaseClient.rpc(
          'decrypt_pii',
          { ciphertext: profile.cnpj, encryption_key: encryptionKey }
        );
        if (!cnpjError && decryptedCnpj) {
          profile.cnpj = decryptedCnpj;
        }
      }

      return new Response(
        JSON.stringify({ profile }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (req.method === 'POST') {
      // Update profile with encryption and validation
      const body = await req.json();
      const profileData = profileSchema.parse(body);

      // Encrypt CPF if provided
      if (profileData.cpf) {
        const { data: encryptedCpf, error: cpfError } = await supabaseClient.rpc(
          'encrypt_pii',
          { plaintext: profileData.cpf, encryption_key: encryptionKey }
        );
        
        if (cpfError) {
          console.error('Error encrypting CPF:', cpfError);
          return new Response(
            JSON.stringify({ error: 'Failed to encrypt CPF' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        
        profileData.cpf = encryptedCpf;
      }

      // Encrypt CNPJ if provided
      if (profileData.cnpj) {
        const { data: encryptedCnpj, error: cnpjError } = await supabaseClient.rpc(
          'encrypt_pii',
          { plaintext: profileData.cnpj, encryption_key: encryptionKey }
        );
        
        if (cnpjError) {
          console.error('Error encrypting CNPJ:', cnpjError);
          return new Response(
            JSON.stringify({ error: 'Failed to encrypt CNPJ' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        
        profileData.cnpj = encryptedCnpj;
      }

      // Update profile
      const { error: updateError } = await supabaseClient
        .from('profiles')
        .update(profileData)
        .eq('id', user.id);

      if (updateError) {
        console.error('Error updating profile:', updateError);
        return new Response(
          JSON.stringify({ error: 'Failed to update profile' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      return new Response(
        JSON.stringify({ success: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Unexpected error in manage-profile:', error);
    
    // Handle validation errors
    if (error instanceof z.ZodError) {
      return new Response(
        JSON.stringify({ error: 'Dados inválidos fornecidos' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
