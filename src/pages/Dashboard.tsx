import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Target, Instagram, Video, BarChart3, GraduationCap } from "lucide-react";
import { GamificationWidget } from "@/components/GamificationWidget";
import { ChatAssistant } from "@/components/ChatAssistant";
import { supabase } from "@/integrations/supabase/client";

export default function Dashboard() {
  const { user } = useAuth();
  const [kpis, setKpis] = useState({
    totalInvestido: 0,
    totalSeguidores: 0,
    totalVisitas: 0,
  });

  useEffect(() => {
    loadKPIs();
  }, [user]);

  const loadKPIs = async () => {
    if (!user) return;

    const { data: campanhas } = await supabase
      .from('fanometro')
      .select('*')
      .eq('user_id', user.id);

    if (campanhas) {
      const totalInvestido = campanhas.reduce((acc, camp) => acc + camp.investimento, 0);
      const totalSeguidores = campanhas.reduce(
        (acc, camp) => acc + (camp.seguidores_depois - camp.seguidores_antes),
        0
      );
      const totalVisitas = campanhas.reduce(
        (acc, camp) => acc + (camp.visitas_perfil_depois - camp.visitas_perfil_antes),
        0
      );

      setKpis({ totalInvestido, totalSeguidores, totalVisitas });
    }
  };

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div>
        <h1 className="text-3xl font-bold">Olá, {user?.user_metadata?.full_name || "Usuário"}! 👋</h1>
        <p className="text-muted-foreground">Bem-vindo ao seu painel de controle</p>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Valor Investido</CardTitle>
            <span className="text-2xl">💰</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">
              R$ {kpis.totalInvestido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-muted-foreground">Total de investimento</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Seguidores</CardTitle>
            <span className="text-2xl">👥</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-secondary">+{kpis.totalSeguidores.toLocaleString('pt-BR')}</div>
            <p className="text-xs text-muted-foreground">Total ganhos</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Visitas ao Perfil</CardTitle>
            <span className="text-2xl">👁️</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-success">+{kpis.totalVisitas.toLocaleString('pt-BR')}</div>
            <p className="text-xs text-muted-foreground">Total ganhos</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Journey Start */}
          <Card className="border-2 border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="text-2xl">🚀</span>
                Sua Jornada Começa Agora
              </CardTitle>
              <CardDescription>
                Siga estes passos para destravar o potencial do seu negócio
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-3 p-3 bg-success/10 rounded-lg border border-success/20">
                <div className="w-6 h-6 rounded-full bg-success flex items-center justify-center text-white text-sm">✓</div>
                <span className="flex-1 text-sm font-medium">Crie seu Plano de Marketing</span>
              </div>
              <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                <div className="w-6 h-6 rounded-full bg-muted-foreground/20 flex items-center justify-center text-sm">2</div>
                <span className="flex-1 text-sm">Faça uma avaliação do seu Instagram</span>
              </div>
              <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                <div className="w-6 h-6 rounded-full bg-muted-foreground/20 flex items-center justify-center text-sm">3</div>
                <span className="flex-1 text-sm">Gere sua primeira campanha</span>
              </div>
            </CardContent>
          </Card>

          {/* Quick Access Tools */}
          <div>
            <h2 className="text-xl font-bold mb-4">🔥 Acesso Rápido</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="hover:shadow-md transition-shadow cursor-pointer group" onClick={() => window.location.href = "/plano-marketing"}>
                <CardHeader>
                  <div className="w-12 h-12 rounded-lg bg-gradient-primary flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                    <Target className="w-6 h-6 text-white" />
                  </div>
                  <CardTitle className="text-lg">Plano de Marketing</CardTitle>
                  <CardDescription>Análise completa de mercado e estratégias</CardDescription>
                </CardHeader>
              </Card>

              <Card className="hover:shadow-md transition-shadow cursor-pointer group" onClick={() => window.location.href = "/gerador-campanha"}>
                <CardHeader>
                  <div className="w-12 h-12 rounded-lg bg-gradient-primary flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                    <Video className="w-6 h-6 text-white" />
                  </div>
                  <CardTitle className="text-lg">Gerador de Campanha</CardTitle>
                  <CardDescription>Crie roteiros de vídeo com IA</CardDescription>
                </CardHeader>
              </Card>

              <Card className="hover:shadow-md transition-shadow cursor-pointer group" onClick={() => window.location.href = "/avaliador-instagram"}>
                <CardHeader>
                  <div className="w-12 h-12 rounded-lg bg-gradient-primary flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                    <Instagram className="w-6 h-6 text-white" />
                  </div>
                  <CardTitle className="text-lg">Avaliador de Instagram</CardTitle>
                  <CardDescription>Diagnóstico rápido do seu perfil</CardDescription>
                </CardHeader>
              </Card>

              <Card className="hover:shadow-md transition-shadow cursor-pointer group" onClick={() => window.location.href = "/fanometro"}>
                <CardHeader>
                  <div className="w-12 h-12 rounded-lg bg-gradient-primary flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                    <BarChart3 className="w-6 h-6 text-white" />
                  </div>
                  <CardTitle className="text-lg">Fãdômetro</CardTitle>
                  <CardDescription>Acompanhe suas campanhas</CardDescription>
                </CardHeader>
              </Card>
            </div>
          </div>

          {/* Portal de Aulas */}
          <Card className="bg-gradient-hero text-white overflow-hidden relative">
            <div className="absolute inset-0 bg-black/20" />
            <CardHeader className="relative z-10">
              <div className="flex items-center gap-2 mb-2">
                <GraduationCap className="w-8 h-8" />
                <CardTitle className="text-2xl">Acesse o Portal de Aulas</CardTitle>
              </div>
              <CardDescription className="text-white/90">
                Acesse todas as suas aulas, materiais complementares e acompanhe seu progresso de aprendizado em um só lugar.
              </CardDescription>
            </CardHeader>
            <CardContent className="relative z-10">
              <Button 
                size="lg" 
                variant="secondary"
                onClick={() => window.open("https://clube.semarketize.com", "_blank")}
              >
                Acessar Portal de Aulas
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Gamification Sidebar */}
        <div>
          <GamificationWidget />
        </div>
      </div>

      {/* Chat Assistant */}
      <ChatAssistant />
    </div>
  );
}
