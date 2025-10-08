import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, Plus, TrendingUp, Users, Eye, DollarSign, Trash2, Edit, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { exportToCSV, formatFanometroForCSV } from "@/lib/csvExport";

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

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Fãdômetro</h1>
          <p className="text-muted-foreground">Analise a performance das suas campanhas de VSE</p>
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
              <DialogTitle>{editingId ? "Editar Campanha" : "Nova Campanha"}</DialogTitle>
              <DialogDescription>Preencha os dados da sua campanha VSE</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <Label htmlFor="nome_campanha">Nome da Campanha *</Label>
                  <Input
                    id="nome_campanha"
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
                    value={formData.investimento}
                    onChange={(e) => setFormData({ ...formData, investimento: parseFloat(e.target.value) || 0 })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="alcance">Alcance *</Label>
                  <Input
                    id="alcance"
                    type="number"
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
                    value={formData.impressoes_totais}
                    onChange={(e) => setFormData({ ...formData, impressoes_totais: parseInt(e.target.value) || 0 })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="visualizacoes_video">Visualizações do Vídeo *</Label>
                  <Input
                    id="visualizacoes_video"
                    type="number"
                    value={formData.visualizacoes_video}
                    onChange={(e) => setFormData({ ...formData, visualizacoes_video: parseInt(e.target.value) || 0 })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="visitas_perfil_antes">Visitas ao Perfil (Antes) *</Label>
                  <Input
                    id="visitas_perfil_antes"
                    type="number"
                    value={formData.visitas_perfil_antes}
                    onChange={(e) => setFormData({ ...formData, visitas_perfil_antes: parseInt(e.target.value) || 0 })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="visitas_perfil_depois">Visitas ao Perfil (Depois) *</Label>
                  <Input
                    id="visitas_perfil_depois"
                    type="number"
                    value={formData.visitas_perfil_depois}
                    onChange={(e) => setFormData({ ...formData, visitas_perfil_depois: parseInt(e.target.value) || 0 })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="seguidores_antes">Seguidores (Antes) *</Label>
                  <Input
                    id="seguidores_antes"
                    type="number"
                    value={formData.seguidores_antes}
                    onChange={(e) => setFormData({ ...formData, seguidores_antes: parseInt(e.target.value) || 0 })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="seguidores_depois">Seguidores (Depois) *</Label>
                  <Input
                    id="seguidores_depois"
                    type="number"
                    value={formData.seguidores_depois}
                    onChange={(e) => setFormData({ ...formData, seguidores_depois: parseInt(e.target.value) || 0 })}
                    required
                  />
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Investido</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ {totals.investimento.toFixed(2)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Seguidores Ganhos</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totals.crescimento}</div>
            <p className="text-xs text-muted-foreground">Custo médio: R$ {avgCustoSeguidor.toFixed(2)}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Visitas Ganhas</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totals.visitas}</div>
            <p className="text-xs text-muted-foreground">Custo médio: R$ {avgCustoVisita.toFixed(2)}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {campanhas.map((campanha) => (
          <Card key={campanha.id}>
            <CardHeader>
              <CardTitle className="text-base">{campanha.nome_campanha}</CardTitle>
              <CardDescription>
                {new Date(campanha.data_inicio).toLocaleDateString('pt-BR')}
                {campanha.data_termino && ` - ${new Date(campanha.data_termino).toLocaleDateString('pt-BR')}`}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Investimento:</span>
                <span className="font-semibold">R$ {campanha.investimento.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Crescimento:</span>
                <span className="font-semibold text-green-600">+{campanha.crescimento_total || 0} seguidores</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">CPF:</span>
                <span className="font-semibold">R$ {(campanha.custo_por_seguidor || 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">CPM:</span>
                <span className="font-semibold">R$ {(campanha.cpm || 0).toFixed(2)}</span>
              </div>
              <div className="flex gap-2 mt-4">
                <Button size="sm" variant="outline" onClick={() => handleEdit(campanha)} className="flex-1">
                  <Edit className="h-4 w-4 mr-1" />
                  Editar
                </Button>
                <Button size="sm" variant="destructive" onClick={() => handleDelete(campanha.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {campanhas.length === 0 && !loading && (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">Nenhuma campanha cadastrada ainda. Clique em "Nova Campanha" para começar.</p>
          </CardContent>
        </Card>
      )}

      {loading && (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}
    </div>
  );
}
