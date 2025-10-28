import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2, Upload, Star, Download, CheckCircle, AlertCircle, XCircle, Trash2, Instagram, TrendingUp, Users, Image as ImageIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { formatAvaliacaoInstagramForPDF } from "@/lib/pdfExport";

interface ExtractedData {
  nome_usuario: string;
  num_seguidores: number;
  biografia_texto: string;
  tem_contato_visivel: boolean;
  tem_destaques: boolean;
  foto_perfil_avaliacao: string;
}

interface Scores {
  foto_perfil: number;
  nome_usuario: number;
  biografia: number;
  seguidores: number;
  destaques: number;
  contato: number;
  nota_geral: number;
}

export default function AvaliadorInstagram() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [extractedData, setExtractedData] = useState<ExtractedData | null>(null);
  const [scores, setScores] = useState<Scores | null>(null);
  const [historico, setHistorico] = useState<any[]>([]);
  const [perfilInstagram, setPerfilInstagram] = useState("");
  const [showLoadingModal, setShowLoadingModal] = useState(false);

  useEffect(() => {
    loadHistorico();
  }, [user]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const calculateScores = (data: ExtractedData): Scores => {
    const scores: Scores = {
      foto_perfil: data.foto_perfil_avaliacao === 'profissional' ? 5 : data.foto_perfil_avaliacao === 'casual' ? 3 : 1,
      nome_usuario: data.nome_usuario.length > 3 && !data.nome_usuario.includes('_') ? 5 : 3,
      biografia: data.biografia_texto && data.biografia_texto.length > 50 ? 5 : data.biografia_texto.length > 20 ? 3 : 1,
      seguidores: data.num_seguidores > 10000 ? 5 : data.num_seguidores > 1000 ? 4 : data.num_seguidores > 100 ? 3 : 2,
      destaques: data.tem_destaques ? 5 : 1,
      contato: data.tem_contato_visivel ? 5 : 1,
      nota_geral: 0,
    };

    const total = scores.foto_perfil + scores.nome_usuario + scores.biografia + scores.seguidores + scores.destaques + scores.contato;
    scores.nota_geral = Math.round((total / 30) * 10 * 10) / 10;

    return scores;
  };

  const loadHistorico = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('avaliacao_instagram')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setHistorico(data);
    }
  };

  const handleAnalyze = async () => {
    if (!imageFile || !user || !perfilInstagram) {
      toast({
        title: "Campos obrigatórios",
        description: "Adicione uma imagem e o @ do perfil.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    setShowLoadingModal(true);

    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Image = reader.result as string;

        const { data, error } = await supabase.functions.invoke('analisar-instagram', {
          body: { imageBase64: base64Image }
        });

        if (error) throw error;

        const extracted: ExtractedData = data.extracted;
        const calculatedScores = calculateScores(extracted);

        setExtractedData(extracted);
        setScores(calculatedScores);

        // Salvar no histórico
        await supabase.from('avaliacao_instagram').insert([{
          user_id: user.id,
          perfil_instagram: perfilInstagram,
          screenshot_url: base64Image,
          extracted_data: extracted as any,
          scores: calculatedScores as any,
        }]);

        toast({
          title: "Análise concluída!",
          description: "Seu perfil foi analisado com sucesso.",
        });
        loadHistorico();
      };

      reader.readAsDataURL(imageFile);
    } catch (error: any) {
      toast({
        title: "Erro ao analisar",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setShowLoadingModal(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir esta avaliação?")) return;

    const { error } = await supabase
      .from('avaliacao_instagram')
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
        title: "Avaliação excluída",
        description: "A avaliação foi removida com sucesso.",
      });
      loadHistorico();
    }
  };

  const getStatusColor = (score: number) => {
    if (score >= 4) return "text-green-600";
    if (score >= 3) return "text-yellow-600";
    return "text-red-600";
  };

  const getStatusIcon = (score: number) => {
    if (score >= 4) return <CheckCircle className="h-5 w-5 text-green-600" />;
    if (score >= 3) return <AlertCircle className="h-5 w-5 text-yellow-600" />;
    return <XCircle className="h-5 w-5 text-red-600" />;
  };

  const getNotaStatus = (nota: number) => {
    if (nota >= 8) return { text: "Excelente", color: "text-green-600" };
    if (nota >= 6) return { text: "Bom", color: "text-blue-600" };
    if (nota >= 4) return { text: "Regular", color: "text-yellow-600" };
    return { text: "Precisa Melhorar", color: "text-red-600" };
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          <Instagram className="h-8 w-8 text-pink-600" />
          Avaliador de Instagram
        </h1>
        <p className="text-muted-foreground">
          Análise automatizada completa do seu perfil com sugestões práticas
        </p>
      </div>

      {/* Upload Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ImageIcon className="h-5 w-5" />
            Nova Análise
          </CardTitle>
          <CardDescription>
            Faça upload de uma captura de tela do perfil do Instagram para análise
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="perfil">Perfil do Instagram</Label>
              <Input
                id="perfil"
                placeholder="@seuperfil"
                value={perfilInstagram}
                onChange={(e) => setPerfilInstagram(e.target.value)}
              />
            </div>
          </div>

          <div className="border-2 border-dashed rounded-lg p-8 text-center transition-colors hover:border-primary/50">
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
              id="image-upload"
            />
            <label htmlFor="image-upload" className="cursor-pointer block">
              {imagePreview ? (
                <div className="space-y-4">
                  <img 
                    src={imagePreview} 
                    alt="Preview" 
                    className="max-h-80 mx-auto rounded-lg shadow-md" 
                  />
                  <p className="text-sm text-muted-foreground">
                    Clique para alterar a imagem
                  </p>
                </div>
              ) : (
                <div className="space-y-4 py-8">
                  <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                    <Upload className="h-8 w-8 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium">Clique para fazer upload</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      PNG, JPG ou JPEG (máx. 10MB)
                    </p>
                  </div>
                </div>
              )}
            </label>
          </div>

          <Button 
            onClick={handleAnalyze} 
            disabled={!imageFile || loading || !perfilInstagram} 
            className="w-full"
            size="lg"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Analisando...
              </>
            ) : (
              <>
                <TrendingUp className="mr-2 h-5 w-5" />
                Analisar Perfil com IA
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Results Section */}
      {scores && extractedData && (
        <>
          {/* Score Card */}
          <Card className="border-2 border-primary/20 shadow-lg">
            <CardContent className="pt-8">
              <div className="text-center space-y-6">
                <div className="space-y-2">
                  <div className="text-7xl font-bold bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent">
                    {scores.nota_geral}
                  </div>
                  <Badge 
                    variant="outline" 
                    className={`text-lg px-4 py-1 ${getNotaStatus(scores.nota_geral).color}`}
                  >
                    {getNotaStatus(scores.nota_geral).text}
                  </Badge>
                </div>
                
                <Progress value={scores.nota_geral * 10} className="h-2" />
                
                <div className="flex items-center justify-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Instagram className="h-4 w-4" />
                    @{extractedData.nome_usuario}
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="h-4 w-4" />
                    {extractedData.num_seguidores.toLocaleString()} seguidores
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Detailed Analysis */}
          <Card>
            <CardHeader>
              <CardTitle>Análise Detalhada</CardTitle>
              <CardDescription>
                Pontuação por critério avaliado
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                {/* Foto de Perfil */}
                <div className="p-4 rounded-lg border bg-card hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(scores.foto_perfil)}
                      <h4 className="font-semibold">Foto de Perfil</h4>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className={`text-lg font-bold ${getStatusColor(scores.foto_perfil)}`}>
                        {scores.foto_perfil}
                      </span>
                      <span className="text-sm text-muted-foreground">/5</span>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {extractedData.foto_perfil_avaliacao}
                  </p>
                </div>

                {/* Nome de Usuário */}
                <div className="p-4 rounded-lg border bg-card hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(scores.nome_usuario)}
                      <h4 className="font-semibold">Nome de Usuário</h4>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className={`text-lg font-bold ${getStatusColor(scores.nome_usuario)}`}>
                        {scores.nome_usuario}
                      </span>
                      <span className="text-sm text-muted-foreground">/5</span>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    @{extractedData.nome_usuario}
                  </p>
                </div>

                {/* Biografia */}
                <div className="p-4 rounded-lg border bg-card hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(scores.biografia)}
                      <h4 className="font-semibold">Biografia</h4>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className={`text-lg font-bold ${getStatusColor(scores.biografia)}`}>
                        {scores.biografia}
                      </span>
                      <span className="text-sm text-muted-foreground">/5</span>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {extractedData.biografia_texto || "Sem biografia"}
                  </p>
                </div>

                {/* Seguidores */}
                <div className="p-4 rounded-lg border bg-card hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(scores.seguidores)}
                      <h4 className="font-semibold">Seguidores</h4>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className={`text-lg font-bold ${getStatusColor(scores.seguidores)}`}>
                        {scores.seguidores}
                      </span>
                      <span className="text-sm text-muted-foreground">/5</span>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {extractedData.num_seguidores.toLocaleString()} seguidores
                  </p>
                </div>

                {/* Destaques */}
                <div className="p-4 rounded-lg border bg-card hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(scores.destaques)}
                      <h4 className="font-semibold">Destaques</h4>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className={`text-lg font-bold ${getStatusColor(scores.destaques)}`}>
                        {scores.destaques}
                      </span>
                      <span className="text-sm text-muted-foreground">/5</span>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {extractedData.tem_destaques ? "Possui destaques" : "Sem destaques"}
                  </p>
                </div>

                {/* Contato */}
                <div className="p-4 rounded-lg border bg-card hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(scores.contato)}
                      <h4 className="font-semibold">Contato na Bio</h4>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className={`text-lg font-bold ${getStatusColor(scores.contato)}`}>
                        {scores.contato}
                      </span>
                      <span className="text-sm text-muted-foreground">/5</span>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {extractedData.tem_contato_visivel ? "Contato visível" : "Sem contato visível"}
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <Button 
                  className="w-full" 
                  onClick={() => extractedData && formatAvaliacaoInstagramForPDF(perfilInstagram, extractedData, scores!)}
                >
                  <Download className="mr-2 h-4 w-4" />
                  Exportar Análise em PDF
                </Button>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* History Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Star className="h-5 w-5" />
            Histórico de Avaliações
          </CardTitle>
          <CardDescription>
            Suas avaliações anteriores salvas
          </CardDescription>
        </CardHeader>
        <CardContent>
          {historico.length === 0 ? (
            <div className="text-center py-12">
              <Instagram className="h-12 w-12 mx-auto text-muted-foreground/40 mb-4" />
              <p className="text-muted-foreground">
                Nenhuma avaliação salva ainda
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Faça sua primeira análise para começar
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {historico.map((av) => (
                <Card key={av.id} className="overflow-hidden hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <Instagram className="h-4 w-4 text-pink-600" />
                          <h4 className="font-semibold">@{av.perfil_instagram}</h4>
                        </div>
                        <Badge 
                          variant="outline"
                          className={getNotaStatus(av.scores.nota_geral).color}
                        >
                          {av.scores.nota_geral}
                        </Badge>
                      </div>
                      
                      <div className="text-xs text-muted-foreground">
                        {new Date(av.created_at).toLocaleDateString('pt-BR', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </div>

                      <div className="flex gap-2">
                        <Button 
                          size="sm" 
                          variant="outline"
                          className="flex-1"
                          onClick={() => formatAvaliacaoInstagramForPDF(av.perfil_instagram, av.extracted_data, av.scores)}
                        >
                          <Download className="h-3 w-3" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="destructive" 
                          onClick={() => handleDelete(av.id)}
                        >
                          <Trash2 className="h-3 w-3" />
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

      {/* Loading Modal */}
      <Dialog open={showLoadingModal} onOpenChange={setShowLoadingModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              Analisando seu perfil
            </DialogTitle>
            <DialogDescription>
              Nossa IA está avaliando todos os aspectos do seu perfil do Instagram
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Instagram className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium">Processando imagem...</p>
                <p className="text-xs text-muted-foreground">
                  Extraindo informações do perfil
                </p>
              </div>
            </div>
            <Progress value={50} className="h-2" />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
