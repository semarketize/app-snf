import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Settings,
  Coins,
  MessageSquare,
  ToggleLeft,
  ToggleRight,
  Save,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

interface SettingValue {
  value: any;
  description: string;
  updated_at: string;
}

export default function AdminSettings() {
  const queryClient = useQueryClient();
  const [creditSettings, setCreditSettings] = useState({
    default_credits: "50",
    max_credits: "500",
    credits_reset_day: "1",
  });
  const [messageSettings, setMessageSettings] = useState({
    welcome_message: "",
    support_email: "",
  });
  const [featureFlags, setFeatureFlags] = useState({
    feature_plano_marketing: true,
    feature_avaliador_instagram: true,
    feature_fanometro: true,
    feature_gerador_campanha: true,
    maintenance_mode: false,
  });

  const { data: settings, isLoading } = useQuery({
    queryKey: ["admin-settings"],
    queryFn: async () => {
      const { data: session } = await supabase.auth.getSession();
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-settings`,
        {
          headers: {
            Authorization: `Bearer ${session.session?.access_token}`,
            "Content-Type": "application/json",
          },
        }
      );
      if (!response.ok) throw new Error("Failed to fetch settings");
      return response.json() as Promise<Record<string, SettingValue>>;
    },
  });

  useEffect(() => {
    if (settings) {
      // Parse credit settings
      setCreditSettings({
        default_credits: parseSettingValue(settings.default_credits?.value, "50"),
        max_credits: parseSettingValue(settings.max_credits?.value, "500"),
        credits_reset_day: parseSettingValue(settings.credits_reset_day?.value, "1"),
      });

      // Parse message settings
      setMessageSettings({
        welcome_message: parseSettingValue(settings.welcome_message?.value, ""),
        support_email: parseSettingValue(settings.support_email?.value, ""),
      });

      // Parse feature flags
      setFeatureFlags({
        feature_plano_marketing: parseSettingValue(settings.feature_plano_marketing?.value, true),
        feature_avaliador_instagram: parseSettingValue(settings.feature_avaliador_instagram?.value, true),
        feature_fanometro: parseSettingValue(settings.feature_fanometro?.value, true),
        feature_gerador_campanha: parseSettingValue(settings.feature_gerador_campanha?.value, true),
        maintenance_mode: parseSettingValue(settings.maintenance_mode?.value, false),
      });
    }
  }, [settings]);

  const parseSettingValue = (value: any, defaultValue: any): any => {
    if (value === undefined || value === null) return defaultValue;
    if (typeof value === "string") {
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    }
    return value;
  };

  const saveMutation = useMutation({
    mutationFn: async (settingsToSave: { key: string; value: any }[]) => {
      const { data: session } = await supabase.auth.getSession();
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-settings`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${session.session?.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ settings: settingsToSave }),
        }
      );
      if (!response.ok) throw new Error("Failed to save settings");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-settings"] });
      toast.success("Configurações salvas com sucesso");
    },
    onError: () => {
      toast.error("Erro ao salvar configurações");
    },
  });

  const handleSaveCreditSettings = () => {
    saveMutation.mutate([
      { key: "default_credits", value: creditSettings.default_credits },
      { key: "max_credits", value: creditSettings.max_credits },
      { key: "credits_reset_day", value: creditSettings.credits_reset_day },
    ]);
  };

  const handleSaveMessageSettings = () => {
    saveMutation.mutate([
      { key: "welcome_message", value: messageSettings.welcome_message },
      { key: "support_email", value: messageSettings.support_email },
    ]);
  };

  const handleSaveFeatureFlags = () => {
    saveMutation.mutate([
      { key: "feature_plano_marketing", value: featureFlags.feature_plano_marketing },
      { key: "feature_avaliador_instagram", value: featureFlags.feature_avaliador_instagram },
      { key: "feature_fanometro", value: featureFlags.feature_fanometro },
      { key: "feature_gerador_campanha", value: featureFlags.feature_gerador_campanha },
      { key: "maintenance_mode", value: featureFlags.maintenance_mode },
    ]);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Configurações do Sistema</h1>
          <p className="text-muted-foreground">
            Gerencie as configurações globais do aplicativo
          </p>
        </div>
        <div className="grid gap-6">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Configurações do Sistema</h1>
          <p className="text-muted-foreground">
            Gerencie as configurações globais do aplicativo
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => queryClient.invalidateQueries({ queryKey: ["admin-settings"] })}
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          Recarregar
        </Button>
      </div>

      <Tabs defaultValue="credits" className="space-y-6">
        <TabsList>
          <TabsTrigger value="credits">
            <Coins className="h-4 w-4 mr-2" />
            Créditos
          </TabsTrigger>
          <TabsTrigger value="messages">
            <MessageSquare className="h-4 w-4 mr-2" />
            Mensagens
          </TabsTrigger>
          <TabsTrigger value="features">
            <Settings className="h-4 w-4 mr-2" />
            Feature Flags
          </TabsTrigger>
        </TabsList>

        {/* Credit Settings */}
        <TabsContent value="credits">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Coins className="h-5 w-5" />
                Configurações de Créditos
              </CardTitle>
              <CardDescription>
                Defina os limites e regras de créditos do sistema
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="default_credits">Créditos Padrão</Label>
                  <Input
                    id="default_credits"
                    type="number"
                    value={creditSettings.default_credits}
                    onChange={(e) =>
                      setCreditSettings((prev) => ({
                        ...prev,
                        default_credits: e.target.value,
                      }))
                    }
                  />
                  <p className="text-xs text-muted-foreground">
                    Créditos iniciais para novos usuários
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="max_credits">Créditos Máximos</Label>
                  <Input
                    id="max_credits"
                    type="number"
                    value={creditSettings.max_credits}
                    onChange={(e) =>
                      setCreditSettings((prev) => ({
                        ...prev,
                        max_credits: e.target.value,
                      }))
                    }
                  />
                  <p className="text-xs text-muted-foreground">
                    Limite máximo de créditos por usuário
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="credits_reset_day">Dia de Reset</Label>
                  <Input
                    id="credits_reset_day"
                    type="number"
                    min="1"
                    max="28"
                    value={creditSettings.credits_reset_day}
                    onChange={(e) =>
                      setCreditSettings((prev) => ({
                        ...prev,
                        credits_reset_day: e.target.value,
                      }))
                    }
                  />
                  <p className="text-xs text-muted-foreground">
                    Dia do mês para reset mensal
                  </p>
                </div>
              </div>

              <Button
                onClick={handleSaveCreditSettings}
                disabled={saveMutation.isPending}
              >
                {saveMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Salvar Configurações
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Message Settings */}
        <TabsContent value="messages">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Mensagens do Sistema
              </CardTitle>
              <CardDescription>
                Configure as mensagens exibidas para os usuários
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="welcome_message">Mensagem de Boas-vindas</Label>
                <Textarea
                  id="welcome_message"
                  rows={3}
                  value={messageSettings.welcome_message}
                  onChange={(e) =>
                    setMessageSettings((prev) => ({
                      ...prev,
                      welcome_message: e.target.value,
                    }))
                  }
                  placeholder="Mensagem exibida na tela inicial para novos usuários"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="support_email">Email de Suporte</Label>
                <Input
                  id="support_email"
                  type="email"
                  value={messageSettings.support_email}
                  onChange={(e) =>
                    setMessageSettings((prev) => ({
                      ...prev,
                      support_email: e.target.value,
                    }))
                  }
                  placeholder="suporte@exemplo.com"
                />
              </div>

              <Button
                onClick={handleSaveMessageSettings}
                disabled={saveMutation.isPending}
              >
                {saveMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Salvar Mensagens
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Feature Flags */}
        <TabsContent value="features">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Feature Flags
              </CardTitle>
              <CardDescription>
                Ative ou desative funcionalidades do sistema
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <Label className="text-base">Modo de Manutenção</Label>
                    <p className="text-sm text-muted-foreground">
                      Quando ativado, apenas administradores podem acessar o sistema
                    </p>
                  </div>
                  <Switch
                    checked={featureFlags.maintenance_mode}
                    onCheckedChange={(checked) =>
                      setFeatureFlags((prev) => ({
                        ...prev,
                        maintenance_mode: checked,
                      }))
                    }
                  />
                </div>

                <div className="border-t pt-4">
                  <h4 className="font-medium mb-4">Funcionalidades</h4>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <Label className="text-base">Plano de Marketing</Label>
                        <p className="text-sm text-muted-foreground">
                          Geração de planos de marketing com IA
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {featureFlags.feature_plano_marketing ? (
                          <ToggleRight className="h-5 w-5 text-green-500" />
                        ) : (
                          <ToggleLeft className="h-5 w-5 text-gray-400" />
                        )}
                        <Switch
                          checked={featureFlags.feature_plano_marketing}
                          onCheckedChange={(checked) =>
                            setFeatureFlags((prev) => ({
                              ...prev,
                              feature_plano_marketing: checked,
                            }))
                          }
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <Label className="text-base">Avaliador de Instagram</Label>
                        <p className="text-sm text-muted-foreground">
                          Análise de perfis do Instagram
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {featureFlags.feature_avaliador_instagram ? (
                          <ToggleRight className="h-5 w-5 text-green-500" />
                        ) : (
                          <ToggleLeft className="h-5 w-5 text-gray-400" />
                        )}
                        <Switch
                          checked={featureFlags.feature_avaliador_instagram}
                          onCheckedChange={(checked) =>
                            setFeatureFlags((prev) => ({
                              ...prev,
                              feature_avaliador_instagram: checked,
                            }))
                          }
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <Label className="text-base">Fanômetro</Label>
                        <p className="text-sm text-muted-foreground">
                          Análise de engajamento de fãs
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {featureFlags.feature_fanometro ? (
                          <ToggleRight className="h-5 w-5 text-green-500" />
                        ) : (
                          <ToggleLeft className="h-5 w-5 text-gray-400" />
                        )}
                        <Switch
                          checked={featureFlags.feature_fanometro}
                          onCheckedChange={(checked) =>
                            setFeatureFlags((prev) => ({
                              ...prev,
                              feature_fanometro: checked,
                            }))
                          }
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <Label className="text-base">Gerador de Campanha</Label>
                        <p className="text-sm text-muted-foreground">
                          Geração de roteiros VSE
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {featureFlags.feature_gerador_campanha ? (
                          <ToggleRight className="h-5 w-5 text-green-500" />
                        ) : (
                          <ToggleLeft className="h-5 w-5 text-gray-400" />
                        )}
                        <Switch
                          checked={featureFlags.feature_gerador_campanha}
                          onCheckedChange={(checked) =>
                            setFeatureFlags((prev) => ({
                              ...prev,
                              feature_gerador_campanha: checked,
                            }))
                          }
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <Button
                onClick={handleSaveFeatureFlags}
                disabled={saveMutation.isPending}
              >
                {saveMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Salvar Feature Flags
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}