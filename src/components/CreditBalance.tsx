import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Coins, ShoppingCart, Calendar, TrendingUp, Instagram, Video } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { useNavigate } from "react-router-dom";

interface CreditBalance {
  credit_type: string;
  credits_remaining: number;
  credits_total: number;
  reset_date: string;
}

export default function CreditBalance() {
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
      'plano_marketing': 'Planos de Marketing',
      'avaliacao_instagram': 'Avaliações Instagram',
      'campanha_vse': 'Campanhas VSE'
    };
    return labels[type] || type;
  };

  const getIcon = (type: string) => {
    if (type === 'plano_marketing') return <TrendingUp className="h-4 w-4" />;
    if (type === 'avaliacao_instagram') return <Instagram className="h-4 w-4" />;
    return <Video className="h-4 w-4" />;
  };

  const getDaysUntilReset = (resetDate: string) => {
    const days = Math.ceil((new Date(resetDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return days;
  };

  if (loading) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Coins className="h-5 w-5 text-primary" />
          Seus Créditos Mensais
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {balances.map((balance) => {
          const percentage = (balance.credits_remaining / balance.credits_total) * 100;
          const isLow = balance.credits_remaining <= 1;
          const isEmpty = balance.credits_remaining === 0;
          
          return (
            <div key={balance.credit_type} className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {getIcon(balance.credit_type)}
                  <span className="text-sm font-medium">{getLabel(balance.credit_type)}</span>
                </div>
                <Badge variant={isEmpty ? "destructive" : isLow ? "secondary" : "default"}>
                  {balance.credits_remaining}/{balance.credits_total}
                </Badge>
              </div>
              <Progress value={percentage} className="h-2" />
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                Renova em {getDaysUntilReset(balance.reset_date)} dias
              </p>
              {isLow && (
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="w-full"
                  onClick={() => navigate('/comprar-creditos')}
                >
                  <ShoppingCart className="h-3 w-3 mr-2" />
                  Comprar mais créditos
                </Button>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
