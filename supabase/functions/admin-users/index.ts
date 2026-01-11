import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    // Create admin client with service role for admin operations
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });

    // Verify the requesting user is a super_admin
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Não autorizado' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Token inválido' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if user is super_admin
    const { data: isSuperAdmin } = await supabaseAdmin.rpc('is_super_admin', { _user_id: user.id });
    
    if (!isSuperAdmin) {
      return new Response(
        JSON.stringify({ error: 'Acesso negado. Apenas super admins podem acessar este recurso.' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const url = new URL(req.url);
    const userId = url.searchParams.get('userId');
    const action = url.searchParams.get('action');

    // Handle GET requests
    if (req.method === 'GET') {
      // Get single user details
      if (userId) {
        const { data: profile, error: profileError } = await supabaseAdmin
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .single();

        if (profileError) throw profileError;

        const { data: credits } = await supabaseAdmin
          .from('user_credits')
          .select('*')
          .eq('user_id', userId);

        const { data: roles } = await supabaseAdmin
          .from('user_roles')
          .select('*')
          .eq('user_id', userId);

        const { data: subscription } = await supabaseAdmin
          .from('user_subscriptions')
          .select('*, subscription_plans(*)')
          .eq('user_id', userId)
          .maybeSingle();

        const { data: transactions } = await supabaseAdmin
          .from('credit_transactions')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(50);

        // Get activity counts
        const { count: planosCount } = await supabaseAdmin
          .from('plano_marketing')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', userId);

        const { count: avaliacoesCount } = await supabaseAdmin
          .from('avaliacao_instagram')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', userId);

        const { count: roteirosCount } = await supabaseAdmin
          .from('vse_roteiro')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', userId);

        const { count: campanhasCount } = await supabaseAdmin
          .from('fanometro')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', userId);

        // Decrypt PII if available
        let decryptedCpf = null;
        let decryptedCnpj = null;

        if (profile.cpf) {
          const { data: cpf } = await supabaseAdmin.rpc('decrypt_pii', { ciphertext: profile.cpf });
          decryptedCpf = cpf;
        }

        if (profile.cnpj) {
          const { data: cnpj } = await supabaseAdmin.rpc('decrypt_pii', { ciphertext: profile.cnpj });
          decryptedCnpj = cnpj;
        }

        return new Response(
          JSON.stringify({
            ...profile,
            cpf_decrypted: decryptedCpf,
            cnpj_decrypted: decryptedCnpj,
            credits,
            roles,
            subscription,
            transactions,
            activity: {
              planos_marketing: planosCount || 0,
              avaliacoes_instagram: avaliacoesCount || 0,
              roteiros_vse: roteirosCount || 0,
              campanhas_fanometro: campanhasCount || 0
            }
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // List all users with pagination (default action)
      const page = parseInt(url.searchParams.get('page') || '1');
      const limit = parseInt(url.searchParams.get('limit') || '20');
      const search = url.searchParams.get('search') || '';
      const status = url.searchParams.get('status') || '';
      const offset = (page - 1) * limit;

      let query = supabaseAdmin
        .from('profiles')
        .select('*', { count: 'exact' });

      if (search) {
        query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%,nome_empresa.ilike.%${search}%`);
      }

      if (status === 'active') {
        query = query.eq('is_active', true);
      } else if (status === 'inactive') {
        query = query.eq('is_active', false);
      }

      const { data: profiles, error, count } = await query
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) throw error;

      // Fetch credits and roles separately for each user
      const userIds = profiles?.map(p => p.id) || [];
      
      const { data: allCredits } = await supabaseAdmin
        .from('user_credits')
        .select('*')
        .in('user_id', userIds);

      const { data: allRoles } = await supabaseAdmin
        .from('user_roles')
        .select('*')
        .in('user_id', userIds);

      // Merge data with flat structure expected by frontend
      const users = profiles?.map(profile => {
        const userCredit = allCredits?.find(c => c.user_id === profile.id);
        const userRole = allRoles?.find(r => r.user_id === profile.id);
        return {
          ...profile,
          credits_remaining: userCredit?.credits_remaining ?? 0,
          credits_total: userCredit?.credits_total ?? 50,
          role: userRole?.role || 'user',
          company_name: profile.nome_empresa,
          user_credits: allCredits?.filter(c => c.user_id === profile.id) || [],
          user_roles: allRoles?.filter(r => r.user_id === profile.id) || []
        };
      }) || [];

      return new Response(
        JSON.stringify({ 
          users, 
          total: count, 
          page, 
          limit,
          totalPages: Math.ceil((count || 0) / limit)
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Handle POST requests
    if (req.method === 'POST') {
      const body = await req.json();

      if (action === 'toggle-status') {
        const { userId: targetUserId, isActive, reason } = body;
        
        const { error } = await supabaseAdmin.rpc('admin_toggle_user_status', {
          p_user_id: targetUserId,
          p_is_active: isActive,
          p_reason: reason
        });

        if (error) throw error;

        return new Response(
          JSON.stringify({ success: true, message: isActive ? 'Usuário ativado' : 'Usuário desativado' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (action === 'set-role') {
        const { userId: targetUserId, role, roleAction } = body;
        
        const { error } = await supabaseAdmin.rpc('admin_set_user_role', {
          p_user_id: targetUserId,
          p_role: role,
          p_action: roleAction || 'add'
        });

        if (error) throw error;

        return new Response(
          JSON.stringify({ success: true, message: `Role ${roleAction === 'remove' ? 'removida' : 'adicionada'}` }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (action === 'update-profile') {
        const { userId: targetUserId, updates } = body;
        
        const { error } = await supabaseAdmin
          .from('profiles')
          .update(updates)
          .eq('id', targetUserId);

        if (error) throw error;

        // Log action
        await supabaseAdmin.rpc('log_admin_action', {
          p_action_type: 'profile_update',
          p_action_description: 'Perfil atualizado pelo admin',
          p_target_user_id: targetUserId,
          p_details: { updates }
        });

        return new Response(
          JSON.stringify({ success: true, message: 'Perfil atualizado' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (action === 'reset-password') {
        const { userId: targetUserId, email } = body;
        
        const { error } = await supabaseAdmin.auth.admin.generateLink({
          type: 'recovery',
          email: email
        });

        if (error) throw error;

        // Log action
        await supabaseAdmin.rpc('log_admin_action', {
          p_action_type: 'password_reset',
          p_action_description: 'Link de reset de senha gerado',
          p_target_user_id: targetUserId,
          p_details: {}
        });

        return new Response(
          JSON.stringify({ success: true, message: 'Email de reset enviado' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (action === 'create-user') {
        const { email, password, fullName, role } = body;
        
        // Create user in auth
        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: { full_name: fullName }
        });

        if (authError) throw authError;

        // Assign role if specified
        if (role && authData.user) {
          await supabaseAdmin.rpc('admin_set_user_role', {
            p_user_id: authData.user.id,
            p_role: role,
            p_action: 'add'
          });
        }

        // Log action
        await supabaseAdmin.rpc('log_admin_action', {
          p_action_type: 'user_created',
          p_action_description: 'Novo usuário criado pelo admin',
          p_target_user_id: authData.user?.id,
          p_details: { email, role }
        });

        return new Response(
          JSON.stringify({ success: true, user: authData.user, message: 'Usuário criado com sucesso' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    return new Response(
      JSON.stringify({ error: 'Endpoint não encontrado' }),
      { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Admin users error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Erro interno do servidor';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
