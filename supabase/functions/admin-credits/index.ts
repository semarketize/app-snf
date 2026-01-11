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
    const action = url.searchParams.get('action');

    if (req.method === 'GET') {
      // Stats endpoint
      if (action === 'stats') {
        // Get credit statistics
        const { data: stats } = await supabaseAdmin
          .from('user_credits')
          .select('credits_remaining, credits_total');

        const totalRemaining = stats?.reduce((acc, c) => acc + (c.credits_remaining || 0), 0) || 0;
        const totalConsumed = stats?.reduce((acc, c) => acc + ((c.credits_total || 0) - (c.credits_remaining || 0)), 0) || 0;
        const avgRemaining = stats?.length ? totalRemaining / stats.length : 0;
        const usersWithoutCredits = stats?.filter(c => c.credits_remaining === 0).length || 0;

        // Get consumption by period
        const { data: recentTransactions } = await supabaseAdmin
          .from('credit_transactions')
          .select('amount, created_at, transaction_type')
          .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
          .eq('transaction_type', 'usage');

        const consumedLast30Days = recentTransactions?.reduce((acc, t) => acc + Math.abs(t.amount || 0), 0) || 0;

        return new Response(
          JSON.stringify({
            total_credits_total: totalRemaining + totalConsumed,
            total_credits_consumed: totalConsumed,
            users_with_credits: (stats?.length || 0) - usersWithoutCredits,
            users_without_credits: usersWithoutCredits,
            totalRemaining,
            totalConsumed,
            avgRemaining: Math.round(avgRemaining * 100) / 100,
            totalUsers: stats?.length || 0,
            consumedLast30Days
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Get transactions for a specific user
      const userId = url.searchParams.get('userId');
      if (userId) {
        const { data: transactions, error } = await supabaseAdmin
          .from('credit_transactions')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(100);

        if (error) throw error;

        return new Response(
          JSON.stringify({ transactions }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Default: List all users with their credits
      const page = parseInt(url.searchParams.get('page') || '1');
      const limit = parseInt(url.searchParams.get('limit') || '20');
      const search = url.searchParams.get('search') || '';
      const offset = (page - 1) * limit;

      let query = supabaseAdmin
        .from('profiles')
        .select('id, full_name, email, nome_empresa', { count: 'exact' });

      if (search) {
        query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%`);
      }

      const { data: profiles, error, count } = await query
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) throw error;

      // Fetch credits separately
      const userIds = profiles?.map(p => p.id) || [];
      const { data: allCredits } = await supabaseAdmin
        .from('user_credits')
        .select('*')
        .in('user_id', userIds);

      // Merge data with flat structure
      const users = profiles?.map(profile => {
        const userCredit = allCredits?.find(c => c.user_id === profile.id);
        return {
          ...profile,
          credits_remaining: userCredit?.credits_remaining ?? 0,
          credits_total: userCredit?.credits_total ?? 50,
          user_credits: allCredits?.filter(c => c.user_id === profile.id) || []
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

    if (req.method === 'POST') {
      const body = await req.json();

      if (action === 'adjust') {
        const { userId, amount, operation, reason } = body;
        
        // Use the admin RPC function with service role
        // Since we're using service role, we need to manually verify admin status above
        const { data: currentCredits } = await supabaseAdmin
          .from('user_credits')
          .select('credits_remaining, credits_total')
          .eq('user_id', userId)
          .eq('credit_type', 'geral')
          .single();

        if (!currentCredits) {
          throw new Error('Créditos do usuário não encontrados');
        }

        let newCredits: number;
        let transactionAmount: number;

        switch (operation) {
          case 'add':
            newCredits = currentCredits.credits_remaining + amount;
            transactionAmount = amount;
            break;
          case 'remove':
            newCredits = Math.max(0, currentCredits.credits_remaining - amount);
            transactionAmount = -Math.min(amount, currentCredits.credits_remaining);
            break;
          case 'set':
            newCredits = amount;
            transactionAmount = amount - currentCredits.credits_remaining;
            break;
          case 'reset':
            newCredits = currentCredits.credits_total;
            transactionAmount = currentCredits.credits_total - currentCredits.credits_remaining;
            break;
          default:
            throw new Error('Operação inválida');
        }

        // Update credits
        const { error: updateError } = await supabaseAdmin
          .from('user_credits')
          .update({ credits_remaining: newCredits, updated_at: new Date().toISOString() })
          .eq('user_id', userId)
          .eq('credit_type', 'geral');

        if (updateError) throw updateError;

        // Log transaction
        const { error: transError } = await supabaseAdmin
          .from('credit_transactions')
          .insert({
            user_id: userId,
            credit_type: 'geral',
            transaction_type: 'admin_adjustment',
            amount: transactionAmount,
            balance_after: newCredits,
            description: reason || 'Ajuste administrativo',
            metadata: { 
              admin_id: user.id, 
              operation, 
              previous_balance: currentCredits.credits_remaining 
            }
          });

        if (transError) throw transError;

        // Log admin action
        await supabaseAdmin
          .from('admin_audit_logs')
          .insert({
            admin_id: user.id,
            target_user_id: userId,
            action_type: 'credit_adjustment',
            action_description: `Créditos ajustados: ${operation} ${amount}`,
            details: { operation, amount, previous: currentCredits.credits_remaining, new: newCredits, reason }
          });

        return new Response(
          JSON.stringify({ 
            success: true, 
            message: 'Créditos ajustados com sucesso',
            previousBalance: currentCredits.credits_remaining,
            newBalance: newCredits
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (action === 'bulk-adjust') {
        const { userIds, amount, operation, reason } = body;
        
        const results = [];
        for (const userId of userIds) {
          try {
            const { data: currentCredits } = await supabaseAdmin
              .from('user_credits')
              .select('credits_remaining, credits_total')
              .eq('user_id', userId)
              .eq('credit_type', 'geral')
              .single();

            if (!currentCredits) continue;

            let newCredits: number;
            switch (operation) {
              case 'add':
                newCredits = currentCredits.credits_remaining + amount;
                break;
              case 'remove':
                newCredits = Math.max(0, currentCredits.credits_remaining - amount);
                break;
              case 'set':
                newCredits = amount;
                break;
              case 'reset':
                newCredits = currentCredits.credits_total;
                break;
              default:
                continue;
            }

            await supabaseAdmin
              .from('user_credits')
              .update({ credits_remaining: newCredits })
              .eq('user_id', userId)
              .eq('credit_type', 'geral');

            results.push({ userId, success: true, newBalance: newCredits });
          } catch (e) {
            results.push({ userId, success: false, error: e instanceof Error ? e.message : 'Unknown error' });
          }
        }

        // Log bulk action
        await supabaseAdmin
          .from('admin_audit_logs')
          .insert({
            admin_id: user.id,
            action_type: 'bulk_credit_adjustment',
            action_description: `Ajuste em lote: ${operation} ${amount} para ${userIds.length} usuários`,
            details: { operation, amount, userCount: userIds.length, reason, results }
          });

        return new Response(
          JSON.stringify({ success: true, results }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    return new Response(
      JSON.stringify({ error: 'Endpoint não encontrado' }),
      { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Admin credits error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Erro interno do servidor';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
