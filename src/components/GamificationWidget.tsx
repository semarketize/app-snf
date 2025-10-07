import { useState, useEffect } from "react";
import { Trophy, Star, Lock, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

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
  const [showModal, setShowModal] = useState(false);
  const [currentFollowers, setCurrentFollowers] = useState(0);
  const [currentAchievement, setCurrentAchievement] = useState<Achievement>(achievements[0]);
  const [nextAchievement, setNextAchievement] = useState<Achievement>(achievements[1]);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (user) {
      loadFollowersData();
    }
  }, [user]);

  const loadFollowersData = async () => {
    if (!user) return;

    // Buscar seguidores iniciais do perfil
    const { data: profileData } = await supabase
      .from('profiles')
      .select('seguidores_iniciais')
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
    updateAchievements(total);
  };

  const updateAchievements = (followers: number) => {
    // Encontrar conquista atual
    let current = achievements[0];
    let next = achievements[1];

    for (let i = achievements.length - 1; i >= 0; i--) {
      if (followers >= achievements[i].requiredFollowers) {
        current = achievements[i];
        next = achievements[i + 1] || achievements[i];
        break;
      }
    }

    setCurrentAchievement(current);
    setNextAchievement(next);

    // Calcular progresso
    if (current.id === next.id) {
      setProgress(100);
    } else {
      const progressValue = 
        ((followers - current.requiredFollowers) / 
        (next.requiredFollowers - current.requiredFollowers)) * 100;
      setProgress(Math.min(progressValue, 100));
    }
  };

  const isAchievementUnlocked = (achievement: Achievement) => {
    return currentFollowers >= achievement.requiredFollowers;
  };

  return (
    <>
      <Card className="bg-gradient-gamification border-2 border-purple-200/50 dark:border-purple-800/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Trophy className="h-5 w-5 text-yellow-500" />
            Sua Evolução
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Badge atual */}
          <div className="text-center">
            <div className={`inline-flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br ${currentAchievement.color} shadow-elegant relative group hover:scale-105 transition-transform`}>
              <span className="text-5xl">{currentAchievement.icon}</span>
              <div className="absolute -inset-1 bg-gradient-to-r from-yellow-400 via-pink-400 to-purple-400 rounded-full opacity-0 group-hover:opacity-30 blur transition-opacity">
              </div>
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className="absolute text-yellow-400 opacity-0 group-hover:opacity-100 transition-opacity animate-pulse"
                  style={{
                    top: `${Math.random() * 100}%`,
                    left: `${Math.random() * 100}%`,
                    animationDelay: `${i * 0.2}s`,
                  }}
                  size={12}
                />
              ))}
            </div>
            <h3 className="font-bold text-lg mt-3">{currentAchievement.name}</h3>
            <p className="text-xs text-muted-foreground">{currentAchievement.description}</p>
          </div>

          {/* Seguidores */}
          <div className="text-center py-3 bg-background/50 rounded-lg">
            <p className="text-sm text-muted-foreground">Seguidores Atuais</p>
            <p className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              {currentFollowers.toLocaleString('pt-BR')}
            </p>
          </div>

          {/* Progresso */}
          {currentAchievement.id !== nextAchievement.id && (
            <div className="space-y-2">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Próxima conquista</span>
                <span>{nextAchievement.requiredFollowers.toLocaleString('pt-BR')}</span>
              </div>
              <Progress value={progress} className="h-2" />
              <p className="text-xs text-center text-muted-foreground">
                Faltam {(nextAchievement.requiredFollowers - currentFollowers).toLocaleString('pt-BR')} seguidores
              </p>
            </div>
          )}

          {/* Botão */}
          <Button
            variant="outline"
            className="w-full group"
            onClick={() => setShowModal(true)}
          >
            Ver próximas conquistas
            <ChevronRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
          </Button>
        </CardContent>
      </Card>

      {/* Modal com todas as conquistas */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-yellow-500" />
              Conquistas
            </DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            {achievements.map((achievement) => {
              const unlocked = isAchievementUnlocked(achievement);
              const isCurrent = achievement.id === currentAchievement.id;

              return (
                <Card
                  key={achievement.id}
                  className={`relative overflow-hidden ${
                    isCurrent ? 'ring-2 ring-purple-500 shadow-lg' : ''
                  } ${!unlocked ? 'opacity-60' : ''}`}
                >
                  {isCurrent && (
                    <Badge className="absolute top-2 right-2" variant="default">
                      Atual
                    </Badge>
                  )}
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div
                        className={`flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br ${achievement.color} shadow-md relative`}
                      >
                        <span className="text-3xl">{achievement.icon}</span>
                        {!unlocked && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full">
                            <Lock className="h-6 w-6 text-white" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold">{achievement.name}</h4>
                        <p className="text-xs text-muted-foreground mt-1">
                          {achievement.description}
                        </p>
                        <p className="text-xs font-medium mt-2">
                          {achievement.requiredFollowers.toLocaleString('pt-BR')} seguidores
                        </p>
                        {unlocked && (
                          <Badge variant="secondary" className="mt-2">
                            Desbloqueada
                          </Badge>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
