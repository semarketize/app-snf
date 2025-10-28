import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Sparkles, Download, Save, FileText, AlertCircle, Info } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { exportToPDF, formatPlanoMarketingForPDF } from "@/lib/pdfExport";
import { fetchWithRetry } from "@/lib/supabaseHelpers";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface FormData {
  nome_empresa: string;
  tipo_negocio: string;
  regiao_atendimento: string;
  endereco_completo: string;
  bairro: string;
  cidade: string;
  estado: string;
  alcance_negocio: string;
  porte_empresa: string;
  descricao_negocio: string;
}

export default function PlanoMarketing() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [analise, setAnalise] = useState<any>(null);
  const [planosSalvos, setPlanosSalvos] = useState<any[]>([]);
  const [loadingPlanos, setLoadingPlanos] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showLoadingModal, setShowLoadingModal] = useState(false);
  const [currentLoadingMessage, setCurrentLoadingMessage] = useState("Iniciando análise...");
  const abortControllerRef = useRef<AbortController | null>(null);
  const [formData, setFormData] = useState<FormData>({
    nome_empresa: "",
    tipo_negocio: "",
    regiao_atendimento: "",
    endereco_completo: "",
    bairro: "",
    cidade: "",
    estado: "",
    alcance_negocio: "",
    porte_empresa: "",
    descricao_negocio: "",
  });

  useEffect(() => {
    loadPlanosSalvos();
    // Recuperar draft do localStorage
    const draft = localStorage.getItem('draft_plano_marketing');
    if (draft) {
      try {
        const parsed = JSON.parse(draft);
        setFormData(parsed);
        toast({
          title: "Rascunho recuperado",
          description: "Dados do formulário anterior foram restaurados.",
        });
      } catch (e) {
        console.error('Erro ao recuperar draft:', e);
      }
    }
  }, [user]);

  // Atualizar mensagem de loading baseado no progresso
  useEffect(() => {
    if (!loading) return;
    
    if (progress < 20) {
      setCurrentLoadingMessage("🔍 Analisando dados da empresa...");
    } else if (progress < 40) {
      setCurrentLoadingMessage("🎯 Identificando público-alvo ideal...");
    } else if (progress < 60) {
      setCurrentLoadingMessage("👥 Criando buyer personas detalhadas...");
    } else if (progress < 80) {
      setCurrentLoadingMessage("📊 Gerando matriz SWOT estratégica...");
    } else {
      setCurrentLoadingMessage("✨ Finalizando seu plano de marketing...");
    }
  }, [progress, loading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setShowLoadingModal(true);
    setProgress(0);

    // Salvar draft no localStorage
    localStorage.setItem('draft_plano_marketing', JSON.stringify(formData));

    // Criar AbortController para cancelamento
    abortControllerRef.current = new AbortController();

    // Simular progresso
    const progressInterval = setInterval(() => {
      setProgress(prev => Math.min(prev + 2, 95));
    }, 1000);

    try {
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Tempo limite excedido (55s)')), 55000);
      });

      const invokePromise = supabase.functions.invoke('gerar-plano-marketing', {
        body: { dados: formData }
      });

      const result: any = await Promise.race([invokePromise, timeoutPromise]);

      if (result.error) throw result.error;

      setAnalise(result.data.analise);
      setProgress(100);
      localStorage.removeItem('draft_plano_marketing');
      
      toast({
        title: "Análise gerada!",
        description: "Seu plano de marketing foi criado com sucesso.",
      });
    } catch (error: any) {
      const message = error.message || "Erro ao gerar análise";
      toast({
        title: "Erro ao gerar análise",
        description: message,
        variant: "destructive",
      });
    } finally {
      clearInterval(progressInterval);
      setLoading(false);
      setShowLoadingModal(false);
      setProgress(0);
      abortControllerRef.current = null;
    }
  };

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setLoading(false);
      setShowLoadingModal(false);
      setProgress(0);
      toast({
        title: "Geração cancelada",
        description: "A geração da análise foi interrompida.",
      });
    }
  };

  const handleSaveWithoutAnalysis = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase.from('plano_marketing').insert([{
        user_id: user.id,
        nome_empresa: formData.nome_empresa.trim(),
        tipo_negocio: formData.tipo_negocio.trim(),
        regiao_atendimento: formData.regiao_atendimento.trim(),
        endereco_completo: formData.endereco_completo.trim(),
        bairro: formData.bairro.trim(),
        cidade: formData.cidade.trim(),
        estado: formData.estado.trim().toUpperCase(),
        alcance_negocio: formData.alcance_negocio.trim(),
        porte_empresa: formData.porte_empresa as any,
        descricao_negocio: formData.descricao_negocio.trim(),
        analise_gerada: null,
      }]).select();

      if (error) throw error;

      localStorage.removeItem('draft_plano_marketing');
      
      toast({
        title: "Dados salvos!",
        description: "Informações básicas da empresa foram salvas.",
      });
      
      loadPlanosSalvos();
    } catch (error: any) {
      toast({
        title: "Erro ao salvar",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleSave = async () => {
    if (!user || !analise) return;

    try {
      const { error } = await supabase.from('plano_marketing').insert([{
        user_id: user.id,
        nome_empresa: formData.nome_empresa.trim(),
        tipo_negocio: formData.tipo_negocio.trim(),
        regiao_atendimento: formData.regiao_atendimento.trim(),
        endereco_completo: formData.endereco_completo.trim(),
        bairro: formData.bairro.trim(),
        cidade: formData.cidade.trim(),
        estado: formData.estado.trim().toUpperCase(),
        alcance_negocio: formData.alcance_negocio.trim(),
        porte_empresa: formData.porte_empresa as any,
        descricao_negocio: formData.descricao_negocio.trim(),
        analise_gerada: analise,
      }]);

      if (error) throw error;

      localStorage.removeItem('draft_plano_marketing');
      
      toast({
        title: "Plano salvo!",
        description: "Seu plano de marketing completo foi salvo com sucesso.",
      });
      
      loadPlanosSalvos();
    } catch (error: any) {
      toast({
        title: "Erro ao salvar",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const loadPlanosSalvos = async () => {
    if (!user) return;
    
    setLoadingPlanos(true);
    
    try {
      const result = await fetchWithRetry(async () => {
        return await supabase
          .from('plano_marketing')
          .select('id, nome_empresa, tipo_negocio, cidade, estado, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(10);
      });

      if (!result.error && result.data) {
        setPlanosSalvos(result.data);
      } else {
        console.error('Erro ao carregar planos:', result.error);
      }
    } catch (error) {
      console.error('Erro ao carregar planos após tentativas:', error);
      setPlanosSalvos([]);
    } finally {
      setLoadingPlanos(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold">Plano de Marketing</h1>
        <p className="text-muted-foreground">Análise completa de mercado e estratégias personalizadas</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Informações da Empresa</CardTitle>
          <CardDescription>Preencha os dados para gerar sua análise de marketing</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="nome_empresa">Nome da Empresa *</Label>
                <Input
                  id="nome_empresa"
                  value={formData.nome_empresa}
                  onChange={(e) => setFormData({ ...formData, nome_empresa: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="tipo_negocio">Tipo de Negócio *</Label>
                <Input
                  id="tipo_negocio"
                  value={formData.tipo_negocio}
                  onChange={(e) => setFormData({ ...formData, tipo_negocio: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="regiao_atendimento">Região de Atendimento *</Label>
                <Input
                  id="regiao_atendimento"
                  value={formData.regiao_atendimento}
                  onChange={(e) => setFormData({ ...formData, regiao_atendimento: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="endereco_completo">Endereço Completo *</Label>
                <Input
                  id="endereco_completo"
                  value={formData.endereco_completo}
                  onChange={(e) => setFormData({ ...formData, endereco_completo: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="bairro">Bairro *</Label>
                <Input
                  id="bairro"
                  value={formData.bairro}
                  onChange={(e) => setFormData({ ...formData, bairro: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="cidade">Cidade *</Label>
                <Input
                  id="cidade"
                  value={formData.cidade}
                  onChange={(e) => setFormData({ ...formData, cidade: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="estado">Estado (UF) *</Label>
                <Input
                  id="estado"
                  value={formData.estado}
                  onChange={(e) => setFormData({ ...formData, estado: e.target.value })}
                  maxLength={2}
                  required
                />
              </div>
              <div>
                <Label htmlFor="alcance_negocio">Alcance do Negócio *</Label>
                <Input
                  id="alcance_negocio"
                  value={formData.alcance_negocio}
                  onChange={(e) => setFormData({ ...formData, alcance_negocio: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="porte_empresa">Porte da Empresa *</Label>
                <Select
                  value={formData.porte_empresa}
                  onValueChange={(value) => setFormData({ ...formData, porte_empresa: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Microempresa">Microempresa</SelectItem>
                    <SelectItem value="Pequena empresa">Pequena Empresa</SelectItem>
                    <SelectItem value="Média empresa">Média Empresa</SelectItem>
                    <SelectItem value="Grande empresa">Grande Empresa</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="descricao_negocio">Descrição do Negócio *</Label>
              <Textarea
                id="descricao_negocio"
                value={formData.descricao_negocio}
                onChange={(e) => setFormData({ ...formData, descricao_negocio: e.target.value })}
                rows={4}
                required
              />
            </div>

            <div className="flex gap-2">
              <Button type="submit" disabled={loading} className="flex-1">
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Gerando análise...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Gerar Análise com IA
                  </>
                )}
              </Button>
              
              {loading && (
                <Button type="button" variant="outline" onClick={handleCancel}>
                  Cancelar
                </Button>
              )}
            </div>

            {!loading && (
              <Button 
                type="button" 
                variant="outline" 
                onClick={handleSaveWithoutAnalysis}
                className="w-full"
              >
                <FileText className="mr-2 h-4 w-4" />
                Salvar Dados Básicos (sem análise IA)
              </Button>
            )}
          </form>
        </CardContent>
      </Card>

      {analise && (
        <Card>
          <CardHeader>
            <div className="flex justify-between items-start">
              <div>
                <CardTitle>Análise Gerada</CardTitle>
                <CardDescription>Plano de marketing completo para {formData.nome_empresa}</CardDescription>
              </div>
              <div className="flex gap-2">
                <Button onClick={handleSave} size="sm">
                  <Save className="mr-2 h-4 w-4" />
                  Salvar Plano
                </Button>
                <Button variant="outline" size="sm" onClick={() => formatPlanoMarketingForPDF(formData.nome_empresa, formData, analise)}>
                  <Download className="mr-2 h-4 w-4" />
                  Exportar PDF
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-2">Resumo do Público-Alvo</h3>
              <p className="text-muted-foreground">{analise.resumo_publico_alvo}</p>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-4">Buyer Personas</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {analise.buyer_personas?.map((persona: any, idx: number) => (
                  <Card key={idx}>
                    <CardContent className="pt-6">
                      <div className="flex flex-col items-center text-center space-y-3">
                        <div className="w-20 h-20 rounded-full bg-gradient-gamification flex items-center justify-center text-2xl font-bold text-white">
                          {persona.nome.charAt(0)}
                        </div>
                        <div>
                          <h4 className="font-semibold">{persona.nome}</h4>
                          <p className="text-sm text-muted-foreground">{persona.idade} | {persona.ocupacao}</p>
                        </div>
                        <div className="text-left w-full space-y-2">
                          <div>
                            <p className="text-xs font-semibold text-muted-foreground">Características:</p>
                            <ul className="text-sm list-disc list-inside">
                              {persona.caracteristicas?.map((c: string, i: number) => (
                                <li key={i}>{c}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-muted-foreground">Dores:</p>
                            <ul className="text-sm list-disc list-inside">
                              {persona.dores?.map((d: string, i: number) => (
                                <li key={i}>{d}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            {analise.matriz_swot && (
              <div>
                <h3 className="text-lg font-semibold mb-4">Matriz SWOT</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card className="border-green-200 dark:border-green-900">
                    <CardHeader>
                      <CardTitle className="text-sm">Forças</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="list-disc list-inside space-y-1">
                        {analise.matriz_swot.forcas?.map((f: string, i: number) => (
                          <li key={i} className="text-sm">{f}</li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                  <Card className="border-red-200 dark:border-red-900">
                    <CardHeader>
                      <CardTitle className="text-sm">Fraquezas</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="list-disc list-inside space-y-1">
                        {analise.matriz_swot.fraquezas?.map((f: string, i: number) => (
                          <li key={i} className="text-sm">{f}</li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                  <Card className="border-blue-200 dark:border-blue-900">
                    <CardHeader>
                      <CardTitle className="text-sm">Oportunidades</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="list-disc list-inside space-y-1">
                        {analise.matriz_swot.oportunidades?.map((o: string, i: number) => (
                          <li key={i} className="text-sm">{o}</li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                  <Card className="border-yellow-200 dark:border-yellow-900">
                    <CardHeader>
                      <CardTitle className="text-sm">Ameaças</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="list-disc list-inside space-y-1">
                        {analise.matriz_swot.ameacas?.map((a: string, i: number) => (
                          <li key={i} className="text-sm">{a}</li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}

            {analise.mix_marketing && (
              <div>
                <h3 className="text-lg font-semibold mb-4">Mix de Marketing (4Ps)</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-semibold text-sm mb-2">Produto</h4>
                    <p className="text-sm text-muted-foreground">{analise.mix_marketing.produto}</p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm mb-2">Preço</h4>
                    <p className="text-sm text-muted-foreground">{analise.mix_marketing.preco}</p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm mb-2">Praça</h4>
                    <p className="text-sm text-muted-foreground">{analise.mix_marketing.praca}</p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm mb-2">Promoção</h4>
                    <p className="text-sm text-muted-foreground">{analise.mix_marketing.promocao}</p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Modal de Geração de Análise */}
      <Dialog open={showLoadingModal} onOpenChange={(open) => {
        // Só permite fechar via botão cancelar
        if (!open && loading) return;
        setShowLoadingModal(open);
      }}>
        <DialogContent 
          className="sm:max-w-md" 
          onInteractOutside={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <div className="flex flex-col items-center gap-4 py-4">
              {/* Ícone animado com efeito de pulso */}
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full opacity-20 animate-ping" />
                <div className="relative bg-gradient-to-r from-blue-500 to-purple-500 p-4 rounded-full">
                  <Sparkles className="h-8 w-8 text-white animate-pulse" />
                </div>
              </div>
              
              <DialogTitle className="text-center text-xl font-semibold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Criando seu Plano de Marketing
              </DialogTitle>
              
              <DialogDescription className="text-center text-base">
                {currentLoadingMessage}
              </DialogDescription>
            </div>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Barra de progresso */}
            <div className="space-y-2">
              <Progress value={progress} className="h-2" />
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>{Math.round(progress)}% concluído</span>
                <span>⏱️ ~{Math.max(5, Math.ceil((100 - progress) / 2))}s restantes</span>
              </div>
            </div>
            
            {/* Informação adicional */}
            <Alert className="bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800">
              <Info className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-xs text-blue-900 dark:text-blue-100">
                Nossa IA está analisando todos os dados para criar um plano completo e personalizado para seu negócio.
              </AlertDescription>
            </Alert>
            
            {/* Botão cancelar */}
            <Button 
              variant="outline" 
              onClick={handleCancel} 
              className="w-full"
              disabled={!loading}
            >
              Cancelar Geração
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
