import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Invalid token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify super_admin role
    const { data: isSuperAdmin } = await supabaseAdmin.rpc("is_super_admin", { _user_id: user.id });
    if (!isSuperAdmin) {
      return new Response(
        JSON.stringify({ error: "Unauthorized: Super admin access required" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (req.method === "GET") {
      // Get all settings
      const { data: settings, error } = await supabaseAdmin
        .from("system_settings")
        .select("*")
        .order("key");

      if (error) throw error;

      // Transform to key-value object
      const settingsObject: Record<string, any> = {};
      settings?.forEach((s: any) => {
        settingsObject[s.key] = {
          value: s.value,
          description: s.description,
          updated_at: s.updated_at,
        };
      });

      return new Response(
        JSON.stringify(settingsObject),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (req.method === "POST") {
      const body = await req.json();
      const { key, value } = body;

      if (!key) {
        return new Response(
          JSON.stringify({ error: "Key is required" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Update or insert setting
      const { data, error } = await supabaseAdmin
        .from("system_settings")
        .upsert(
          {
            key,
            value: typeof value === "string" ? JSON.stringify(value) : value,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "key" }
        )
        .select()
        .single();

      if (error) throw error;

      // Log the action
      await supabaseAdmin.from("admin_audit_logs").insert({
        admin_id: user.id,
        action_type: "setting_updated",
        action_description: `Configuração "${key}" atualizada`,
        details: { key, old_value: null, new_value: value },
      });

      return new Response(
        JSON.stringify(data),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (req.method === "PUT") {
      // Bulk update settings
      const body = await req.json();
      const { settings } = body;

      if (!settings || !Array.isArray(settings)) {
        return new Response(
          JSON.stringify({ error: "Settings array is required" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const updates = settings.map((s: { key: string; value: any }) => ({
        key: s.key,
        value: typeof s.value === "string" ? JSON.stringify(s.value) : s.value,
        updated_at: new Date().toISOString(),
      }));

      const { error } = await supabaseAdmin
        .from("system_settings")
        .upsert(updates, { onConflict: "key" });

      if (error) throw error;

      // Log the action
      await supabaseAdmin.from("admin_audit_logs").insert({
        admin_id: user.id,
        action_type: "settings_bulk_updated",
        action_description: `${settings.length} configurações atualizadas`,
        details: { updated_keys: settings.map((s: { key: string }) => s.key) },
      });

      return new Response(
        JSON.stringify({ success: true }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Error in admin-settings:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});