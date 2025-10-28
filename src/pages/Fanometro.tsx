import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, Plus, TrendingUp, Users, Eye, DollarSign, Trash2, Edit, Download, BarChart3, Target, Calendar, Video } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { exportToCSV, formatFanometroForCSV } from "@/lib/csvExport";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";

interface CampanhaData {
  id?: string;
  nome_campanha: string;
  link_vse: string;
  data_inicio: string;
  data_termino: string;
  investimento: number;
  visitas_perfil_antes: number;
  visitas_perfil_depois: number;
  seguidores_antes: number;
  seguidores_depois: number;
  alcance: number;
  impressoes_totais: number;
  visualizacoes_video: number;
}

export default function Fanometro() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [campanhas, setCampanhas] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<CampanhaData>({
    nome_campanha: "",
    link_vse: "",
    data_inicio: "",
    data_termino: "",
    investimento: 0,
    visitas_perfil_antes: 0,
    visitas_perfil_depois: 0,
    seguidores_antes: 0,
    seguidores_depois: 0,
    alcance: 0,
    impressoes_totais: 0,
    visualizacoes_video: 0,
  });

  useEffect(() => {
    loadCampanhas();
  }, [user]);

  const loadCampanhas = async () => {
    if (!user) return;

    setLoading(true);
    const { data, error } = await supabase
      .from('fanometro')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      toast({
        title: "Erro ao carregar",
        description: error.message,
        variant: "destructive",
      });
    } else {
      setCampanhas(data || []);
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const crescimento_total = formData.seguidores_depois - formData.seguidores_antes;
    const custo_por_seguidor = crescimento_total > 0 ? formData.investimento / crescimento_total : 0;
    const visitas_ganhas = formData.visitas_perfil_depois - formData.visitas_perfil_antes;
    const custo_por_visita = visitas_ganhas > 0 ? formData.investimento / visitas_ganhas : 0;
    const cpm = formData.impressoes_totais > 0 ? (formData.investimento / formData.impressoes_totais) * 1000 : 0;

    const dataToSave = {
      ...formData,
      user_id: user.id,
      crescimento_total,
      custo_por_seguidor,
      custo_por_visita,
      cpm,
    };

    if (editingId) {
      const { error } = await supabase
        .from('fanometro')
        .update(dataToSave)
        .eq('id', editingId);

      if (error) {
        toast({
          title: "Erro ao atualizar",
          description: error.message,
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Campanha atualizada!",
        description: "Os dados foram atualizados com sucesso.",
      });
    } else {
      const { error } = await supabase
        .from('fanometro')
        .insert(dataToSave);

      if (error) {
        toast({
          title: "Erro ao salvar",
          description: error.message,
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Campanha salva!",
        description: "Os dados foram salvos com sucesso.",
      });
    }

    setDialogOpen(false);
    setEditingId(null);
    setFormData({
      nome_campanha: "",
      link_vse: "",
      data_inicio: "",
      data_termino: "",
      investimento: 0,
      visitas_perfil_antes: 0,
      visitas_perfil_depois: 0,
      seguidores_antes: 0,
      seguidores_depois: 0,
      alcance: 0,
      impressoes_totais: 0,
      visualizacoes_video: 0,
    });
    loadCampanhas();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir esta campanha?")) return;

    const { error } = await supabase
      .from('fanometro')
      .delete()
      .eq('id', id);

    if (error) {
      toast({
        title: "Erro ao excluir",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Campanha excluída",
        description: "A campanha foi removida com sucesso.",
      });
      loadCampanhas();
    }
  };

  const handleEdit = (campanha: any) => {
    setFormData({
      nome_campanha: campanha.nome_campanha,
      link_vse: campanha.link_vse || "",
      data_inicio: campanha.data_inicio,
      data_termino: campanha.data_termino || "",
      investimento: campanha.investimento,
      visitas_perfil_antes: campanha.visitas_perfil_antes,
      visitas_perfil_depois: campanha.visitas_perfil_depois,
      seguidores_antes: campanha.seguidores_antes,
      seguidores_depois: campanha.seguidores_depois,
      alcance: campanha.alcance,
      impressoes_totais: campanha.impressoes_totais,
      visualizacoes_video: campanha.visualizacoes_video,
    });
    setEditingId(campanha.id);
    setDialogOpen(true);
  };

  const totals = campanhas.reduce((acc, c) => ({
    investimento: acc.investimento + c.investimento,
    crescimento: acc.crescimento + (c.crescimento_total || 0),
    visitas: acc.visitas + (c.visitas_perfil_depois - c.visitas_perfil_antes),
    custo_seguidor: acc.custo_seguidor + (c.custo_por_seguidor || 0),
    custo_visita: acc.custo_visita + (c.custo_por_visita || 0),
    cpm: acc.cpm + (c.cpm || 0),
  }), { investimento: 0, crescimento: 0, visitas: 0, custo_seguidor: 0, custo_visita: 0, cpm: 0 });

  const avgCustoSeguidor = campanhas.length > 0 ? totals.custo_seguidor / campanhas.length : 0;
  const avgCustoVisita = campanhas.length > 0 ? totals.custo_visita / campanhas.length : 0;
  const avgCPM = campanhas.length > 0 ? totals.cpm / campanhas.length : 0;

  const getPerformanceBadge = (custoSeguidor: number) => {
    if (custoSeguidor <= 1) return { text: "Excelente", variant: "default" as const };
    if (custoSeguidor <= 3) return { text: "Bom", variant: "secondary" as const };
    return { text: "Pode Melhorar", variant: "outline" as const };
  };

  return (
    <div className="container mx-auto space-y-8 max-w-7xl py-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
              <BarChart3 className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Fãnômetro</h1>
              <p className="text-muted-foreground">Monitore suas campanhas de VSE</p>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => formatFanometroForCSV(campanhas)} disabled={campanhas.length === 0}>
            <Download className="mr-2 h-4 w-4" />
            Exportar CSV
          </Button>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => { setEditingId(null); setFormData({
                nome_campanha: "",
                link_vse: "",
                data_inicio: "",
                data_termino: "",
                investimento: 0,
                visitas_perfil_antes: 0,
                visitas_perfil_depois: 0,
                seguidores_antes: 0,
                seguidores_depois: 0,
                alcance: 0,
                impressoes_totais: 0,
                visualizacoes_video: 0,
              }); }}>
                <Plus className="mr-2 h-4 w-4" />
                Nova Campanha
              </Button>
            </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-primary" />
                {editingId ? "Editar Campanha" : "Nova Campanha"}
              </DialogTitle>
              <DialogDescription>Preencha os dados da sua campanha de VSE para análise de performance</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Informações Básicas */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <div className="w-1 h-4 bg-primary rounded-full" />
                  Informações Básicas
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <Label htmlFor="nome_campanha">Nome da Campanha *</Label>
                    <Input
                      id="nome_campanha"
                      placeholder="Ex: Campanha Black Friday 2024"
                      value={formData.nome_campanha}
                      onChange={(e) => setFormData({ ...formData, nome_campanha: e.target.value })}
                      required
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Label htmlFor="link_vse">Link do VSE</Label>
                    <Input
                      id="link_vse"
                      type="url"
                      placeholder="https://..."
                      value={formData.link_vse}
                      onChange={(e) => setFormData({ ...formData, link_vse: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="data_inicio">Data de Início *</Label>
                    <Input
                      id="data_inicio"
                      type="date"
                      value={formData.data_inicio}
                      onChange={(e) => setFormData({ ...formData, data_inicio: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="data_termino">Data de Término</Label>
                    <Input
                      id="data_termino"
                      type="date"
                      value={formData.data_termino}
                      onChange={(e) => setFormData({ ...formData, data_termino: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="investimento">Investimento (R$) *</Label>
                    <Input
                      id="investimento"
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={formData.investimento}
                      onChange={(e) => setFormData({ ...formData, investimento: parseFloat(e.target.value) || 0 })}
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Métricas de Performance */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <div className="w-1 h-4 bg-primary rounded-full" />
                  Métricas de Performance
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="alcance">Alcance *</Label>
                    <Input
                      id="alcance"
                      type="number"
                      placeholder="0"
                      value={formData.alcance}
                      onChange={(e) => setFormData({ ...formData, alcance: parseInt(e.target.value) || 0 })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="impressoes_totais">Impressões Totais *</Label>
                    <Input
                      id="impressoes_totais"
                      type="number"
                      placeholder="0"
                      value={formData.impressoes_totais}
                      onChange={(e) => setFormData({ ...formData, impressoes_totais: parseInt(e.target.value) || 0 })}
                      required
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Label htmlFor="visualizacoes_video" className="flex items-center gap-2">
                      <Video className="h-4 w-4" />
                      Visualizações do Vídeo *
                    </Label>
                    <Input
                      id="visualizacoes_video"
                      type="number"
                      placeholder="0"
                      value={formData.visualizacoes_video}
                      onChange={(e) => setFormData({ ...formData, visualizacoes_video: parseInt(e.target.value) || 0 })}
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Crescimento */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <div className="w-1 h-4 bg-primary rounded-full" />
                  Crescimento do Perfil
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="visitas_perfil_antes" className="flex items-center gap-2">
                      <Eye className="h-4 w-4" />
                      Visitas ao Perfil (Antes) *
                    </Label>
                    <Input
                      id="visitas_perfil_antes"
                      type="number"
                      placeholder="0"
                      value={formData.visitas_perfil_antes}
                      onChange={(e) => setFormData({ ...formData, visitas_perfil_antes: parseInt(e.target.value) || 0 })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="visitas_perfil_depois" className="flex items-center gap-2">
                      <Eye className="h-4 w-4" />
                      Visitas ao Perfil (Depois) *
                    </Label>
                    <Input
                      id="visitas_perfil_depois"
                      type="number"
                      placeholder="0"
                      value={formData.visitas_perfil_depois}
                      onChange={(e) => setFormData({ ...formData, visitas_perfil_depois: parseInt(e.target.value) || 0 })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="seguidores_antes" className="flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      Seguidores (Antes) *
                    </Label>
                    <Input
                      id="seguidores_antes"
                      type="number"
                      placeholder="0"
                      value={formData.seguidores_antes}
                      onChange={(e) => setFormData({ ...formData, seguidores_antes: parseInt(e.target.value) || 0 })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="seguidores_depois" className="flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      Seguidores (Depois) *
                    </Label>
                    <Input
                      id="seguidores_depois"
                      type="number"
                      placeholder="0"
                      value={formData.seguidores_depois}
                      onChange={(e) => setFormData({ ...formData, seguidores_depois: parseInt(e.target.value) || 0 })}
                      required
                    />
                  </div>
                </div>
              </div>
              <Button type="submit" className="w-full">
                {editingId ? "Atualizar Campanha" : "Salvar Campanha"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-primary/10 to-transparent rounded-full -mr-16 -mt-16" />
          <CardHeader className="flex flex-row items-center justify-between pb-2 relative">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Investido</CardTitle>
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <DollarSign className="h-5 w-5 text-primary" />
            </div>
          </CardHeader>
          <CardContent className="relative">
            <div className="text-3xl font-bold">R$ {totals.investimento.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {campanhas.length} {campanhas.length === 1 ? 'campanha' : 'campanhas'}
            </p>
          </CardContent>
        </Card>

        <Card className="relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-green-500/10 to-transparent rounded-full -mr-16 -mt-16" />
          <CardHeader className="flex flex-row items-center justify-between pb-2 relative">
            <CardTitle className="text-sm font-medium text-muted-foreground">Seguidores Ganhos</CardTitle>
            <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
              <Users className="h-5 w-5 text-green-600" />
            </div>
          </CardHeader>
          <CardContent className="relative">
            <div className="text-3xl font-bold text-green-600">+{totals.crescimento}</div>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="secondary" className="text-xs">
                CPF: R$ {avgCustoSeguidor.toFixed(2)}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-500/10 to-transparent rounded-full -mr-16 -mt-16" />
          <CardHeader className="flex flex-row items-center justify-between pb-2 relative">
            <CardTitle className="text-sm font-medium text-muted-foreground">Visitas Ganhas</CardTitle>
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <Eye className="h-5 w-5 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent className="relative">
            <div className="text-3xl font-bold text-blue-600">{totals.visitas}</div>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="secondary" className="text-xs">
                CPV: R$ {avgCustoVisita.toFixed(2)}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Campaigns Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2 mt-2" />
              </CardHeader>
              <CardContent className="space-y-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-10 w-full mt-4" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : campanhas.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {campanhas.map((campanha) => {
            const performanceBadge = getPerformanceBadge(campanha.custo_por_seguidor || 0);
            const crescimento = campanha.crescimento_total || 0;
            
            return (
              <Card key={campanha.id} className="hover:shadow-lg transition-shadow duration-300">
                <CardHeader className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-lg line-clamp-2">{campanha.nome_campanha}</CardTitle>
                    <Badge variant={performanceBadge.variant} className="shrink-0">
                      {performanceBadge.text}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span>
                      {new Date(campanha.data_inicio).toLocaleDateString('pt-BR')}
                      {campanha.data_termino && ` - ${new Date(campanha.data_termino).toLocaleDateString('pt-BR')}`}
                    </span>
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">Investimento</span>
                      </div>
                      <span className="font-semibold">R$ {campanha.investimento.toFixed(2)}</span>
                    </div>
                    
                    <div className="flex items-center justify-between p-3 rounded-lg bg-green-500/5">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-green-600" />
                        <span className="text-sm text-muted-foreground">Crescimento</span>
                      </div>
                      <span className="font-semibold text-green-600">+{crescimento}</span>
                    </div>
                    
                    <Separator />
                    
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="space-y-1">
                        <span className="text-muted-foreground text-xs">CPF</span>
                        <p className="font-semibold">R$ {(campanha.custo_por_seguidor || 0).toFixed(2)}</p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-muted-foreground text-xs">CPM</span>
                        <p className="font-semibold">R$ {(campanha.cpm || 0).toFixed(2)}</p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-muted-foreground text-xs">Visitas</span>
                        <p className="font-semibold">{campanha.visitas_perfil_depois - campanha.visitas_perfil_antes}</p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-muted-foreground text-xs">Alcance</span>
                        <p className="font-semibold">{campanha.alcance.toLocaleString('pt-BR')}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex gap-2 pt-2">
                    <Button size="sm" variant="outline" onClick={() => handleEdit(campanha)} className="flex-1">
                      <Edit className="h-3.5 w-3.5 mr-1.5" />
                      Editar
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => handleDelete(campanha.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : null}

      {campanhas.length === 0 && !loading && (
        <Card className="border-dashed">
          <CardContent className="py-16 text-center">
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                <BarChart3 className="h-8 w-8 text-muted-foreground" />
              </div>
              <div className="space-y-2">
                <h3 className="font-semibold text-lg">Nenhuma campanha ainda</h3>
                <p className="text-muted-foreground max-w-md">
                  Comece a monitorar suas campanhas de VSE criando sua primeira campanha
                </p>
              </div>
              <Button onClick={() => { setEditingId(null); setDialogOpen(true); }} className="mt-2">
                <Plus className="mr-2 h-4 w-4" />
                Criar primeira campanha
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
