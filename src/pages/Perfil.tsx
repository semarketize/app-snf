import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Perfil() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [profile, setProfile] = useState<any>({
    full_name: "",
    email: "",
    cpf: "",
    nome_empresa: "",
    segmento: "",
    cargo: "",
    cnpj: "",
    faixa_faturamento: "",
    instagram_handle: "",
    seguidores_iniciais: 0,
  });

  useEffect(() => {
    loadProfile();
  }, [user]);

  const loadProfile = async () => {
    if (!user) return;

    setLoadingData(true);
    try {
      const { data, error } = await supabase.functions.invoke('manage-profile', {
        method: 'GET',
      });

      if (error) {
        console.error('Erro ao carregar perfil:', error);
        toast({
          title: "Erro ao carregar perfil",
          description: "Não foi possível carregar suas informações.",
          variant: "destructive",
        });
      } else if (data?.profile) {
        const profileData = data.profile;
        setProfile({
          full_name: profileData.full_name || "",
          email: profileData.email || "",
          cpf: profileData.cpf || "",
          nome_empresa: profileData.nome_empresa || "",
          segmento: profileData.segmento || "",
          cargo: profileData.cargo || "",
          cnpj: profileData.cnpj || "",
          faixa_faturamento: profileData.faixa_faturamento || "",
          instagram_handle: profileData.instagram_handle || "",
          seguidores_iniciais: profileData.seguidores_iniciais || 0,
        });
      }
    } catch (error) {
      console.error('Erro inesperado ao carregar perfil:', error);
    } finally {
      setLoadingData(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('manage-profile', {
        method: 'POST',
        body: {
          full_name: profile.full_name,
          cpf: profile.cpf || null,
          nome_empresa: profile.nome_empresa || null,
          segmento: profile.segmento || null,
          cargo: profile.cargo || null,
          cnpj: profile.cnpj || null,
          faixa_faturamento: profile.faixa_faturamento || null,
          instagram_handle: profile.instagram_handle || null,
          seguidores_iniciais: profile.seguidores_iniciais || 0,
        },
      });

      if (error) {
        throw new Error(error.message || 'Erro ao salvar perfil');
      }

      toast({
        title: "Perfil atualizado!",
        description: "Suas informações foram salvas com sucesso.",
      });
    } catch (error: any) {
      console.error('Erro ao salvar perfil:', error);
      toast({
        title: "Erro ao salvar",
        description: error.message || "Não foi possível salvar suas informações.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (loadingData) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold">Meu Perfil</h1>
        <p className="text-muted-foreground">Gerencie suas informações pessoais e da empresa</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Informações Pessoais</CardTitle>
            <CardDescription>Seus dados pessoais</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="full_name">Nome Completo *</Label>
                <Input
                  id="full_name"
                  value={profile.full_name}
                  onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="email">E-mail</Label>
                <Input
                  id="email"
                  type="email"
                  value={profile.email}
                  disabled
                  className="bg-muted"
                />
              </div>
              <div>
                <Label htmlFor="cpf">CPF</Label>
                <Input
                  id="cpf"
                  value={profile.cpf}
                  onChange={(e) => setProfile({ ...profile, cpf: e.target.value })}
                  placeholder="000.000.000-00"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Informações da Empresa</CardTitle>
            <CardDescription>Dados da sua empresa</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="nome_empresa">Nome da Empresa</Label>
                <Input
                  id="nome_empresa"
                  value={profile.nome_empresa}
                  onChange={(e) => setProfile({ ...profile, nome_empresa: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="cnpj">CNPJ</Label>
                <Input
                  id="cnpj"
                  value={profile.cnpj}
                  onChange={(e) => setProfile({ ...profile, cnpj: e.target.value })}
                  placeholder="00.000.000/0000-00"
                />
              </div>
              <div>
                <Label htmlFor="segmento">Segmento</Label>
                <Input
                  id="segmento"
                  value={profile.segmento}
                  onChange={(e) => setProfile({ ...profile, segmento: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="cargo">Cargo</Label>
                <Select
                  value={profile.cargo}
                  onValueChange={(value) => setProfile({ ...profile, cargo: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CEO">CEO</SelectItem>
                    <SelectItem value="Diretor">Diretor</SelectItem>
                    <SelectItem value="Gerente">Gerente</SelectItem>
                    <SelectItem value="Coordenador">Coordenador</SelectItem>
                    <SelectItem value="Supervisor">Supervisor</SelectItem>
                    <SelectItem value="Analista">Analista</SelectItem>
                    <SelectItem value="Assistente">Assistente</SelectItem>
                    <SelectItem value="Consultor">Consultor</SelectItem>
                    <SelectItem value="Sócio">Sócio</SelectItem>
                    <SelectItem value="Proprietário">Proprietário</SelectItem>
                    <SelectItem value="Empreendedor">Empreendedor</SelectItem>
                    <SelectItem value="Outro">Outro</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="faixa_faturamento">Faixa de Faturamento</Label>
                <Select
                  value={profile.faixa_faturamento}
                  onValueChange={(value) => setProfile({ ...profile, faixa_faturamento: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Até R$ 500 mil">Até R$ 500 mil</SelectItem>
                    <SelectItem value="R$ 500 mil a R$ 2 milhões">R$ 500 mil a R$ 2 milhões</SelectItem>
                    <SelectItem value="R$ 2 milhões a R$ 10 milhões">R$ 2 milhões a R$ 10 milhões</SelectItem>
                    <SelectItem value="Acima de R$ 10 milhões">Acima de R$ 10 milhões</SelectItem>
                    <SelectItem value="Prefiro não informar">Prefiro não informar</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Instagram</CardTitle>
            <CardDescription>Informações do seu perfil do Instagram</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="instagram_handle">Nome de Usuário (sem @)</Label>
                <Input
                  id="instagram_handle"
                  value={profile.instagram_handle}
                  onChange={(e) => setProfile({ ...profile, instagram_handle: e.target.value })}
                  placeholder="seu_usuario"
                />
              </div>
              <div>
                <Label htmlFor="seguidores_iniciais">Seguidores Iniciais</Label>
                <Input
                  id="seguidores_iniciais"
                  type="number"
                  value={profile.seguidores_iniciais}
                  onChange={(e) => setProfile({ ...profile, seguidores_iniciais: parseInt(e.target.value) || 0 })}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Usado como base para calcular o crescimento nas suas campanhas
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-4">
          <Button type="submit" disabled={loading} className="flex-1">
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Salvando...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Salvar Alterações
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
