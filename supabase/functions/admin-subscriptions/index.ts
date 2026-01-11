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
      // List subscription plans
      if (action === 'plans') {
        // List all subscription plans
        const { data: plans, error } = await supabaseAdmin
          .from('subscription_plans')
          .select('*')
          .order('sort_order', { ascending: true });

        if (error) throw error;

        // Get subscriber count for each plan
        const plansWithCounts = await Promise.all(
          (plans || []).map(async (plan) => {
            const { count } = await supabaseAdmin
              .from('user_subscriptions')
              .select('*', { count: 'exact', head: true })
              .eq('plan_id', plan.id)
              .eq('status', 'active');

            return { ...plan, subscribers_count: count || 0 };
          })
        );

        // Return array directly for frontend compatibility
        return new Response(
          JSON.stringify(plansWithCounts),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (action === 'user-subscriptions') {
        // List all user subscriptions
        const page = parseInt(url.searchParams.get('page') || '1');
        const limit = parseInt(url.searchParams.get('limit') || '20');
        const status = url.searchParams.get('status') || '';
        const offset = (page - 1) * limit;

        let query = supabaseAdmin
          .from('user_subscriptions')
          .select(`
            *,
            subscription_plans(name, monthly_credits, price)
          `, { count: 'exact' });

        if (status) {
          query = query.eq('status', status);
        }

        const { data: subscriptions, error, count } = await query
          .order('created_at', { ascending: false })
          .range(offset, offset + limit - 1);

        if (error) throw error;

        // Enrich with user info
        const enrichedSubscriptions = await Promise.all(
          (subscriptions || []).map(async (sub) => {
            const { data: profile } = await supabaseAdmin
              .from('profiles')
              .select('full_name, email, nome_empresa')
              .eq('id', sub.user_id)
              .single();

            return { ...sub, user: profile, plan: sub.subscription_plans };
          })
        );

        return new Response(
          JSON.stringify({ 
            subscriptions: enrichedSubscriptions, 
            total: count, 
            page, 
            limit,
            totalPages: Math.ceil((count || 0) / limit)
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    if (req.method === 'POST') {
      const body = await req.json();

      if (action === 'create-plan') {
        const { name, description, monthly_credits, price, features, billing_period } = body;
        
        const { data: plan, error } = await supabaseAdmin
          .from('subscription_plans')
          .insert({
            name,
            description,
            monthly_credits: monthly_credits || 50,
            price: price || 0,
            features: features || [],
            billing_period: billing_period || 'monthly',
            sort_order: 99
          })
          .select()
          .single();

        if (error) throw error;

        // Log action
        await supabaseAdmin
          .from('admin_audit_logs')
          .insert({
            admin_id: user.id,
            action_type: 'plan_created',
            action_description: `Plano criado: ${name}`,
            details: { plan_id: plan.id, name, monthly_credits, price }
          });

        return new Response(
          JSON.stringify({ success: true, plan, message: 'Plano criado com sucesso' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (action === 'update-plan') {
        const { planId, updates } = body;
        
        const { data: plan, error } = await supabaseAdmin
          .from('subscription_plans')
          .update(updates)
          .eq('id', planId)
          .select()
          .single();

        if (error) throw error;

        // Log action
        await supabaseAdmin
          .from('admin_audit_logs')
          .insert({
            admin_id: user.id,
            action_type: 'plan_updated',
            action_description: `Plano atualizado: ${plan.name}`,
            details: { plan_id: planId, updates }
          });

        return new Response(
          JSON.stringify({ success: true, plan, message: 'Plano atualizado' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (action === 'toggle-plan') {
        const { planId, isActive } = body;
        
        const { error } = await supabaseAdmin
          .from('subscription_plans')
          .update({ is_active: isActive })
          .eq('id', planId);

        if (error) throw error;

        // Log action
        await supabaseAdmin
          .from('admin_audit_logs')
          .insert({
            admin_id: user.id,
            action_type: isActive ? 'plan_activated' : 'plan_deactivated',
            action_description: `Plano ${isActive ? 'ativado' : 'desativado'}`,
            details: { plan_id: planId }
          });

        return new Response(
          JSON.stringify({ success: true, message: isActive ? 'Plano ativado' : 'Plano desativado' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (action === 'assign-plan') {
        const { userId, planId } = body;
        
        // Get plan details
        const { data: plan } = await supabaseAdmin
          .from('subscription_plans')
          .select('*')
          .eq('id', planId)
          .single();

        if (!plan) throw new Error('Plano não encontrado');

        // Upsert subscription
        const { data: subscription, error } = await supabaseAdmin
          .from('user_subscriptions')
          .upsert({
            user_id: userId,
            plan_id: planId,
            status: 'active',
            start_date: new Date().toISOString(),
            end_date: plan.billing_period === 'monthly' 
              ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
              : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
          }, { onConflict: 'user_id' })
          .select()
          .single();

        if (error) throw error;

        // Update user credits based on plan
        await supabaseAdmin
          .from('user_credits')
          .update({ 
            credits_total: plan.monthly_credits,
            credits_remaining: plan.monthly_credits
          })
          .eq('user_id', userId)
          .eq('credit_type', 'geral');

        // Log action
        await supabaseAdmin
          .from('admin_audit_logs')
          .insert({
            admin_id: user.id,
            target_user_id: userId,
            action_type: 'subscription_assigned',
            action_description: `Plano atribuído: ${plan.name}`,
            details: { plan_id: planId, plan_name: plan.name }
          });

        return new Response(
          JSON.stringify({ success: true, subscription, message: 'Plano atribuído com sucesso' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (action === 'cancel-subscription') {
        const { userId, reason } = body;
        
        const { error } = await supabaseAdmin
          .from('user_subscriptions')
          .update({
            status: 'cancelled',
            cancelled_at: new Date().toISOString(),
            cancelled_by: user.id,
            cancellation_reason: reason
          })
          .eq('user_id', userId);

        if (error) throw error;

        // Log action
        await supabaseAdmin
          .from('admin_audit_logs')
          .insert({
            admin_id: user.id,
            target_user_id: userId,
            action_type: 'subscription_cancelled',
            action_description: 'Assinatura cancelada',
            details: { reason }
          });

        return new Response(
          JSON.stringify({ success: true, message: 'Assinatura cancelada' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    return new Response(
      JSON.stringify({ error: 'Endpoint não encontrado' }),
      { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Admin subscriptions error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Erro interno do servidor';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
