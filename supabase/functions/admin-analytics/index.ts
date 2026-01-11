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
    const path = url.pathname.split('/').filter(Boolean);
    const action = path[path.length - 1];

    if (req.method === 'GET') {
      if (action === 'admin-analytics' || action === 'overview') {
        // Get comprehensive stats
        const { count: totalUsers } = await supabaseAdmin
          .from('profiles')
          .select('*', { count: 'exact', head: true });

        const { count: activeUsers } = await supabaseAdmin
          .from('profiles')
          .select('*', { count: 'exact', head: true })
          .eq('is_active', true);

        const { count: superAdmins } = await supabaseAdmin
          .from('user_roles')
          .select('*', { count: 'exact', head: true })
          .eq('role', 'super_admin');

        const { count: admins } = await supabaseAdmin
          .from('user_roles')
          .select('*', { count: 'exact', head: true })
          .eq('role', 'admin');

        const { data: credits } = await supabaseAdmin
          .from('user_credits')
          .select('credits_remaining, credits_total');

        const totalCreditsRemaining = credits?.reduce((acc, c) => acc + (c.credits_remaining || 0), 0) || 0;
        const totalCreditsConsumed = credits?.reduce((acc, c) => acc + ((c.credits_total || 0) - (c.credits_remaining || 0)), 0) || 0;

        const { count: totalPlanos } = await supabaseAdmin
          .from('plano_marketing')
          .select('*', { count: 'exact', head: true });

        const { count: totalAvaliacoes } = await supabaseAdmin
          .from('avaliacao_instagram')
          .select('*', { count: 'exact', head: true });

        const { count: totalRoteiros } = await supabaseAdmin
          .from('vse_roteiro')
          .select('*', { count: 'exact', head: true });

        const { count: totalCampanhas } = await supabaseAdmin
          .from('fanometro')
          .select('*', { count: 'exact', head: true });

        // Users by period
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const thisWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        const thisMonth = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

        const { count: usersToday } = await supabaseAdmin
          .from('profiles')
          .select('*', { count: 'exact', head: true })
          .gte('created_at', today.toISOString());

        const { count: usersThisWeek } = await supabaseAdmin
          .from('profiles')
          .select('*', { count: 'exact', head: true })
          .gte('created_at', thisWeek.toISOString());

        const { count: usersThisMonth } = await supabaseAdmin
          .from('profiles')
          .select('*', { count: 'exact', head: true })
          .gte('created_at', thisMonth.toISOString());

        return new Response(
          JSON.stringify({
            users: {
              total: totalUsers || 0,
              active: activeUsers || 0,
              inactive: (totalUsers || 0) - (activeUsers || 0),
              superAdmins: superAdmins || 0,
              admins: admins || 0,
              today: usersToday || 0,
              thisWeek: usersThisWeek || 0,
              thisMonth: usersThisMonth || 0
            },
            credits: {
              totalRemaining: totalCreditsRemaining,
              totalConsumed: totalCreditsConsumed,
              avgPerUser: credits?.length ? Math.round(totalCreditsRemaining / credits.length) : 0
            },
            activity: {
              planosMarketing: totalPlanos || 0,
              avaliacoesInstagram: totalAvaliacoes || 0,
              roteirosVse: totalRoteiros || 0,
              campanhasFanometro: totalCampanhas || 0,
              total: (totalPlanos || 0) + (totalAvaliacoes || 0) + (totalRoteiros || 0) + (totalCampanhas || 0)
            }
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (action === 'growth') {
        // Get user growth over the last 12 months
        const months = [];
        const now = new Date();
        
        for (let i = 11; i >= 0; i--) {
          const startDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
          const endDate = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
          
          const { count } = await supabaseAdmin
            .from('profiles')
            .select('*', { count: 'exact', head: true })
            .gte('created_at', startDate.toISOString())
            .lte('created_at', endDate.toISOString());

          months.push({
            month: startDate.toLocaleString('pt-BR', { month: 'short', year: '2-digit' }),
            users: count || 0
          });
        }

        return new Response(
          JSON.stringify({ growth: months }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (action === 'usage') {
        // Get feature usage breakdown
        const days = parseInt(url.searchParams.get('days') || '30');
        const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

        const { count: planos } = await supabaseAdmin
          .from('plano_marketing')
          .select('*', { count: 'exact', head: true })
          .gte('created_at', startDate.toISOString());

        const { count: avaliacoes } = await supabaseAdmin
          .from('avaliacao_instagram')
          .select('*', { count: 'exact', head: true })
          .gte('created_at', startDate.toISOString());

        const { count: roteiros } = await supabaseAdmin
          .from('vse_roteiro')
          .select('*', { count: 'exact', head: true })
          .gte('created_at', startDate.toISOString());

        const { count: campanhas } = await supabaseAdmin
          .from('fanometro')
          .select('*', { count: 'exact', head: true })
          .gte('created_at', startDate.toISOString());

        return new Response(
          JSON.stringify({
            period: `${days} dias`,
            usage: [
              { name: 'Planos de Marketing', value: planos || 0, color: '#8B5CF6' },
              { name: 'Avaliações Instagram', value: avaliacoes || 0, color: '#EC4899' },
              { name: 'Roteiros VSE', value: roteiros || 0, color: '#10B981' },
              { name: 'Campanhas Fanômetro', value: campanhas || 0, color: '#F59E0B' }
            ]
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (action === 'recent-users') {
        const { data: users, error } = await supabaseAdmin
          .from('profiles')
          .select('id, full_name, email, nome_empresa, created_at, is_active')
          .order('created_at', { ascending: false })
          .limit(10);

        if (error) throw error;

        return new Response(
          JSON.stringify({ users }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (action === 'audit-logs') {
        const page = parseInt(url.searchParams.get('page') || '1');
        const limit = parseInt(url.searchParams.get('limit') || '50');
        const offset = (page - 1) * limit;

        const { data: logs, error, count } = await supabaseAdmin
          .from('admin_audit_logs')
          .select('*', { count: 'exact' })
          .order('created_at', { ascending: false })
          .range(offset, offset + limit - 1);

        if (error) throw error;

        // Enrich with user info
        const enrichedLogs = [];
        for (const log of logs || []) {
          const { data: adminProfile } = await supabaseAdmin
            .from('profiles')
            .select('full_name, email')
            .eq('id', log.admin_id)
            .single();

          let targetProfile = null;
          if (log.target_user_id) {
            const { data } = await supabaseAdmin
              .from('profiles')
              .select('full_name, email')
              .eq('id', log.target_user_id)
              .single();
            targetProfile = data;
          }

          enrichedLogs.push({
            ...log,
            admin: adminProfile,
            target: targetProfile
          });
        }

        return new Response(
          JSON.stringify({ 
            logs: enrichedLogs, 
            total: count, 
            page, 
            limit,
            totalPages: Math.ceil((count || 0) / limit)
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    return new Response(
      JSON.stringify({ error: 'Endpoint não encontrado' }),
      { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Admin analytics error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Erro interno do servidor';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
