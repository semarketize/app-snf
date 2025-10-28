import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Sparkles, Download, Edit, Save, X, FileText, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { exportToPDF, formatPlanoMarketingForPDF } from "@/lib/pdfExport";
import { fetchWithRetry, withTimeout } from "@/lib/supabaseHelpers";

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
  const [editMode, setEditMode] = useState(false);
  const [planosSalvos, setPlanosSalvos] = useState<any[]>([]);
  const [currentPlanoId, setCurrentPlanoId] = useState<string | null>(null);
  const [loadingPlanos, setLoadingPlanos] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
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
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);

    try {
      const result = await fetchWithRetry(async () => {
        return await withTimeout(
          supabase.functions.invoke('gerar-plano-marketing', {
            body: { dados: formData }
          }),
          30000
        );
      });

      if (result.error) throw result.error;

      setAnalise(result.data.analise);
      toast({
        title: "Análise gerada!",
        description: "Seu plano de marketing foi criado com sucesso.",
      });
    } catch (error: any) {
      const message = error.message || "Erro ao gerar análise";
      setErrorMessage(message);
      toast({
        title: "Erro ao gerar análise",
        description: message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user || !analise) return;

    try {
      const { error } = await supabase.from('plano_marketing').insert([{
        user_id: user.id,
        nome_empresa: formData.nome_empresa,
        tipo_negocio: formData.tipo_negocio,
        regiao_atendimento: formData.regiao_atendimento,
        endereco_completo: formData.endereco_completo,
        bairro: formData.bairro,
        cidade: formData.cidade,
        estado: formData.estado,
        alcance_negocio: formData.alcance_negocio,
        porte_empresa: formData.porte_empresa as any,
        descricao_negocio: formData.descricao_negocio,
        analise_gerada: analise,
      }]);

      if (error) throw error;

      toast({
        title: "Plano salvo!",
        description: "Seu plano de marketing foi salvo com sucesso.",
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

            <Button type="submit" disabled={loading} className="w-full">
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
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
    </div>
  );
}
