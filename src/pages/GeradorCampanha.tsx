import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Loader2, Sparkles, Download, Save, Edit, Trash2, MapPin, CheckCircle2, Info } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { exportToPDF, formatRoteiroVSEForPDF } from "@/lib/pdfExport";
import { VSE_TOM_VOZ_OPTIONS, VSE_CTA_OPTIONS, VSE_VALIDATION_RULES, getTomVozLabel } from "@/lib/vseConstants";

export default function GeradorCampanha() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [planos, setPlanos] = useState<any[]>([]);
  const [roteiros, setRoteiros] = useState<any[]>([]);
  const [planoSelecionado, setPlanoSelecionado] = useState("");
  const [planoDetalhe, setPlanoDetalhe] = useState<any>(null);
  const [tomVoz, setTomVoz] = useState("");
  const [objetivoCTA, setObjetivoCTA] = useState("");
  const [roteiroGerado, setRoteiroGerado] = useState<any>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editedRoteiro, setEditedRoteiro] = useState<any>(null);
  const [qualityBadges, setQualityBadges] = useState<string[]>([]);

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

  const validateRoteiro = (roteiro: any): string[] => {
    const badges: string[] = [];
    
    // Validar número de cenas
    const numCenas = roteiro.roteiro_detalhado?.length || 0;
    if (numCenas >= VSE_VALIDATION_RULES.MIN_SCENES && numCenas <= VSE_VALIDATION_RULES.MAX_SCENES) {
      badges.push(`${numCenas} cenas detalhadas`);
    }
    
    // Validar duração
    const duracao = roteiro.duracao_estimada || '';
    if (duracao.includes('40') || duracao.includes('50') || duracao.includes('60')) {
      badges.push('Duração otimizada');
    }
    
    // Verificar marcadores I·C·DC
    const temMarcadores = roteiro.roteiro_detalhado?.some((cena: any) => 
      cena.narracao?.includes('[I]') || cena.narracao?.includes('[C]') || cena.narracao?.includes('[DC]')
    );
    if (temMarcadores) {
      badges.push('Estrutura I·C·DC completa');
    }
    
    // Verificar detalhamento das cenas
    const cenasDetalhadas = roteiro.roteiro_detalhado?.every((cena: any) => 
      cena.cena?.length >= VSE_VALIDATION_RULES.MIN_SCENE_CHAR_LENGTH &&
      cena.narracao?.length >= VSE_VALIDATION_RULES.MIN_SCENE_CHAR_LENGTH
    );
    if (cenasDetalhadas) {
      badges.push('Cenas ricamente detalhadas');
    }
    
    return badges;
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

      // Validar roteiro gerado
      const badges = validateRoteiro(data.roteiro);
      setQualityBadges(badges);

      // Validação adicional
      const numCenas = data.roteiro.roteiro_detalhado?.length || 0;
      if (numCenas < VSE_VALIDATION_RULES.MIN_SCENES) {
        toast({
          title: "Aviso de qualidade",
          description: `O roteiro gerado tem apenas ${numCenas} cenas. Recomendamos pelo menos ${VSE_VALIDATION_RULES.MIN_SCENES} para melhor engajamento.`,
          variant: "default",
        });
      }

      setRoteiroGerado(data.roteiro);
      setEditedRoteiro(data.roteiro);
      toast({
        title: "Roteiro gerado!",
        description: "Seu roteiro VSE UGC foi criado com sucesso.",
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

    // Validação antes de salvar
    const numCenas = editedRoteiro.roteiro_detalhado?.length || 0;
    if (numCenas < VSE_VALIDATION_RULES.MIN_SCENES) {
      toast({
        title: "Validação falhou",
        description: `O roteiro deve ter pelo menos ${VSE_VALIDATION_RULES.MIN_SCENES} cenas. Atualmente tem ${numCenas}.`,
        variant: "destructive",
      });
      return;
    }

    const cenasInvalidas = editedRoteiro.roteiro_detalhado?.filter((cena: any) => 
      cena.cena?.length < VSE_VALIDATION_RULES.MIN_SCENE_CHAR_LENGTH ||
      cena.narracao?.length < VSE_VALIDATION_RULES.MIN_SCENE_CHAR_LENGTH
    );

    if (cenasInvalidas?.length > 0) {
      toast({
        title: "Validação falhou",
        description: `${cenasInvalidas.length} cena(s) tem descrição ou narração muito curta (mínimo ${VSE_VALIDATION_RULES.MIN_SCENE_CHAR_LENGTH} caracteres).`,
        variant: "destructive",
      });
      return;
    }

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
    <TooltipProvider>
      <div className="space-y-6 max-w-4xl mx-auto">
        <div>
          <h1 className="text-3xl font-bold">Gerador de Campanha VSE UGC</h1>
          <p className="text-muted-foreground">Crie roteiros de vídeo autênticos com metodologia I·C·DC</p>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div>
                <CardTitle>Configuração do Roteiro</CardTitle>
                <CardDescription>Defina os parâmetros para gerar seu roteiro VSE UGC</CardDescription>
              </div>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon">
                    <Info className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p className="text-sm">VSE UGC = Vídeo de Super Engajamento com pegada User-Generated Content. Roteiros otimizados para filmagem com celular e autenticidade máxima.</p>
                </TooltipContent>
              </Tooltip>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Plano de Marketing Base</Label>
              <Select 
                value={planoSelecionado} 
                onValueChange={(value) => {
                  setPlanoSelecionado(value);
                  const plano = planos.find(p => p.id === value);
                  setPlanoDetalhe(plano);
                }}
              >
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
              
              {planoDetalhe && (
                <div className="mt-2 p-3 bg-muted/50 rounded-md border border-border">
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="h-4 w-4 text-primary" />
                    <span className="font-medium">Localização:</span>
                    <span className="text-muted-foreground">
                      {planoDetalhe.regiao_atendimento || 'Não especificado'}
                      {planoDetalhe.cidade && ` - ${planoDetalhe.cidade}`}
                      {planoDetalhe.estado && `/${planoDetalhe.estado}`}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Este roteiro será otimizado para negócio local
                  </p>
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center gap-2 mb-2">
                <Label>Tom de Voz</Label>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-3 w-3 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p className="text-sm">Define como o roteiro será narrado. UGC Autêntico é recomendado para máxima credibilidade.</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              <Select value={tomVoz} onValueChange={setTomVoz}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o tom..." />
                </SelectTrigger>
                <SelectContent>
                  {VSE_TOM_VOZ_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {tomVoz && (
                <p className="text-xs text-muted-foreground mt-1">
                  {VSE_TOM_VOZ_OPTIONS.find(o => o.value === tomVoz)?.description}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center gap-2 mb-2">
                <Label>Objetivo/CTA</Label>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-3 w-3 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p className="text-sm">Define o objetivo final do vídeo e como ele será encerrado.</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              <Select value={objetivoCTA} onValueChange={setObjetivoCTA}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o objetivo..." />
                </SelectTrigger>
                <SelectContent>
                  {VSE_CTA_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {objetivoCTA && (
                <p className="text-xs text-muted-foreground mt-1">
                  {VSE_CTA_OPTIONS.find(o => o.value === objetivoCTA)?.description}
                </p>
              )}
            </div>

            <Button onClick={handleGerar} disabled={loading} className="w-full">
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Gerando roteiro UGC...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Gerar Roteiro VSE UGC
                </>
              )}
            </Button>
          </CardContent>
        </Card>

      {roteiroGerado && (
        <Card>
          <CardHeader>
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <CardTitle>{editMode ? "Editando Roteiro" : editedRoteiro.titulo_impactante}</CardTitle>
                <CardDescription>Duração estimada: {editedRoteiro.duracao_estimada}</CardDescription>
                
                {qualityBadges.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {qualityBadges.map((badge, idx) => (
                      <Badge key={idx} variant="secondary" className="gap-1">
                        <CheckCircle2 className="h-3 w-3" />
                        {badge}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex gap-2 flex-shrink-0">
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
    </TooltipProvider>
  );
}
