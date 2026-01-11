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

    const url = new URL(req.url);
    const action = url.searchParams.get("action");

    if (req.method === "GET") {
      // Get notifications
      const limit = parseInt(url.searchParams.get("limit") || "20");
      const unreadOnly = url.searchParams.get("unread_only") === "true";

      let query = supabaseAdmin
        .from("admin_notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit);

      if (unreadOnly) {
        query = query.eq("is_read", false);
      }

      const { data: notifications, error: notifError } = await query;

      if (notifError) {
        throw notifError;
      }

      // Get unread count
      const { count: unreadCount } = await supabaseAdmin
        .from("admin_notifications")
        .select("*", { count: "exact", head: true })
        .eq("is_read", false);

      return new Response(
        JSON.stringify({ notifications, unreadCount: unreadCount || 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (req.method === "POST") {
      const body = await req.json();

      if (action === "mark-read") {
        // Mark single or all notifications as read
        const { notificationId, markAll } = body;

        if (markAll) {
          await supabaseAdmin
            .from("admin_notifications")
            .update({ is_read: true })
            .eq("is_read", false);
        } else if (notificationId) {
          await supabaseAdmin
            .from("admin_notifications")
            .update({ is_read: true })
            .eq("id", notificationId);
        }

        return new Response(
          JSON.stringify({ success: true }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (action === "delete") {
        const { notificationId } = body;

        if (notificationId) {
          await supabaseAdmin
            .from("admin_notifications")
            .delete()
            .eq("id", notificationId);
        }

        return new Response(
          JSON.stringify({ success: true }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (action === "clear-old") {
        // Delete notifications older than 30 days
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        await supabaseAdmin
          .from("admin_notifications")
          .delete()
          .lt("created_at", thirtyDaysAgo.toISOString());

        return new Response(
          JSON.stringify({ success: true }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (action === "create") {
        // Create a manual notification (for testing or manual alerts)
        const { type, title, message, severity } = body;

        const { data, error } = await supabaseAdmin
          .from("admin_notifications")
          .insert({
            type: type || "manual",
            title,
            message,
            severity: severity || "info",
          })
          .select()
          .single();

        if (error) throw error;

        return new Response(
          JSON.stringify(data),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    return new Response(
      JSON.stringify({ error: "Unknown action" }),
      { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Error in admin-notifications:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});