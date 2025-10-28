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

  const getLabel = (type: string) => {
    const labels: Record<string, string> = {
      'plano_marketing': 'Planos',
      'avaliacao_instagram': 'Avaliações',
      'campanha_vse': 'Campanhas'
    };
    return labels[type] || type;
  };

  const totalCredits = balances.reduce((sum, b) => sum + b.credits_remaining, 0);
  const hasLowCredits = balances.some(b => b.credits_remaining <= 1);

  if (loading || balances.length === 0) return null;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className={`gap-2 h-9 ${hasLowCredits ? 'text-orange-600 hover:text-orange-700' : ''}`}
            onClick={() => navigate('/comprar-creditos')}
          >
            <Coins className={`h-4 w-4 ${hasLowCredits ? 'animate-pulse' : ''}`} />
            <span className="font-semibold">{totalCredits}</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="p-3">
          <div className="space-y-2">
            <p className="text-xs font-semibold mb-2">Créditos Mensais:</p>
            {balances.map((balance) => (
              <div key={balance.credit_type} className="flex justify-between gap-4 text-xs">
                <span className="text-muted-foreground">{getLabel(balance.credit_type)}:</span>
                <span className="font-medium">{balance.credits_remaining}/{balance.credits_total}</span>
              </div>
            ))}
            <p className="text-xs text-muted-foreground mt-2 pt-2 border-t">
              Clique para comprar mais créditos
            </p>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
