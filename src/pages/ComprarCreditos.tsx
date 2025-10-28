import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Coins, Calendar, Sparkles } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface CreditBalance {
  credit_type: string;
  credits_remaining: number;
  credits_total: number;
  reset_date: string;
}

export default function ComprarCreditos() {
  const { user } = useAuth();
  const [balance, setBalance] = useState<CreditBalance | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadBalances();
  }, [user]);

  const loadBalances = async () => {
    if (!user) return;
    
    const { data, error } = await supabase
      .from('user_credits')
      .select('*')
      .eq('user_id', user.id)
      .eq('credit_type', 'geral')
      .single();
    
    if (!error && data) {
      setBalance(data);
    }
    setLoading(false);
  };

  const getDaysUntilReset = (resetDate: string) => {
    const days = Math.ceil((new Date(resetDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return days;
  };


  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Créditos</h1>
        <p className="text-muted-foreground">
          Gerencie seus créditos mensais e acompanhe seu saldo
        </p>
      </div>

      {/* Saldo Atual */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Coins className="h-5 w-5 text-primary" />
            Seu Saldo de Créditos
          </CardTitle>
          <CardDescription>
            Pool único de créditos para usar em todos os recursos
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Carregando...</p>
          ) : balance ? (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-4xl font-bold">{balance.credits_remaining}</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    de {balance.credits_total} créditos disponíveis
                  </p>
                </div>
                <Badge variant={balance.credits_remaining === 0 ? "destructive" : balance.credits_remaining <= 10 ? "secondary" : "default"} className="text-lg px-4 py-2">
                  {Math.round((balance.credits_remaining / balance.credits_total) * 100)}%
                </Badge>
              </div>
              
              <Progress 
                value={(balance.credits_remaining / balance.credits_total) * 100} 
                className="h-3"
              />
              
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <span>Renova em {getDaysUntilReset(balance.reset_date)} dias</span>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhum saldo encontrado</p>
          )}
        </CardContent>
      </Card>

      {/* Comprar Créditos - Em Breve */}
      <Card className="border-2 border-dashed">
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <div className="rounded-full bg-primary/10 p-4 mb-4">
            <Sparkles className="h-8 w-8 text-primary" />
          </div>
          <h3 className="text-xl font-semibold mb-2">Compra de Créditos Adicionais</h3>
          <p className="text-muted-foreground max-w-md mb-4">
            Em breve você poderá adquirir créditos adicionais para expandir ainda mais o uso da plataforma.
          </p>
          <Badge variant="secondary" className="text-base px-4 py-2">
            Em Breve
          </Badge>
        </CardContent>
      </Card>

      {/* Informações */}
      <Card className="bg-muted/50">
        <CardHeader>
          <CardTitle className="text-lg">Como funcionam os créditos?</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>• Você possui um pool único de 50 créditos mensais que renovam automaticamente</p>
          <p>• Use seus créditos para gerar planos de marketing, avaliar perfis do Instagram ou criar campanhas VSE</p>
          <p>• Os créditos são consumidos independentemente da funcionalidade escolhida</p>
          <p>• Acompanhe seu saldo em tempo real no canto superior direito da tela</p>
        </CardContent>
      </Card>
    </div>
  );
}
