import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Sparkles, Download, Save, FileText, AlertCircle, Info, Eye, ArrowRight, ArrowLeft, CheckCircle2, MapPin, Building2, FileSearch } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { formatPlanoMarketingForPDF } from "@/lib/pdfExport";
import { fetchWithRetry } from "@/lib/supabaseHelpers";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  TrendingUp,
  Lightbulb,
  Users,
  Target,
  XCircle,
  Star,
  AlertTriangle,
  Shield
} from "lucide-react";
import InsufficientCreditsDialog from "@/components/InsufficientCreditsDialog";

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
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [analise, setAnalise] = useState<any>(null);
  const [planosSalvos, setPlanosSalvos] = useState<any[]>([]);
  const [loadingPlanos, setLoadingPlanos] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showLoadingModal, setShowLoadingModal] = useState(false);
  const [currentLoadingMessage, setCurrentLoadingMessage] = useState("Iniciando análise...");
  const [etapaAtual, setEtapaAtual] = useState(1);
  const [viewMode, setViewMode] = useState<'form' | 'history'>('form');
  const abortControllerRef = useRef<AbortController | null>(null);
  const [showCreditModal, setShowCreditModal] = useState(false);
  const [insufficientCreditType, setInsufficientCreditType] = useState("");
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
    // Recuperar draft do localStorage (now encrypted)
    const loadDraft = async () => {
      try {
        const { getSecureItem } = await import('@/lib/secureStorage');
        const draft = await getSecureItem<FormData>('draft_plano_marketing');
        if (draft) {
          setFormData(draft);
          toast({
            title: "Rascunho recuperado",
            description: "Dados do formulário anterior foram restaurados.",
          });
        }
      } catch (e) {
        console.error('Erro ao recuperar draft:', e);
      }
    };
    loadDraft();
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

    // Salvar draft no localStorage (now encrypted)
    const { setSecureItem } = await import('@/lib/secureStorage');
    await setSecureItem('draft_plano_marketing', formData);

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

      if (result.error) {
        if (result.error.context?.code === 'INSUFFICIENT_CREDITS') {
          setShowLoadingModal(false);
          setInsufficientCreditType('geral');
          setShowCreditModal(true);
          return;
        }
        throw result.error;
      }

      setAnalise(result.data.analise);
      setProgress(100);
      const { removeSecureItem } = await import('@/lib/secureStorage');
      removeSecureItem('draft_plano_marketing');
      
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

      const { removeSecureItem } = await import('@/lib/secureStorage');
      removeSecureItem('draft_plano_marketing');
      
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

      const { removeSecureItem } = await import('@/lib/secureStorage');
      removeSecureItem('draft_plano_marketing');
      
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
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(20);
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

  const validarEtapa1 = () => {
    return formData.nome_empresa && formData.tipo_negocio && formData.porte_empresa;
  };

  const validarEtapa2 = () => {
    return formData.endereco_completo && formData.bairro && formData.cidade && 
           formData.estado && formData.regiao_atendimento;
  };

  const proximaEtapa = () => {
    if (etapaAtual === 1 && !validarEtapa1()) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha todos os campos da etapa 1 antes de continuar.",
        variant: "destructive",
      });
      return;
    }
    if (etapaAtual === 2 && !validarEtapa2()) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha todos os campos da etapa 2 antes de continuar.",
        variant: "destructive",
      });
      return;
    }
    setEtapaAtual(prev => Math.min(prev + 1, 3));
  };

  const etapaAnterior = () => {
    setEtapaAtual(prev => Math.max(prev - 1, 1));
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Plano de Marketing</h1>
          <p className="text-muted-foreground">Análise completa de mercado e estratégias personalizadas</p>
        </div>
        <Button 
          variant={viewMode === 'history' ? 'default' : 'outline'} 
          onClick={() => setViewMode(viewMode === 'form' ? 'history' : 'form')}
        >
          {viewMode === 'form' ? (
            <>
              <FileSearch className="mr-2 h-4 w-4" />
              Ver Histórico
            </>
          ) : (
            <>
              <FileText className="mr-2 h-4 w-4" />
              Criar Novo Plano
            </>
          )}
        </Button>
      </div>

      {viewMode === 'history' ? (
        <Card>
          <CardHeader>
            <CardTitle>Histórico de Planos</CardTitle>
            <CardDescription>Visualize e gerencie seus planos de marketing salvos</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingPlanos ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map(i => (
                  <Card key={i}>
                    <CardHeader>
                      <Skeleton className="h-6 w-3/4" />
                      <Skeleton className="h-4 w-1/2 mt-2" />
                    </CardHeader>
                    <CardContent>
                      <Skeleton className="h-4 w-full mb-2" />
                      <Skeleton className="h-4 w-2/3" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : planosSalvos.length === 0 ? (
              <div className="text-center py-12">
                <FileSearch className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">Nenhum plano salvo ainda.</p>
                <Button 
                  className="mt-4" 
                  onClick={() => setViewMode('form')}
                >
                  Criar Primeiro Plano
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {planosSalvos.map(plano => (
                  <Card key={plano.id} className="hover:shadow-lg transition-shadow group cursor-pointer">
                    <CardHeader>
                      <CardTitle className="text-base">{plano.nome_empresa}</CardTitle>
                      <CardDescription>{plano.tipo_negocio}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2 text-sm">
                        <p className="flex items-center gap-2">
                          <MapPin className="h-3 w-3" />
                          {plano.cidade}, {plano.estado}
                        </p>
                        <p className="flex items-center gap-2">
                          <Building2 className="h-3 w-3" />
                          {plano.porte_empresa}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          📅 {new Date(plano.created_at).toLocaleDateString('pt-BR')}
                        </p>
                        {plano.analise_gerada && (
                          <Badge variant="secondary" className="bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-300">
                            ✨ Com Análise IA
                          </Badge>
                        )}
                      </div>
                      <div className="flex gap-2 mt-4">
                        <Button 
                          size="sm" 
                          className="flex-1"
                          onClick={() => navigate(`/plano-marketing/${plano.id}`)}
                        >
                          <Eye className="h-3 w-3 mr-1" />
                          Ver Detalhes
                        </Button>
                        {plano.analise_gerada && (
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => formatPlanoMarketingForPDF(plano.nome_empresa, plano, plano.analise_gerada)}
                          >
                            <Download className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Formulário com Wizard */}
          <Card>
            <CardHeader>
              <CardTitle>Informações da Empresa</CardTitle>
              <CardDescription>Preencha os dados para gerar sua análise de marketing</CardDescription>
            </CardHeader>
            <CardContent>
              {/* Stepper Visual */}
              <div className="mb-8">
                <div className="flex items-center justify-between relative">
                  {/* Etapa 1 */}
                  <div className="flex flex-col items-center flex-1 relative z-10">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold mb-2 transition-colors ${
                      etapaAtual >= 1 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                    }`}>
                      {etapaAtual > 1 ? <CheckCircle2 className="h-5 w-5" /> : '1'}
                    </div>
                    <p className="text-xs font-medium text-center">Identificação</p>
                  </div>
                  
                  {/* Linha conectora 1-2 */}
                  <div className={`h-0.5 flex-1 transition-colors ${
                    etapaAtual >= 2 ? 'bg-primary' : 'bg-muted'
                  }`} style={{ marginBottom: '32px' }} />
                  
                  {/* Etapa 2 */}
                  <div className="flex flex-col items-center flex-1 relative z-10">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold mb-2 transition-colors ${
                      etapaAtual >= 2 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                    }`}>
                      {etapaAtual > 2 ? <CheckCircle2 className="h-5 w-5" /> : '2'}
                    </div>
                    <p className="text-xs font-medium text-center">Localização</p>
                  </div>
                  
                  {/* Linha conectora 2-3 */}
                  <div className={`h-0.5 flex-1 transition-colors ${
                    etapaAtual >= 3 ? 'bg-primary' : 'bg-muted'
                  }`} style={{ marginBottom: '32px' }} />
                  
                  {/* Etapa 3 */}
                  <div className="flex flex-col items-center flex-1 relative z-10">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold mb-2 transition-colors ${
                      etapaAtual >= 3 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                    }`}>
                      3
                    </div>
                    <p className="text-xs font-medium text-center">Análise</p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Etapa 1: Identificação */}
                {etapaAtual === 1 && (
                  <div className="space-y-4 animate-fade-in">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="nome_empresa">Nome da Empresa *</Label>
                        <Input
                          id="nome_empresa"
                          placeholder="Ex: Padaria Pão Quente"
                          value={formData.nome_empresa}
                          onChange={(e) => setFormData({ ...formData, nome_empresa: e.target.value })}
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="tipo_negocio">Tipo de Negócio *</Label>
                        <Input
                          id="tipo_negocio"
                          placeholder="Ex: Padaria e Confeitaria"
                          value={formData.tipo_negocio}
                          onChange={(e) => setFormData({ ...formData, tipo_negocio: e.target.value })}
                          required
                        />
                      </div>
                      <div className="md:col-span-2">
                        <Label htmlFor="porte_empresa">Porte da Empresa *</Label>
                        <Select
                          value={formData.porte_empresa}
                          onValueChange={(value) => setFormData({ ...formData, porte_empresa: value })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione o porte..." />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Microempresa">Microempresa (até 19 funcionários)</SelectItem>
                            <SelectItem value="Pequena empresa">Pequena Empresa (20-99 funcionários)</SelectItem>
                            <SelectItem value="Média empresa">Média Empresa (100-499 funcionários)</SelectItem>
                            <SelectItem value="Grande empresa">Grande Empresa (500+ funcionários)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                )}

                {/* Etapa 2: Localização */}
                {etapaAtual === 2 && (
                  <div className="space-y-4 animate-fade-in">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="md:col-span-2">
                        <Label htmlFor="endereco_completo">Endereço Completo *</Label>
                        <Input
                          id="endereco_completo"
                          placeholder="Ex: Rua das Flores, 123"
                          value={formData.endereco_completo}
                          onChange={(e) => setFormData({ ...formData, endereco_completo: e.target.value })}
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="bairro">Bairro *</Label>
                        <Input
                          id="bairro"
                          placeholder="Ex: Centro"
                          value={formData.bairro}
                          onChange={(e) => setFormData({ ...formData, bairro: e.target.value })}
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="cidade">Cidade *</Label>
                        <Input
                          id="cidade"
                          placeholder="Ex: São Paulo"
                          value={formData.cidade}
                          onChange={(e) => setFormData({ ...formData, cidade: e.target.value })}
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="estado">Estado (UF) *</Label>
                        <Input
                          id="estado"
                          placeholder="Ex: SP"
                          value={formData.estado}
                          onChange={(e) => setFormData({ ...formData, estado: e.target.value.toUpperCase() })}
                          maxLength={2}
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="regiao_atendimento">Região de Atendimento *</Label>
                        <Input
                          id="regiao_atendimento"
                          placeholder="Ex: Zona Sul de São Paulo"
                          value={formData.regiao_atendimento}
                          onChange={(e) => setFormData({ ...formData, regiao_atendimento: e.target.value })}
                          required
                        />
                      </div>
                      <div className="md:col-span-2">
                        <Label htmlFor="alcance_negocio">Alcance do Negócio *</Label>
                        <Input
                          id="alcance_negocio"
                          placeholder="Ex: Bairro, Cidade, Região, Nacional, Internacional"
                          value={formData.alcance_negocio}
                          onChange={(e) => setFormData({ ...formData, alcance_negocio: e.target.value })}
                          required
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          Descreva o alcance geográfico do seu negócio
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Etapa 3: Descrição e Análise */}
                {etapaAtual === 3 && (
                  <div className="space-y-4 animate-fade-in">
                    <div>
                      <Label htmlFor="descricao_negocio">Descrição do Negócio *</Label>
                      <Textarea
                        id="descricao_negocio"
                        placeholder="Ex: Padaria de bairro com foco em produtos artesanais, atendimento personalizado e preços competitivos para a comunidade local. Oferecemos pães frescos diários, bolos caseiros e confeitaria sob encomenda."
                        value={formData.descricao_negocio}
                        onChange={(e) => setFormData({ ...formData, descricao_negocio: e.target.value })}
                        rows={6}
                        required
                        maxLength={1000}
                      />
                      <div className="flex justify-between mt-1">
                        <p className="text-xs text-muted-foreground">
                          Descreva seu negócio, diferenciais, produtos/serviços principais
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formData.descricao_negocio.length}/1000
                        </p>
                      </div>
                    </div>

                    <Alert className="bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800">
                      <Sparkles className="h-4 w-4 text-blue-600" />
                      <AlertDescription className="text-blue-900 dark:text-blue-100">
                        <strong>Pronto para gerar!</strong> Nossa IA criará um plano completo com análise SWOT, buyer personas e estratégias de marketing personalizadas.
                      </AlertDescription>
                    </Alert>
                  </div>
                )}

                {/* Botões de Navegação */}
                <div className="flex gap-2 justify-between pt-4 border-t">
                  <div>
                    {etapaAtual > 1 && (
                      <Button type="button" variant="outline" onClick={etapaAnterior}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Anterior
                      </Button>
                    )}
                  </div>
                  
                  <div className="flex gap-2">
                    {etapaAtual < 3 ? (
                      <Button type="button" onClick={proximaEtapa}>
                        Próximo
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    ) : (
                      <>
                        <Button 
                          type="button" 
                          variant="outline" 
                          onClick={handleSaveWithoutAnalysis}
                          disabled={loading}
                        >
                          <FileText className="mr-2 h-4 w-4" />
                          Salvar Dados Básicos
                        </Button>
                        <Button type="submit" disabled={loading}>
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
                      </>
                    )}
                  </div>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Resultado da Análise */}
          {analise && (
            <>
              {/* Resumo Executivo */}
              <Card className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950 border-2">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Sparkles className="h-6 w-6 text-blue-600" />
                        <CardTitle className="text-2xl">Plano de Marketing Completo</CardTitle>
                      </div>
                      <CardDescription className="text-base">
                        <strong>{formData.nome_empresa}</strong> • {formData.tipo_negocio}
                      </CardDescription>
                      <div className="flex gap-2 text-sm text-muted-foreground flex-wrap">
                        <span>📍 {formData.cidade}, {formData.estado}</span>
                        <span>•</span>
                        <span>🏢 {formData.porte_empresa}</span>
                        <span>•</span>
                        <span>📅 {new Date().toLocaleDateString('pt-BR')}</span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={handleSave} size="sm">
                        <Save className="mr-2 h-4 w-4" />
                        Salvar
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => formatPlanoMarketingForPDF(formData.nome_empresa, formData, analise)}>
                        <Download className="mr-2 h-4 w-4" />
                        PDF
                      </Button>
                    </div>
                  </div>
                </CardHeader>
              </Card>

              <Card className="border-l-4 border-l-blue-500">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    Resumo Executivo
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div className="text-center p-4 bg-green-50 dark:bg-green-950/30 rounded-lg">
                      <TrendingUp className="h-8 w-8 mx-auto mb-2 text-green-600" />
                      <p className="text-sm font-semibold">Principais Forças</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {analise.matriz_swot?.forcas?.length || 0} identificadas
                      </p>
                    </div>
                    <div className="text-center p-4 bg-blue-50 dark:bg-blue-950/30 rounded-lg">
                      <Users className="h-8 w-8 mx-auto mb-2 text-blue-600" />
                      <p className="text-sm font-semibold">Buyer Personas</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {analise.buyer_personas?.length || 0} perfis criados
                      </p>
                    </div>
                    <div className="text-center p-4 bg-purple-50 dark:bg-purple-950/30 rounded-lg">
                      <Lightbulb className="h-8 w-8 mx-auto mb-2 text-purple-600" />
                      <p className="text-sm font-semibold">Oportunidades</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {analise.matriz_swot?.oportunidades?.length || 0} mapeadas
                      </p>
                    </div>
                  </div>
                  <Alert>
                    <Info className="h-4 w-4" />
                    <AlertDescription>
                      {analise.resumo_publico_alvo}
                    </AlertDescription>
                  </Alert>
                </CardContent>
              </Card>

              {/* Buyer Personas com Accordion */}
              <Card>
                <CardHeader>
                  <CardTitle>Buyer Personas</CardTitle>
                  <CardDescription>Perfis detalhados do seu público-alvo</CardDescription>
                </CardHeader>
                <CardContent>
                  <Accordion type="single" collapsible className="w-full">
                    {analise.buyer_personas?.map((persona: any, idx: number) => (
                      <AccordionItem value={`persona-${idx}`} key={idx}>
                        <AccordionTrigger className="hover:no-underline">
                          <div className="flex items-center gap-4 w-full">
                            <Avatar className="h-12 w-12">
                              <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-500 text-white text-lg font-bold">
                                {persona.nome.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="text-left">
                              <p className="font-semibold">{persona.nome}</p>
                              <p className="text-sm text-muted-foreground">
                                {persona.idade} • {persona.ocupacao}
                              </p>
                            </div>
                          </div>
                        </AccordionTrigger>
                        <AccordionContent>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                            <Card className="bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
                              <CardHeader className="pb-3">
                                <CardTitle className="text-sm flex items-center gap-2">
                                  <CheckCircle2 className="h-4 w-4 text-blue-600" />
                                  Características
                                </CardTitle>
                              </CardHeader>
                              <CardContent>
                                <ul className="space-y-1">
                                  {persona.caracteristicas?.map((c: string, i: number) => (
                                    <li key={i} className="text-sm flex items-start gap-2">
                                      <span className="text-blue-600 mt-1">•</span>
                                      <span>{c}</span>
                                    </li>
                                  ))}
                                </ul>
                              </CardContent>
                            </Card>
                            
                            <Card className="bg-red-50/50 dark:bg-red-950/20 border-red-200 dark:border-red-800">
                              <CardHeader className="pb-3">
                                <CardTitle className="text-sm flex items-center gap-2">
                                  <AlertCircle className="h-4 w-4 text-red-600" />
                                  Dores e Desafios
                                </CardTitle>
                              </CardHeader>
                              <CardContent>
                                <ul className="space-y-1">
                                  {persona.dores?.map((d: string, i: number) => (
                                    <li key={i} className="text-sm flex items-start gap-2">
                                      <span className="text-red-600 mt-1">•</span>
                                      <span>{d}</span>
                                    </li>
                                  ))}
                                </ul>
                              </CardContent>
                            </Card>
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </CardContent>
              </Card>

              {/* Matriz SWOT Visual */}
              {analise.matriz_swot && (
                <Card>
                  <CardHeader>
                    <CardTitle>Matriz SWOT</CardTitle>
                    <CardDescription>Análise estratégica completa do negócio</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* FORÇAS */}
                      <Card className="relative overflow-hidden border-2 border-green-200 dark:border-green-800">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-green-500/10 rounded-bl-full" />
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2 text-green-700 dark:text-green-400">
                            <TrendingUp className="h-5 w-5" />
                            Forças
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2">
                            {analise.matriz_swot.forcas?.map((f: string, i: number) => (
                              <div key={i} className="flex items-start gap-2 p-2 rounded bg-green-50 dark:bg-green-950/30">
                                <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                                <p className="text-sm">{f}</p>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>

                      {/* FRAQUEZAS */}
                      <Card className="relative overflow-hidden border-2 border-red-200 dark:border-red-800">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-red-500/10 rounded-bl-full" />
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2 text-red-700 dark:text-red-400">
                            <AlertCircle className="h-5 w-5" />
                            Fraquezas
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2">
                            {analise.matriz_swot.fraquezas?.map((f: string, i: number) => (
                              <div key={i} className="flex items-start gap-2 p-2 rounded bg-red-50 dark:bg-red-950/30">
                                <XCircle className="h-4 w-4 text-red-600 mt-0.5 flex-shrink-0" />
                                <p className="text-sm">{f}</p>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>

                      {/* OPORTUNIDADES */}
                      <Card className="relative overflow-hidden border-2 border-blue-200 dark:border-blue-800">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/10 rounded-bl-full" />
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
                            <Lightbulb className="h-5 w-5" />
                            Oportunidades
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2">
                            {analise.matriz_swot.oportunidades?.map((o: string, i: number) => (
                              <div key={i} className="flex items-start gap-2 p-2 rounded bg-blue-50 dark:bg-blue-950/30">
                                <Star className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                                <p className="text-sm">{o}</p>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>

                      {/* AMEAÇAS */}
                      <Card className="relative overflow-hidden border-2 border-yellow-200 dark:border-yellow-800">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-yellow-500/10 rounded-bl-full" />
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2 text-yellow-700 dark:text-yellow-400">
                            <AlertTriangle className="h-5 w-5" />
                            Ameaças
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2">
                            {analise.matriz_swot.ameacas?.map((a: string, i: number) => (
                              <div key={i} className="flex items-start gap-2 p-2 rounded bg-yellow-50 dark:bg-yellow-950/30">
                                <Shield className="h-4 w-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                                <p className="text-sm">{a}</p>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Mix de Marketing (4Ps) */}
              {analise.mix_marketing && (
                <Card>
                  <CardHeader>
                    <CardTitle>Mix de Marketing (4Ps)</CardTitle>
                    <CardDescription>Estratégias de produto, preço, praça e promoção</CardDescription>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Card className="bg-purple-50/50 dark:bg-purple-950/20 border-purple-200 dark:border-purple-800">
                      <CardHeader>
                        <CardTitle className="text-base text-purple-700 dark:text-purple-400">
                          📦 Produto
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm leading-relaxed">{analise.mix_marketing.produto}</p>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-green-50/50 dark:bg-green-950/20 border-green-200 dark:border-green-800">
                      <CardHeader>
                        <CardTitle className="text-base text-green-700 dark:text-green-400">
                          💰 Preço
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm leading-relaxed">{analise.mix_marketing.preco}</p>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
                      <CardHeader>
                        <CardTitle className="text-base text-blue-700 dark:text-blue-400">
                          📍 Praça
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm leading-relaxed">{analise.mix_marketing.praca}</p>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-orange-50/50 dark:bg-orange-950/20 border-orange-200 dark:border-orange-800">
                      <CardHeader>
                        <CardTitle className="text-base text-orange-700 dark:text-orange-400">
                          📢 Promoção
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm leading-relaxed">{analise.mix_marketing.promocao}</p>
                      </CardContent>
                    </Card>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </>
      )}

      {/* Modal de Geração de Análise */}
      <Dialog open={showLoadingModal} onOpenChange={(open) => {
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
            <div className="space-y-2">
              <Progress value={progress} className="h-2" />
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>{Math.round(progress)}% concluído</span>
                <span>⏱️ ~{Math.max(5, Math.ceil((100 - progress) / 2))}s restantes</span>
              </div>
            </div>
            
            <Alert className="bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800">
              <Info className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-xs text-blue-900 dark:text-blue-100">
                Nossa IA está analisando todos os dados para criar um plano completo e personalizado para seu negócio.
              </AlertDescription>
            </Alert>
            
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

      <InsufficientCreditsDialog
        open={showCreditModal}
        onOpenChange={setShowCreditModal}
        creditType={insufficientCreditType}
      />
    </div>
  );
}
