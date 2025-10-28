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


  const getDaysUntilReset = (resetDate: string) => {
    const days = Math.ceil((new Date(resetDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return days;
  };

  if (loading) return null;

  const balance = balances[0];
  if (!balance) return null;

  const percentage = (balance.credits_remaining / balance.credits_total) * 100;
  const isLow = balance.credits_remaining <= 10;
  const isEmpty = balance.credits_remaining === 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Coins className="h-5 w-5 text-primary" />
          Créditos Mensais
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-3xl font-bold">{balance.credits_remaining}</span>
            <Badge variant={isEmpty ? "destructive" : isLow ? "secondary" : "default"} className="text-base px-3 py-1">
              de {balance.credits_total}
            </Badge>
          </div>
          <Progress value={percentage} className="h-3" />
          <p className="text-sm text-muted-foreground flex items-center gap-1.5">
            <Calendar className="h-4 w-4" />
            Renova em {getDaysUntilReset(balance.reset_date)} dias
          </p>
          {isLow && (
            <Button 
              size="sm" 
              variant="outline" 
              className="w-full mt-2"
              onClick={() => navigate('/comprar-creditos')}
            >
              <ShoppingCart className="h-4 w-4 mr-2" />
              Comprar mais créditos
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
