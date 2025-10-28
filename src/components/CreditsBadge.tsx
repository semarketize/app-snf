import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Coins } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface CreditBalance {
  credit_type: string;
  credits_remaining: number;
  credits_total: number;
}

export default function CreditsBadge() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [balances, setBalances] = useState<CreditBalance[]>([]);
  const [loading, setLoading] = useState(true);

  const loadBalances = async () => {
    if (!user) return;
    
    const { data, error } = await supabase
      .from('user_credits')
      .select('*')
      .eq('user_id', user.id)
      .order('credit_type');
    
    if (!error && data) {
      setBalances(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadBalances();
    
    // Atualizar a cada 30 segundos
    const interval = setInterval(loadBalances, 30000);
    return () => clearInterval(interval);
  }, [user]);

  const totalCredits = balances[0]?.credits_remaining || 0;
  const totalLimit = balances[0]?.credits_total || 50;
  const hasLowCredits = totalCredits <= 10;

  if (loading || balances.length === 0) return null;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className={`gap-2.5 h-9 px-4 rounded-full bg-primary/10 hover:bg-primary/20 transition-all duration-200 ${
              hasLowCredits ? 'bg-orange-100 hover:bg-orange-200 text-orange-700' : 'text-primary'
            }`}
            onClick={() => navigate('/comprar-creditos')}
          >
            <Coins className={`h-5 w-5 ${hasLowCredits ? 'animate-pulse' : ''}`} />
            <span className="font-bold text-base">{totalCredits}</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="p-3">
          <div className="space-y-2">
            <p className="text-xs font-semibold">Créditos Disponíveis</p>
            <div className="flex justify-between gap-4 text-sm">
              <span className="font-bold">{totalCredits}</span>
              <span className="text-muted-foreground">de {totalLimit}</span>
            </div>
            <p className="text-xs text-muted-foreground mt-2 pt-2 border-t">
              Renova automaticamente todo mês
            </p>
            <p className="text-xs text-muted-foreground">
              Clique para comprar mais créditos
            </p>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
