import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Target, Instagram, Video, BarChart3, GraduationCap, Award, Star } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";

const ACHIEVEMENTS = [
  { name: "Backstage", minFollowers: 0, icon: "🎭", color: "from-gray-400 to-gray-600" },
  { name: "Spotlight", minFollowers: 1000, icon: "💡", color: "from-yellow-400 to-yellow-600" },
  { name: "Broadway", minFollowers: 5000, icon: "🎪", color: "from-pink-400 to-pink-600" },
  { name: "Oscar", minFollowers: 10000, icon: "🏆", color: "from-purple-400 to-purple-600" },
  { name: "Blockbuster", minFollowers: 50000, icon: "🎬", color: "from-blue-400 to-blue-600" },
  { name: "Legend", minFollowers: 100000, icon: "⭐", color: "from-amber-400 to-amber-600" },
];

export default function Dashboard() {
  const { user } = useAuth();
  const [currentFollowers, setCurrentFollowers] = useState(1700); // This would come from the database
  
  const currentAchievement = ACHIEVEMENTS.reduce((prev, curr) => 
    currentFollowers >= curr.minFollowers && curr.minFollowers > prev.minFollowers ? curr : prev
  );
  
  const nextAchievement = ACHIEVEMENTS.find(a => a.minFollowers > currentFollowers);
  const progressToNext = nextAchievement 
    ? ((currentFollowers - currentAchievement.minFollowers) / (nextAchievement.minFollowers - currentAchievement.minFollowers)) * 100
    : 100;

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
            <div className="text-2xl font-bold text-primary">R$ 0,00</div>
            <p className="text-xs text-muted-foreground">Total de investimento</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Seguidores</CardTitle>
            <span className="text-2xl">👥</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-secondary">+0</div>
            <p className="text-xs text-muted-foreground">Total ganhos</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Visitas ao Perfil</CardTitle>
            <span className="text-2xl">👁️</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-success">+0</div>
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
          <Card className="sticky top-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="w-5 h-5 text-gamification" />
                Sua Evolução
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Achievement Badge */}
              <div className="flex flex-col items-center text-center">
                <div className={`w-24 h-24 rounded-full bg-gradient-to-br ${currentAchievement.color} flex items-center justify-center text-4xl mb-3 shadow-lg`}>
                  {currentAchievement.icon}
                </div>
                <Badge variant="secondary" className="mb-2">{currentAchievement.name}</Badge>
                <p className="text-sm text-muted-foreground">Conquista Atual</p>
              </div>

              {/* Follower Count */}
              <div className="text-center">
                <div className="text-3xl font-bold text-primary mb-1">{currentFollowers.toLocaleString()}</div>
                <p className="text-sm text-muted-foreground">Seguidores Atuais</p>
              </div>

              {/* Progress to Next */}
              {nextAchievement && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Próxima conquista</span>
                    <span className="font-medium">{nextAchievement.name}</span>
                  </div>
                  <Progress value={progressToNext} className="h-2" />
                  <p className="text-xs text-muted-foreground text-center">
                    Faltam {(nextAchievement.minFollowers - currentFollowers).toLocaleString()} seguidores
                  </p>
                </div>
              )}

              <Button variant="outline" className="w-full" size="sm">
                <Star className="w-4 h-4 mr-2" />
                Ver próximas conquistas
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
