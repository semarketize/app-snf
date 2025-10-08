import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Loader2, Sparkles, Download, Save, Edit, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { exportToPDF, formatRoteiroVSEForPDF } from "@/lib/pdfExport";

export default function GeradorCampanha() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [planos, setPlanos] = useState<any[]>([]);
  const [roteiros, setRoteiros] = useState<any[]>([]);
  const [planoSelecionado, setPlanoSelecionado] = useState("");
  const [tomVoz, setTomVoz] = useState("");
  const [objetivoCTA, setObjetivoCTA] = useState("");
  const [roteiroGerado, setRoteiroGerado] = useState<any>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editedRoteiro, setEditedRoteiro] = useState<any>(null);

  useEffect(() => {
    loadPlanos();
    loadRoteiros();
  }, [user]);

  const loadPlanos = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('plano_marketing')
      .select('*')
      .eq('user_id', user.id);

    if (!error && data) {
      setPlanos(data);
    }
  };

  const loadRoteiros = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('vse_roteiro')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setRoteiros(data);
    }
  };

  const handleGerar = async () => {
    if (!planoSelecionado || !tomVoz || !objetivoCTA) {
      toast({
        title: "Campos obrigatórios",
        description: "Selecione um plano, tom de voz e objetivo/CTA.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const plano = planos.find(p => p.id === planoSelecionado);

      const { data, error } = await supabase.functions.invoke('gerar-roteiro-vse', {
        body: { plano, tomVoz, objetivoCTA }
      });

      if (error) throw error;

      setRoteiroGerado(data.roteiro);
      setEditedRoteiro(data.roteiro);
      toast({
        title: "Roteiro gerado!",
        description: "Seu roteiro VSE foi criado com sucesso.",
      });
    } catch (error: any) {
      toast({
        title: "Erro ao gerar roteiro",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user || !roteiroGerado) return;

    try {
      const { error } = await supabase.from('vse_roteiro').insert([{
        user_id: user.id,
        plano_marketing_id: planoSelecionado || null,
        titulo_impactante: editedRoteiro.titulo_impactante,
        duracao_estimada: editedRoteiro.duracao_estimada,
        roteiro_detalhado: editedRoteiro.roteiro_detalhado,
        observacoes_edicao: editedRoteiro.observacoes_edicao,
        tipo_campanha: 'vse',
      }]);

      if (error) throw error;

      toast({
        title: "Roteiro salvo!",
        description: "Seu roteiro foi salvo no histórico.",
      });
      loadRoteiros();
    } catch (error: any) {
      toast({
        title: "Erro ao salvar",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir este roteiro?")) return;

    const { error } = await supabase
      .from('vse_roteiro')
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
        title: "Roteiro excluído",
        description: "O roteiro foi removido com sucesso.",
      });
      loadRoteiros();
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold">Gerador de Campanha VSE</h1>
        <p className="text-muted-foreground">Crie roteiros de vídeo de super engajamento com IA</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Configuração do Roteiro</CardTitle>
          <CardDescription>Defina os parâmetros para gerar seu roteiro VSE</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Plano de Marketing Base</Label>
            <Select value={planoSelecionado} onValueChange={setPlanoSelecionado}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione um plano..." />
              </SelectTrigger>
              <SelectContent>
                {planos.map((plano) => (
                  <SelectItem key={plano.id} value={plano.id}>
                    {plano.nome_empresa} - {plano.tipo_negocio}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Tom de Voz</Label>
            <Select value={tomVoz} onValueChange={setTomVoz}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o tom..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Entusiasmado">Entusiasmado</SelectItem>
                <SelectItem value="Profissional">Profissional</SelectItem>
                <SelectItem value="Amigável">Amigável</SelectItem>
                <SelectItem value="Confiante">Confiante</SelectItem>
                <SelectItem value="Inspirador">Inspirador</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Objetivo/CTA</Label>
            <Select value={objetivoCTA} onValueChange={setObjetivoCTA}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o objetivo..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Comercial">Comercial (venda direta)</SelectItem>
                <SelectItem value="Seguir o Perfil">Seguir o Perfil</SelectItem>
                <SelectItem value="Sem CTA Direto">Sem CTA Direto (branding)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button onClick={handleGerar} disabled={loading} className="w-full">
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Gerando roteiro...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Gerar Roteiro VSE
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {roteiroGerado && (
        <Card>
          <CardHeader>
            <div className="flex justify-between items-start">
              <div>
                <CardTitle>{editMode ? "Editando Roteiro" : editedRoteiro.titulo_impactante}</CardTitle>
                <CardDescription>Duração estimada: {editedRoteiro.duracao_estimada}</CardDescription>
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => setEditMode(!editMode)}
                  size="sm"
                  variant="outline"
                >
                  <Edit className="mr-2 h-4 w-4" />
                  {editMode ? "Visualizar" : "Editar"}
                </Button>
                <Button onClick={handleSave} size="sm">
                  <Save className="mr-2 h-4 w-4" />
                  Salvar
                </Button>
                <Button variant="outline" size="sm" onClick={() => formatRoteiroVSEForPDF(editedRoteiro)}>
                  <Download className="mr-2 h-4 w-4" />
                  PDF
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {editMode ? (
              <div className="space-y-4">
                <div>
                  <Label>Título Impactante</Label>
                  <Input
                    value={editedRoteiro.titulo_impactante}
                    onChange={(e) => setEditedRoteiro({ ...editedRoteiro, titulo_impactante: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Duração Estimada</Label>
                  <Input
                    value={editedRoteiro.duracao_estimada}
                    onChange={(e) => setEditedRoteiro({ ...editedRoteiro, duracao_estimada: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Observações de Edição</Label>
                  <Textarea
                    value={editedRoteiro.observacoes_edicao}
                    onChange={(e) => setEditedRoteiro({ ...editedRoteiro, observacoes_edicao: e.target.value })}
                    rows={3}
                  />
                </div>
                {editedRoteiro.roteiro_detalhado?.map((cena: any, idx: number) => (
                  <Card key={idx}>
                    <CardHeader>
                      <CardTitle className="text-sm">Cena {idx + 1}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div>
                        <Label className="text-xs">Descrição Visual</Label>
                        <Textarea
                          value={cena.cena}
                          onChange={(e) => {
                            const newRoteiro = [...editedRoteiro.roteiro_detalhado];
                            newRoteiro[idx] = { ...newRoteiro[idx], cena: e.target.value };
                            setEditedRoteiro({ ...editedRoteiro, roteiro_detalhado: newRoteiro });
                          }}
                          rows={2}
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Narração/Legenda</Label>
                        <Textarea
                          value={cena.narracao}
                          onChange={(e) => {
                            const newRoteiro = [...editedRoteiro.roteiro_detalhado];
                            newRoteiro[idx] = { ...newRoteiro[idx], narracao: e.target.value };
                            setEditedRoteiro({ ...editedRoteiro, roteiro_detalhado: newRoteiro });
                          }}
                          rows={2}
                        />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <h4 className="font-semibold text-sm">Narração/Legenda</h4>
                    {editedRoteiro.roteiro_detalhado?.map((cena: any, idx: number) => (
                      <Card key={idx} className="p-3">
                        <p className="text-sm font-medium mb-1">Cena {idx + 1}</p>
                        <p className="text-sm text-muted-foreground">{cena.narracao}</p>
                      </Card>
                    ))}
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-semibold text-sm">Descrição Visual</h4>
                    {editedRoteiro.roteiro_detalhado?.map((cena: any, idx: number) => (
                      <Card key={idx} className="p-3">
                        <p className="text-sm font-medium mb-1">Cena {idx + 1}</p>
                        <p className="text-sm text-muted-foreground">{cena.cena}</p>
                      </Card>
                    ))}
                  </div>
                </div>

                <Card className="bg-muted/50">
                  <CardHeader>
                    <CardTitle className="text-sm">Observações de Edição</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm">{editedRoteiro.observacoes_edicao}</p>
                  </CardContent>
                </Card>
              </>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Histórico de Roteiros</CardTitle>
          <CardDescription>Roteiros salvos anteriormente</CardDescription>
        </CardHeader>
        <CardContent>
          {roteiros.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">Nenhum roteiro salvo ainda.</p>
          ) : (
            <div className="space-y-3">
              {roteiros.map((roteiro) => (
                <Card key={roteiro.id}>
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h4 className="font-semibold">{roteiro.titulo_impactante}</h4>
                        <p className="text-sm text-muted-foreground">
                          {roteiro.duracao_estimada} | {new Date(roteiro.created_at).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button size="sm" variant="outline">Ver detalhes</Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                            <DialogHeader>
                              <DialogTitle>{roteiro.titulo_impactante}</DialogTitle>
                              <DialogDescription>Duração: {roteiro.duracao_estimada}</DialogDescription>
                            </DialogHeader>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <h4 className="font-semibold mb-2">Narração</h4>
                                {roteiro.roteiro_detalhado?.map((cena: any, idx: number) => (
                                  <div key={idx} className="mb-3 p-2 border rounded">
                                    <p className="text-xs font-medium">Cena {idx + 1}</p>
                                    <p className="text-sm">{cena.narracao}</p>
                                  </div>
                                ))}
                              </div>
                              <div>
                                <h4 className="font-semibold mb-2">Descrição Visual</h4>
                                {roteiro.roteiro_detalhado?.map((cena: any, idx: number) => (
                                  <div key={idx} className="mb-3 p-2 border rounded">
                                    <p className="text-xs font-medium">Cena {idx + 1}</p>
                                    <p className="text-sm">{cena.cena}</p>
                                  </div>
                                ))}
                              </div>
                            </div>
                            <div className="mt-4">
                              <h4 className="font-semibold mb-2">Observações de Edição</h4>
                              <p className="text-sm text-muted-foreground">{roteiro.observacoes_edicao}</p>
                            </div>
                          </DialogContent>
                        </Dialog>
                        <Button size="sm" variant="destructive" onClick={() => handleDelete(roteiro.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
