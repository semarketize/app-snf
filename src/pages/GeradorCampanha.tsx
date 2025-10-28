import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Loader2, Sparkles, Download, Save, Edit, Trash2, MapPin, CheckCircle2, Info, Video, Calendar, Film } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { exportToPDF, formatRoteiroVSEForPDF } from "@/lib/pdfExport";
import { VSE_TOM_VOZ_OPTIONS, VSE_CTA_OPTIONS, VSE_VALIDATION_RULES, getTomVozLabel } from "@/lib/vseConstants";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import InsufficientCreditsDialog from "@/components/InsufficientCreditsDialog";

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
  const [showLoadingModal, setShowLoadingModal] = useState(false);
  const [showCreditModal, setShowCreditModal] = useState(false);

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
    setShowLoadingModal(true);

    try {
      const plano = planos.find(p => p.id === planoSelecionado);

      const { data, error } = await supabase.functions.invoke('gerar-roteiro-vse', {
        body: { plano, tomVoz, objetivoCTA }
      });

      if (error) {
        if (error.context?.code === 'INSUFFICIENT_CREDITS') {
          setShowLoadingModal(false);
          setShowCreditModal(true);
          return;
        }
        throw error;
      }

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
      setShowLoadingModal(false);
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
      <div className="container mx-auto space-y-8 max-w-7xl py-6">
        {/* Header */}
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
              <Film className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Gerador de Campanha VSE UGC</h1>
              <p className="text-muted-foreground">Crie roteiros autênticos com metodologia I·C·DC</p>
            </div>
          </div>
        </div>

        {/* Configuration Card */}
        <Card className="border-2">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Video className="h-5 w-5 text-primary" />
                  <CardTitle className="text-xl">Configuração do Roteiro</CardTitle>
                </div>
                <CardDescription>Defina os parâmetros para gerar seu roteiro VSE UGC personalizado</CardDescription>
              </div>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" className="shrink-0">
                    <Info className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p className="text-sm">VSE UGC = Vídeo de Super Engajamento com pegada User-Generated Content. Roteiros otimizados para filmagem com celular e autenticidade máxima.</p>
                </TooltipContent>
              </Tooltip>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label className="text-base font-semibold">Plano de Marketing Base</Label>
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
                <div className="mt-3 p-4 bg-gradient-to-br from-primary/5 to-primary/10 rounded-lg border-2 border-primary/20">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center shrink-0">
                      <MapPin className="h-4 w-4 text-primary" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold">Localização Detectada</p>
                      <p className="text-sm text-muted-foreground">
                        {planoDetalhe.regiao_atendimento || 'Não especificado'}
                        {planoDetalhe.cidade && ` - ${planoDetalhe.cidade}`}
                        {planoDetalhe.estado && `/${planoDetalhe.estado}`}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Roteiro otimizado para negócio local
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Separator />

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Label className="text-base font-semibold">Tom de Voz</Label>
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
                <div className="p-3 bg-muted/50 rounded-lg border mt-2">
                  <p className="text-xs text-muted-foreground">
                    {VSE_TOM_VOZ_OPTIONS.find(o => o.value === tomVoz)?.description}
                  </p>
                </div>
              )}
            </div>

            <Separator />

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Label className="text-base font-semibold">Objetivo/CTA</Label>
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
                <div className="p-3 bg-muted/50 rounded-lg border mt-2">
                  <p className="text-xs text-muted-foreground">
                    {VSE_CTA_OPTIONS.find(o => o.value === objetivoCTA)?.description}
                  </p>
                </div>
              )}
            </div>

            <Separator />

            <Button onClick={handleGerar} disabled={loading} className="w-full h-12 text-base">
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Gerando roteiro...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-5 w-5" />
                  Gerar Roteiro VSE UGC
                </>
              )}
            </Button>
          </CardContent>
        </Card>

      {/* Generated Script */}
      {roteiroGerado && (
        <Card className="border-2 border-primary/20">
          <CardHeader>
            <div className="flex flex-col md:flex-row justify-between items-start gap-4">
              <div className="flex-1 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Sparkles className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-xl">{editMode ? "Editando Roteiro" : editedRoteiro.titulo_impactante}</CardTitle>
                    <CardDescription className="flex items-center gap-2 mt-1">
                      <Video className="h-4 w-4" />
                      Duração estimada: {editedRoteiro.duracao_estimada}
                    </CardDescription>
                  </div>
                </div>
                
                {qualityBadges.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {qualityBadges.map((badge, idx) => (
                      <Badge key={idx} variant="default" className="gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {badge}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex gap-2 flex-shrink-0 flex-wrap">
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
          <CardContent className="space-y-6">
            {editMode ? (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-semibold">Título Impactante</Label>
                    <Input
                      value={editedRoteiro.titulo_impactante}
                      onChange={(e) => setEditedRoteiro({ ...editedRoteiro, titulo_impactante: e.target.value })}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-semibold">Duração Estimada</Label>
                    <Input
                      value={editedRoteiro.duracao_estimada}
                      onChange={(e) => setEditedRoteiro({ ...editedRoteiro, duracao_estimada: e.target.value })}
                      className="mt-1"
                    />
                  </div>
                </div>
                
                <div>
                  <Label className="text-sm font-semibold">Observações de Edição</Label>
                  <Textarea
                    value={editedRoteiro.observacoes_edicao}
                    onChange={(e) => setEditedRoteiro({ ...editedRoteiro, observacoes_edicao: e.target.value })}
                    rows={3}
                    className="mt-1"
                  />
                </div>

                <Separator />
                
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Cenas do Roteiro</h3>
                  {editedRoteiro.roteiro_detalhado?.map((cena: any, idx: number) => (
                    <Card key={idx} className="border-2">
                      <CardHeader className="bg-muted/30">
                        <CardTitle className="text-base flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold">
                            {idx + 1}
                          </div>
                          Cena {idx + 1}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4 pt-4">
                        <div>
                          <Label className="text-sm font-semibold">Descrição Visual</Label>
                          <Textarea
                            value={cena.cena}
                            onChange={(e) => {
                              const newRoteiro = [...editedRoteiro.roteiro_detalhado];
                              newRoteiro[idx] = { ...newRoteiro[idx], cena: e.target.value };
                              setEditedRoteiro({ ...editedRoteiro, roteiro_detalhado: newRoteiro });
                            }}
                            rows={3}
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label className="text-sm font-semibold">Narração/Legenda</Label>
                          <Textarea
                            value={cena.narracao}
                            onChange={(e) => {
                              const newRoteiro = [...editedRoteiro.roteiro_detalhado];
                              newRoteiro[idx] = { ...newRoteiro[idx], narracao: e.target.value };
                              setEditedRoteiro({ ...editedRoteiro, roteiro_detalhado: newRoteiro });
                            }}
                            rows={3}
                            className="mt-1"
                          />
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-1 h-5 bg-primary rounded-full" />
                      <h4 className="font-semibold">Narração/Legenda</h4>
                    </div>
                    {editedRoteiro.roteiro_detalhado?.map((cena: any, idx: number) => (
                      <Card key={idx} className="bg-gradient-to-br from-primary/5 to-transparent hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                          <div className="flex items-start gap-3">
                            <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-sm font-bold shrink-0">
                              {idx + 1}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-muted-foreground mb-1">Cena {idx + 1}</p>
                              <p className="text-sm leading-relaxed">{cena.narracao}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-1 h-5 bg-primary rounded-full" />
                      <h4 className="font-semibold">Descrição Visual</h4>
                    </div>
                    {editedRoteiro.roteiro_detalhado?.map((cena: any, idx: number) => (
                      <Card key={idx} className="bg-gradient-to-br from-blue-500/5 to-transparent hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                          <div className="flex items-start gap-3">
                            <div className="w-7 h-7 rounded-full bg-blue-500 flex items-center justify-center text-white text-sm font-bold shrink-0">
                              {idx + 1}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-muted-foreground mb-1">Cena {idx + 1}</p>
                              <p className="text-sm leading-relaxed">{cena.cena}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>

                <Separator />

                <Card className="bg-gradient-to-br from-muted/50 to-muted/20 border-2">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Info className="h-5 w-5 text-primary" />
                      Observações de Edição
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed">{editedRoteiro.observacoes_edicao}</p>
                  </CardContent>
                </Card>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Histórico */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            <div>
              <CardTitle>Histórico de Roteiros</CardTitle>
              <CardDescription>Seus roteiros VSE UGC salvos</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {roteiros.length === 0 ? (
            <div className="py-16 text-center">
              <div className="flex flex-col items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                  <Film className="h-8 w-8 text-muted-foreground" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-semibold text-lg">Nenhum roteiro salvo</h3>
                  <p className="text-muted-foreground max-w-md">
                    Gere seu primeiro roteiro VSE UGC e salve para acessar depois
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {roteiros.map((roteiro) => (
                <Card key={roteiro.id} className="hover:shadow-lg transition-shadow duration-300">
                  <CardHeader className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <Badge variant="secondary" className="shrink-0">
                        {roteiro.roteiro_detalhado?.length || 0} cenas
                      </Badge>
                    </div>
                    <CardTitle className="text-lg line-clamp-2">{roteiro.titulo_impactante}</CardTitle>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Video className="h-4 w-4" />
                      <span>{roteiro.duracao_estimada}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-4 w-4" />
                      <span>{new Date(roteiro.created_at).toLocaleDateString('pt-BR')}</span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex gap-2">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button size="sm" variant="outline" className="flex-1">Ver detalhes</Button>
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
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Loading Modal */}
      <Dialog open={showLoadingModal} onOpenChange={() => {}}>
        <DialogContent 
          className="sm:max-w-md" 
          onPointerDownOutside={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
        >
          <DialogHeader className="space-y-3">
            <DialogTitle className="flex items-center gap-2 justify-center text-xl">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              Gerando seu roteiro
            </DialogTitle>
            <DialogDescription className="text-center text-base">
              Nossa IA está criando um roteiro VSE UGC personalizado
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6 py-6">
            <div className="flex flex-col items-center gap-4">
              <div className="relative">
                <div className="absolute inset-0 rounded-full bg-gradient-to-br from-primary/30 to-purple-500/30 blur-xl animate-pulse" />
                <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-primary/20 to-purple-500/20 flex items-center justify-center border-2 border-primary/20">
                  <Film className="h-10 w-10 text-primary animate-pulse" />
                </div>
              </div>
              
              <div className="text-center space-y-2">
                <p className="text-base font-semibold">Criando roteiro com metodologia I·C·DC</p>
                <p className="text-sm text-muted-foreground">
                  Aplicando tom de voz e objetivos selecionados
                </p>
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                <div className="h-full bg-primary rounded-full animate-pulse" style={{ width: '60%' }} />
              </div>
              <div className="flex items-center justify-center gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
            
            <p className="text-xs text-center text-muted-foreground font-medium">
              Isso pode levar alguns segundos...
            </p>
          </div>
        </DialogContent>
      </Dialog>

      <InsufficientCreditsDialog
        open={showCreditModal}
        onOpenChange={setShowCreditModal}
        creditType="campanha_vse"
      />
      </div>
    </TooltipProvider>
  );
}
