import { useState, useEffect } from "react";
import { Trophy, Lock, Target, ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { CircularProgress } from "./CircularProgress";
import { motion } from "framer-motion";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";

interface Achievement {
  id: string;
  name: string;
  description: string;
  requiredFollowers: number;
  icon: string;
  color: string;
}

const achievements: Achievement[] = [
  {
    id: 'backstage',
    name: 'Backstage',
    description: 'Você está nos bastidores, preparando seu show!',
    requiredFollowers: 0,
    icon: '🎬',
    color: 'from-gray-500 to-gray-700',
  },
  {
    id: 'spotlight',
    name: 'Spotlight',
    description: 'Os holofotes estão em você! Continue brilhando!',
    requiredFollowers: 1000,
    icon: '💡',
    color: 'from-yellow-500 to-yellow-700',
  },
  {
    id: 'broadway',
    name: 'Broadway',
    description: 'Você está dominando os palcos principais!',
    requiredFollowers: 5000,
    icon: '🎭',
    color: 'from-blue-500 to-blue-700',
  },
  {
    id: 'oscar',
    name: 'Oscar',
    description: 'Premiado! Seu desempenho é excepcional!',
    requiredFollowers: 10000,
    icon: '🏆',
    color: 'from-amber-500 to-amber-700',
  },
  {
    id: 'blockbuster',
    name: 'Blockbuster',
    description: 'Sucesso de bilheteria! Você é uma estrela!',
    requiredFollowers: 25000,
    icon: '🌟',
    color: 'from-purple-500 to-purple-700',
  },
  {
    id: 'legend',
    name: 'Legend',
    description: 'Lendário! Você alcançou o topo do estrelato!',
    requiredFollowers: 50000,
    icon: '👑',
    color: 'from-pink-500 to-pink-700',
  },
];

export function GamificationWidget() {
  const { user } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentFollowers, setCurrentFollowers] = useState(0);
  const [currentAchievement, setCurrentAchievement] = useState<Achievement>(achievements[0]);
  const [nextAchievement, setNextAchievement] = useState<Achievement | null>(achievements[1]);
  const [progress, setProgress] = useState(0);
  const [instagramHandle, setInstagramHandle] = useState<string>("");

  useEffect(() => {
    if (user) {
      loadFollowersData();
    }
  }, [user]);

  const loadFollowersData = async () => {
    if (!user) return;

    // Buscar seguidores iniciais do perfil e handle do Instagram
    const { data: profileData } = await supabase
      .from('profiles')
      .select('seguidores_iniciais, instagram_handle')
      .eq('id', user.id)
      .single();

    // Buscar crescimento total das campanhas
    const { data: campanhasData } = await supabase
      .from('fanometro')
      .select('seguidores_antes, seguidores_depois')
      .eq('user_id', user.id);

    const iniciais = profileData?.seguidores_iniciais || 0;
    const crescimento = campanhasData?.reduce(
      (acc, camp) => acc + (camp.seguidores_depois - camp.seguidores_antes),
      0
    ) || 0;

    const total = iniciais + crescimento;
    setCurrentFollowers(total);
    setInstagramHandle(profileData?.instagram_handle || "");
    updateAchievements(total);
  };

  const updateAchievements = (followers: number) => {
    // Encontrar conquista atual
    let current = achievements[0];
    let next: Achievement | null = achievements[1];

    for (let i = achievements.length - 1; i >= 0; i--) {
      if (followers >= achievements[i].requiredFollowers) {
        current = achievements[i];
        next = achievements[i + 1] || null;
        break;
      }
    }

    setCurrentAchievement(current);
    setNextAchievement(next);

    // Calcular progresso
    if (!next || current.id === next.id) {
      setProgress(100);
    } else {
      const progressValue = 
        ((followers - current.requiredFollowers) / 
        (next.requiredFollowers - current.requiredFollowers)) * 100;
      setProgress(Math.min(progressValue, 100));
    }
  };

  const formatarNumero = (num: number): string => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1).replace('.0', '') + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1).replace('.0', '') + 'K';
    }
    return num.toLocaleString('pt-BR');
  };

  const getBadgeColor = (achievementId: string) => {
    const colors: Record<string, string> = {
      backstage: 'border-gray-300 bg-gray-100 text-gray-700',
      spotlight: 'border-yellow-300 bg-yellow-100 text-yellow-700',
      broadway: 'border-purple-300 bg-purple-100 text-purple-700',
      oscar: 'border-amber-300 bg-amber-100 text-amber-700',
      blockbuster: 'border-red-300 bg-red-100 text-red-700',
      legend: 'border-indigo-300 bg-gradient-to-r from-purple-100 to-pink-100 text-indigo-700',
    };
    return colors[achievementId] || colors.backstage;
  };

  const isAchievementUnlocked = (achievement: Achievement) => {
    return currentFollowers >= achievement.requiredFollowers;
  };

  return (
    <>
      <Card className="w-full max-w-[320px] xl:max-w-[320px] bg-white dark:bg-card border-border">
        <CardContent className="p-4">
          {/* NÍVEL 1: Header do Widget */}
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-900 dark:text-foreground text-xl font-semibold">
              Sua Evolução
            </h3>
            <Badge 
              variant="outline" 
              className={`text-xs font-medium ${getBadgeColor(currentAchievement.id)}`}
            >
              {currentAchievement.name}
            </Badge>
          </div>

          {/* NÍVEL 2: Círculo de Progresso */}
          <div className="flex justify-center mb-4">
            <CircularProgress 
              progress={progress} 
              avatarUrl="/placeholder.svg"
            />
          </div>

          {/* NÍVEL 3: Informações do Usuário */}
          <div className="text-center mb-4">
            {/* A) Número de Seguidores */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.3 }}
              className="text-blue-700 dark:text-primary mb-1 font-bold text-3xl"
            >
              {formatarNumero(currentFollowers)}
            </motion.div>

            {/* B) Label "Seguidores Atuais" */}
            <p className="text-sm text-gray-500 dark:text-muted-foreground">
              Seguidores Atuais
            </p>

            {/* C) Handle do Instagram (Condicional) */}
            {instagramHandle && (
              <p className="text-xs text-gray-400 dark:text-muted-foreground mt-1">
                @{instagramHandle}
              </p>
            )}
          </div>

          {/* NÍVEL 4: Card de Progresso para Próxima Conquista */}
          {nextAchievement && (
            <div className="bg-gray-50 dark:bg-muted p-3 rounded-lg border border-gray-200 dark:border-border mb-4 text-left">
              {/* A) Header do Card */}
              <div className="flex items-center justify-start gap-2 mb-2">
                <Target 
                  className="w-4 h-4 text-green-600 dark:text-success animate-pulse drop-shadow-sm" 
                  style={{
                    filter: 'drop-shadow(0 0 4px rgba(34, 197, 94, 0.4))',
                    animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
                  }} 
                />
                <span className="text-sm font-medium text-gray-700 dark:text-foreground">
                  Você está conseguindo!
                </span>
              </div>

              {/* B) Barra de Progresso */}
              <Progress value={progress} className="h-1.5 mb-2" />

              {/* C) Texto de Meta */}
              <p className="text-xs text-gray-500 dark:text-muted-foreground">
                Faltam{' '}
                <span className="text-blue-700 dark:text-primary font-bold">
                  {formatarNumero(nextAchievement.requiredFollowers - currentFollowers)}
                </span>
                {' '}para a conquista{' '}
                <span className="font-bold text-gray-700 dark:text-foreground">
                  {nextAchievement.name}
                </span>!
              </p>
            </div>
          )}

          {/* NÍVEL 5: Botão "Ver próximas conquistas" */}
          <Button
            onClick={() => setIsModalOpen(true)}
            variant="ghost"
            className="w-full bg-slate-100 hover:bg-slate-200/80 dark:bg-secondary dark:hover:bg-secondary/80 text-slate-600 dark:text-secondary-foreground font-semibold transition-colors duration-300"
          >
            <Trophy className="w-4 h-4 mr-2 text-slate-500 dark:text-muted-foreground" />
            Ver próximas conquistas
          </Button>
        </CardContent>
      </Card>

      {/* Modal com todas as conquistas */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
          <DialogHeader className="space-y-3">
            <DialogTitle className="text-2xl font-bold">
              Próximas conquistas
            </DialogTitle>
            <p className="text-sm text-muted-foreground">
              Para cada marco, um prêmio para te lembrar: você faz acontecer
            </p>
          </DialogHeader>

          <div className="overflow-y-auto max-h-[calc(90vh-120px)] pr-2">
            {/* Barra de progresso com texto motivacional */}
            {nextAchievement && (
              <div className="mt-4 space-y-2 mb-6">
                <div className="flex items-center gap-2">
                  <div className="flex items-center justify-center w-5 h-5 rounded-full bg-blue-600">
                    <Target className="w-3 h-3 text-white" />
                  </div>
                  <span className="text-sm font-medium">Você está conseguindo!</span>
                </div>
                <Progress value={progress} className="h-2 bg-gray-200 dark:bg-gray-700" />
                <p className="text-xs text-muted-foreground">
                  Fature{' '}
                  <span className="text-blue-600 dark:text-blue-400 font-semibold">
                    {formatarNumero(nextAchievement.requiredFollowers - currentFollowers)}
                  </span>
                  {' '}e desbloqueie o {nextAchievement.name}
                </p>
              </div>
            )}

            {/* Carrossel de conquistas */}
            <div className="relative">
              <Carousel
                opts={{
                  align: "start",
                  loop: false,
                }}
                className="w-full"
              >
              <CarouselContent className="-ml-4">
                {achievements.map((achievement, index) => {
                  const unlocked = isAchievementUnlocked(achievement);
                  const isCurrent = achievement.id === currentAchievement.id;
                  const marcoNumber = index + 1;

                  return (
                    <CarouselItem key={achievement.id} className="pl-4 md:basis-1/2 lg:basis-1/3">
                      <Card
                        className={`relative overflow-hidden transition-all duration-300 ${
                          unlocked && isCurrent
                            ? 'bg-gradient-to-br from-teal-600 via-teal-700 to-teal-800 text-white border-0'
                            : 'bg-card dark:bg-gray-800'
                        }`}
                      >
                        {/* Ícone de cadeado no canto superior direito (apenas para não desbloqueadas) */}
                        {!unlocked && (
                          <div className="absolute top-4 right-4">
                            <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                              <Lock className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                            </div>
                          </div>
                        )}

                        <CardContent className="p-6 flex flex-col items-center text-center space-y-4">
                          {/* Ícone/Imagem grande */}
                          <div className="relative">
                            <div
                              className={`flex items-center justify-center w-32 h-32 rounded-2xl shadow-xl ${
                                unlocked && isCurrent
                                  ? 'bg-gradient-to-br from-cyan-400 to-cyan-600'
                                  : !unlocked
                                  ? 'bg-gray-200 dark:bg-gray-700'
                                  : `bg-gradient-to-br ${achievement.color}`
                              }`}
                            >
                              <span className="text-6xl filter drop-shadow-lg">{achievement.icon}</span>
                            </div>
                          </div>

                          {/* Nome da conquista */}
                          <div>
                            <h3
                              className={`text-xl font-bold ${
                                unlocked && isCurrent ? 'text-yellow-300' : ''
                              }`}
                            >
                              {achievement.name}
                            </h3>
                            <p
                              className={`text-sm mt-1 ${
                                unlocked && isCurrent
                                  ? 'text-white/90'
                                  : 'text-muted-foreground'
                              }`}
                            >
                              {marcoNumber}º marco
                            </p>
                          </div>

                          {/* Valor do "faturamento" (seguidores) */}
                          <div>
                            <p
                              className={`text-xs mb-1 ${
                                unlocked && isCurrent
                                  ? 'text-white/80'
                                  : 'text-muted-foreground'
                              }`}
                            >
                              {unlocked && isCurrent ? 'Primeiro produto ativado.' : 'Faturamento'}
                            </p>
                            <p
                              className={`text-2xl font-bold ${
                                unlocked && isCurrent ? 'text-white' : ''
                              }`}
                            >
                              {achievement.requiredFollowers === 0 ? '—' : formatarNumero(achievement.requiredFollowers)}
                            </p>
                            {unlocked && isCurrent && (
                              <p className="text-xs text-white/90 mt-1">
                                Nível desbloqueado!
                              </p>
                            )}
                          </div>

                          {/* Botão de prêmio */}
                          {!unlocked ? (
                            <Button
                              variant="outline"
                              disabled
                              className="w-full bg-transparent border-gray-300 dark:border-gray-600"
                            >
                              <Lock className="w-4 h-4 mr-2" />
                              Prêmio bloqueado
                            </Button>
                          ) : (
                            <Badge
                              variant="secondary"
                              className={`${
                                isCurrent
                                  ? 'bg-white/20 text-white border-white/30'
                                  : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                              }`}
                            >
                              ✓ Desbloqueada
                            </Badge>
                          )}
                        </CardContent>
                      </Card>
                    </CarouselItem>
                  );
                })}
              </CarouselContent>
              
              {/* Setas de navegação customizadas */}
              <CarouselPrevious className="absolute left-0 top-1/2 -translate-y-1/2 z-10" />
              <CarouselNext className="absolute right-0 top-1/2 -translate-y-1/2 z-10" />
            </Carousel>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
