import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export const useAdminAuth = () => {
  const { user, loading: authLoading } = useAuth();

  const { data: isSuperAdmin, isLoading: roleLoading, error } = useQuery({
    queryKey: ["is-super-admin", user?.id],
    queryFn: async () => {
      if (!user?.id) return false;
      
      const { data, error } = await supabase.rpc("is_super_admin", {
        _user_id: user.id,
      });
      
      if (error) {
        console.error("Error checking super admin status:", error);
        return false;
      }
      
      return data ?? false;
    },
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    gcTime: 10 * 60 * 1000,
  });

  return {
    isSuperAdmin: isSuperAdmin ?? false,
    loading: authLoading || roleLoading,
    error,
    user,
  };
};
