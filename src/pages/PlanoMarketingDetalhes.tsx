import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { 
  ArrowLeft, 
  Download, 
  Edit, 
  Copy, 
  Trash2, 
  RefreshCw,
  Target,
  Users,
  TrendingUp,
  Lightbulb,
  Info,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Star,
  AlertTriangle,
  Shield,
  Loader2
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatPlanoMarketingForPDF } from "@/lib/pdfExport";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";

export default function PlanoMarketingDetalhes() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [plano, setPlano] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [selectedPersona, setSelectedPersona] = useState<any>(null);
  const [showPersonaDialog, setShowPersonaDialog] = useState(false);

  useEffect(() => {
    if (id && user) {
      loadPlanoDetalhes();
    }
  }, [id, user]);

  const loadPlanoDetalhes = async () => {
    try {
      const { data, error } = await supabase
        .from('plano_marketing')
        .select('*')
        .eq('id', id)
        .eq('user_id', user?.id)
        .single();

      if (error) throw error;
      setPlano(data);
    } catch (error: any) {
      toast({
        title: "Erro ao carregar plano",
        description: error.message,
        variant: "destructive",
      });
      navigate('/plano-marketing');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const { error } = await supabase
        .from('plano_marketing')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Plano excluído",
        description: "O plano de marketing foi removido com sucesso.",
      });
      navigate('/plano-marketing');
    } catch (error: any) {
      toast({
        title: "Erro ao excluir",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
      setShowDeleteDialog(false);
    }
  };

  const handleDuplicate = () => {
    if (!plano) return;
    
    // Navegar para criar novo plano com os dados preenchidos
    localStorage.setItem('draft_plano_marketing', JSON.stringify({
      nome_empresa: `${plano.nome_empresa} (Cópia)`,
      tipo_negocio: plano.tipo_negocio,
      regiao_atendimento: plano.regiao_atendimento,
      endereco_completo: plano.endereco_completo,
      bairro: plano.bairro,
      cidade: plano.cidade,
      estado: plano.estado,
      alcance_negocio: plano.alcance_negocio,
      porte_empresa: plano.porte_empresa,
      descricao_negocio: plano.descricao_negocio,
    }));
    
    navigate('/plano-marketing');
    toast({
      title: "Plano duplicado",
      description: "Os dados foram copiados para um novo plano. Você pode gerar uma nova análise.",
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!plano) {
    return null;
  }

  const analise = plano.analise_gerada;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Breadcrumb e Ações */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/plano-marketing')}
            className="mb-2"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar para Histórico
          </Button>
          <h1 className="text-3xl font-bold">{plano.nome_empresa}</h1>
          <p className="text-muted-foreground">
            {plano.tipo_negocio} • {plano.cidade}, {plano.estado}
          </p>
        </div>
        
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleDuplicate}>
            <Copy className="h-4 w-4 mr-2" />
            Duplicar
          </Button>
          {analise && (
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => formatPlanoMarketingForPDF(plano.nome_empresa, plano, analise)}
            >
              <Download className="h-4 w-4 mr-2" />
              Exportar PDF
            </Button>
          )}
          <Button 
            variant="destructive" 
            size="sm" 
            onClick={() => setShowDeleteDialog(true)}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Excluir
          </Button>
        </div>
      </div>

      {/* Informações Básicas */}
      <Card>
        <CardHeader>
          <CardTitle>Informações da Empresa</CardTitle>
          <CardDescription>
            Criado em {new Date(plano.created_at).toLocaleDateString('pt-BR')}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm font-semibold text-muted-foreground">Nome</p>
            <p>{plano.nome_empresa}</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-muted-foreground">Tipo de Negócio</p>
            <p>{plano.tipo_negocio}</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-muted-foreground">Porte</p>
            <p>{plano.porte_empresa}</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-muted-foreground">Localização</p>
            <p>{plano.cidade}, {plano.estado}</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-muted-foreground">Bairro</p>
            <p>{plano.bairro}</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-muted-foreground">Região de Atendimento</p>
            <p>{plano.regiao_atendimento}</p>
          </div>
          <div className="md:col-span-2">
            <p className="text-sm font-semibold text-muted-foreground">Endereço</p>
            <p>{plano.endereco_completo}</p>
          </div>
          <div className="md:col-span-2">
            <p className="text-sm font-semibold text-muted-foreground">Alcance do Negócio</p>
            <p>{plano.alcance_negocio}</p>
          </div>
          <div className="md:col-span-2">
            <p className="text-sm font-semibold text-muted-foreground">Descrição</p>
            <p className="text-sm">{plano.descricao_negocio}</p>
          </div>
        </CardContent>
      </Card>

      {!analise && (
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            Este plano não possui análise de IA gerada. Você pode duplicá-lo e gerar uma nova análise.
          </AlertDescription>
        </Alert>
      )}

      {/* Análise Gerada */}
      {analise && (
        <>
          {/* Resumo Executivo */}
          <Card className="border-l-4 border-l-primary">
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

          {/* Buyer Personas */}
          <Card>
            <CardHeader>
              <CardTitle>Buyer Personas</CardTitle>
              <CardDescription>Perfis essenciais do seu público-alvo</CardDescription>
            </CardHeader>
            <CardContent className="p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {analise.buyer_personas?.map((persona: any, idx: number) => (
                  <Card 
                    key={idx} 
                    className="relative overflow-hidden border hover:border-primary/50 transition-all duration-200 hover:shadow-md cursor-pointer group"
                    onClick={() => {
                      setSelectedPersona(persona);
                      setShowPersonaDialog(true);
                    }}
                  >
                    <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-primary/5 to-primary/10 rounded-bl-full" />
                    
                    <CardHeader className="p-4 pb-2 space-y-0">
                      <div className="flex items-start gap-3">
                        <Avatar className="h-12 w-12 flex-shrink-0">
                          <AvatarFallback className="bg-gradient-to-br from-primary to-primary/80 text-primary-foreground text-lg font-bold">
                            {persona.nome.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <CardTitle className="text-base leading-tight mb-1 truncate group-hover:text-primary transition-colors">
                            {persona.nome}
                          </CardTitle>
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Badge variant="secondary" className="px-1.5 py-0 h-5 text-xs font-normal">
                              {persona.idade}
                            </Badge>
                            <span className="truncate">{persona.ocupacao}</span>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    
                    <CardContent className="p-4 pt-3 space-y-3">
                      {/* Perfil resumido */}
                      {persona.caracteristicas && persona.caracteristicas.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1.5">
                            <div className="w-1 h-4 bg-primary/60 rounded-full" />
                            <span className="font-medium text-xs text-foreground/90">Perfil</span>
                          </div>
                          <p className="text-xs leading-relaxed text-muted-foreground pl-3 line-clamp-2">
                            {persona.caracteristicas.slice(0, 2).join('. ')}.
                          </p>
                        </div>
                      )}
                      
                      {/* Necessidade principal */}
                      {persona.dores && persona.dores.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1.5">
                            <div className="w-1 h-4 bg-destructive/60 rounded-full" />
                            <span className="font-medium text-xs text-foreground/90">Necessidade</span>
                          </div>
                          <p className="text-xs leading-relaxed text-muted-foreground pl-3 line-clamp-2">
                            {persona.dores[0]}
                          </p>
                        </div>
                      )}
                      
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="w-full mt-2 h-8 text-xs group-hover:bg-primary/10"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedPersona(persona);
                          setShowPersonaDialog(true);
                        }}
                      >
                        Ver todos os detalhes
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Matriz SWOT */}
          {analise.matriz_swot && (
            <Card>
              <CardHeader>
                <CardTitle>Matriz SWOT</CardTitle>
                <CardDescription>Análise estratégica do negócio</CardDescription>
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
                    <p className="text-sm">{analise.mix_marketing.produto}</p>
                  </CardContent>
                </Card>
                
                <Card className="bg-green-50/50 dark:bg-green-950/20 border-green-200 dark:border-green-800">
                  <CardHeader>
                    <CardTitle className="text-base text-green-700 dark:text-green-400">
                      💰 Preço
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm">{analise.mix_marketing.preco}</p>
                  </CardContent>
                </Card>
                
                <Card className="bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
                  <CardHeader>
                    <CardTitle className="text-base text-blue-700 dark:text-blue-400">
                      📍 Praça
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm">{analise.mix_marketing.praca}</p>
                  </CardContent>
                </Card>
                
                <Card className="bg-orange-50/50 dark:bg-orange-950/20 border-orange-200 dark:border-orange-800">
                  <CardHeader>
                    <CardTitle className="text-base text-orange-700 dark:text-orange-400">
                      📢 Promoção
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm">{analise.mix_marketing.promocao}</p>
                  </CardContent>
                </Card>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Dialog de Detalhes da Persona */}
      <Dialog open={showPersonaDialog} onOpenChange={setShowPersonaDialog}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          {selectedPersona && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-4 mb-2">
                  <Avatar className="h-16 w-16">
                    <AvatarFallback className="bg-gradient-to-br from-primary to-primary/80 text-primary-foreground text-2xl font-bold">
                      {selectedPersona.nome.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <DialogTitle className="text-2xl">{selectedPersona.nome}</DialogTitle>
                    <DialogDescription className="text-base mt-1">
                      {selectedPersona.idade} • {selectedPersona.ocupacao}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="space-y-6 mt-4">
                {/* Características */}
                {selectedPersona.caracteristicas && selectedPersona.caracteristicas.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <div className="w-1 h-6 bg-primary rounded-full" />
                      <h3 className="font-semibold text-lg">Características</h3>
                    </div>
                    <div className="grid gap-2 pl-4">
                      {selectedPersona.caracteristicas.map((caract: string, idx: number) => (
                        <div key={idx} className="flex items-start gap-2 p-3 rounded-lg bg-muted/50">
                          <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                          <p className="text-sm leading-relaxed">{caract}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <Separator />

                {/* Dores e Necessidades */}
                {selectedPersona.dores && selectedPersona.dores.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <div className="w-1 h-6 bg-destructive rounded-full" />
                      <h3 className="font-semibold text-lg">Dores e Necessidades</h3>
                    </div>
                    <div className="grid gap-2 pl-4">
                      {selectedPersona.dores.map((dor: string, idx: number) => (
                        <div key={idx} className="flex items-start gap-2 p-3 rounded-lg bg-destructive/5">
                          <AlertCircle className="h-4 w-4 text-destructive mt-0.5 flex-shrink-0" />
                          <p className="text-sm leading-relaxed">{dor}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <Separator />

                {/* Objetivos */}
                {selectedPersona.objetivos && selectedPersona.objetivos.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <div className="w-1 h-6 bg-blue-500 rounded-full" />
                      <h3 className="font-semibold text-lg">Objetivos</h3>
                    </div>
                    <div className="grid gap-2 pl-4">
                      {selectedPersona.objetivos.map((obj: string, idx: number) => (
                        <div key={idx} className="flex items-start gap-2 p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30">
                          <Target className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                          <p className="text-sm leading-relaxed">{obj}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <Separator />

                {/* Canais Preferidos */}
                {selectedPersona.canais_preferidos && selectedPersona.canais_preferidos.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <div className="w-1 h-6 bg-green-500 rounded-full" />
                      <h3 className="font-semibold text-lg">Canais Preferidos</h3>
                    </div>
                    <div className="flex flex-wrap gap-2 pl-4">
                      {selectedPersona.canais_preferidos.map((canal: string, idx: number) => (
                        <Badge key={idx} variant="secondary" className="px-3 py-1.5">
                          {canal}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Como Alcançar */}
                {selectedPersona.como_alcancar && (
                  <>
                    <Separator />
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <div className="w-1 h-6 bg-purple-500 rounded-full" />
                        <h3 className="font-semibold text-lg">Como Alcançar</h3>
                      </div>
                      <div className="p-4 rounded-lg bg-purple-50 dark:bg-purple-950/30 pl-4">
                        <p className="text-sm leading-relaxed">{selectedPersona.como_alcancar}</p>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog de Confirmação de Exclusão */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Tem certeza?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O plano de marketing "{plano.nome_empresa}" será permanentemente excluído.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Excluindo...
                </>
              ) : (
                'Excluir'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
