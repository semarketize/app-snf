import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Coins, ShoppingCart, TrendingUp, Instagram, Video, Calendar, CreditCard } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";

interface CreditBalance {
  credit_type: string;
  credits_remaining: number;
  credits_total: number;
  reset_date: string;
}

interface CreditPackage {
  id: string;
  name: string;
  credit_type: string;
  credits_amount: number;
  price_brl: number;
  description: string;
}

export default function ComprarCreditos() {
  const { user } = useAuth();
  const [balances, setBalances] = useState<CreditBalance[]>([]);
  const [loading, setLoading] = useState(true);

  // Pacotes de exemplo (em produção, viriam do banco)
  const packages: CreditPackage[] = [
    {
      id: '1',
      name: 'Pacote Starter',
      credit_type: 'plano_marketing',
      credits_amount: 5,
      price_brl: 49.90,
      description: '+5 Planos de Marketing adicionais'
    },
    {
      id: '2',
      name: 'Pacote Pro',
      credit_type: 'plano_marketing',
      credits_amount: 15,
      price_brl: 119.90,
      description: '+15 Planos de Marketing adicionais'
    },
    {
      id: '3',
      name: 'Pacote Instagram Starter',
      credit_type: 'avaliacao_instagram',
      credits_amount: 5,
      price_brl: 39.90,
      description: '+5 Avaliações do Instagram adicionais'
    },
    {
      id: '4',
      name: 'Pacote Instagram Pro',
      credit_type: 'avaliacao_instagram',
      credits_amount: 15,
      price_brl: 99.90,
      description: '+15 Avaliações do Instagram adicionais'
    },
    {
      id: '5',
      name: 'Pacote VSE Starter',
      credit_type: 'campanha_vse',
      credits_amount: 10,
      price_brl: 59.90,
      description: '+10 Campanhas VSE adicionais'
    },
    {
      id: '6',
      name: 'Pacote VSE Pro',
      credit_type: 'campanha_vse',
      credits_amount: 30,
      price_brl: 149.90,
      description: '+30 Campanhas VSE adicionais'
    },
  ];

  useEffect(() => {
    loadBalances();
  }, [user]);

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

  const getLabel = (type: string) => {
    const labels: Record<string, string> = {
      'plano_marketing': 'Planos de Marketing',
      'avaliacao_instagram': 'Avaliações Instagram',
      'campanha_vse': 'Campanhas VSE'
    };
    return labels[type] || type;
  };

  const getIcon = (type: string) => {
    if (type === 'plano_marketing') return <TrendingUp className="h-5 w-5" />;
    if (type === 'avaliacao_instagram') return <Instagram className="h-5 w-5" />;
    return <Video className="h-5 w-5" />;
  };

  const getDaysUntilReset = (resetDate: string) => {
    const days = Math.ceil((new Date(resetDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return days;
  };

  const handleBuyPackage = (pkg: CreditPackage) => {
    // Em produção, aqui você integraria com Stripe ou outro gateway de pagamento
    toast.info("Sistema de pagamento em implementação", {
      description: "Em breve você poderá comprar créditos adicionais diretamente pela plataforma."
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Comprar Créditos</h1>
        <p className="text-muted-foreground">
          Adquira créditos adicionais para continuar usando nossos recursos
        </p>
      </div>

        {/* Saldo Atual */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Coins className="h-5 w-5 text-primary" />
              Seu Saldo Atual
            </CardTitle>
            <CardDescription>
              Créditos disponíveis até o próximo ciclo mensal
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-muted-foreground">Carregando...</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-3">
                {balances.map((balance) => {
                  const percentage = (balance.credits_remaining / balance.credits_total) * 100;
                  const isEmpty = balance.credits_remaining === 0;
                  
                  return (
                    <Card key={balance.credit_type}>
                      <CardContent className="pt-6 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {getIcon(balance.credit_type)}
                            <span className="text-sm font-medium">{getLabel(balance.credit_type)}</span>
                          </div>
                          <Badge variant={isEmpty ? "destructive" : "default"}>
                            {balance.credits_remaining}/{balance.credits_total}
                          </Badge>
                        </div>
                        <Progress value={percentage} className="h-2" />
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Renova em {getDaysUntilReset(balance.reset_date)} dias
                        </p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pacotes Disponíveis */}
        <div>
          <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
            <ShoppingCart className="h-6 w-6" />
            Pacotes Disponíveis
          </h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {packages.map((pkg) => (
              <Card key={pkg.id} className="flex flex-col">
                <CardHeader>
                  <div className="flex items-center gap-2 mb-2">
                    {getIcon(pkg.credit_type)}
                    <CardTitle className="text-lg">{pkg.name}</CardTitle>
                  </div>
                  <CardDescription>{pkg.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col justify-between">
                  <div className="mb-4">
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-bold">R$ {pkg.price_brl.toFixed(2)}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {pkg.credits_amount} créditos adicionais
                    </p>
                  </div>
                  <Button 
                    className="w-full gap-2" 
                    onClick={() => handleBuyPackage(pkg)}
                  >
                    <CreditCard className="h-4 w-4" />
                    Comprar Agora
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Informações */}
        <Card className="bg-muted/50">
          <CardHeader>
            <CardTitle className="text-lg">Como funcionam os créditos?</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>• Todos os usuários recebem créditos mensais gratuitos que renovam automaticamente</p>
            <p>• Créditos adicionais comprados não expiram e ficam disponíveis permanentemente</p>
            <p>• Os créditos adicionais são consumidos após os créditos mensais gratuitos</p>
            <p>• Você pode acompanhar seu saldo em tempo real no painel</p>
          </CardContent>
        </Card>
    </div>
  );
}
