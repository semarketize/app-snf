import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Upload, Star, Download, CheckCircle, AlertCircle, XCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Progress } from "@/components/ui/progress";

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

  const handleAnalyze = async () => {
    if (!imageFile || !user) return;

    setLoading(true);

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

        toast({
          title: "Análise concluída!",
          description: "Seu perfil foi analisado com sucesso.",
        });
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
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold">Avaliador de Instagram</h1>
        <p className="text-muted-foreground">Análise automatizada completa do seu perfil com sugestões práticas</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Upload do Screenshot</CardTitle>
          <CardDescription>Faça upload de uma captura de tela do perfil do Instagram</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 text-center">
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
              id="image-upload"
            />
            <label htmlFor="image-upload" className="cursor-pointer">
              {imagePreview ? (
                <img src={imagePreview} alt="Preview" className="max-h-64 mx-auto rounded-lg" />
              ) : (
                <div className="space-y-2">
                  <Upload className="h-12 w-12 mx-auto text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">Clique para fazer upload da imagem</p>
                </div>
              )}
            </label>
          </div>

          <Button 
            onClick={handleAnalyze} 
            disabled={!imageFile || loading} 
            className="w-full"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Analisando...
              </>
            ) : (
              <>
                <Star className="mr-2 h-4 w-4" />
                Analisar Perfil Agora
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {scores && extractedData && (
        <>
          <Card className="bg-gradient-to-br from-primary/10 to-primary/5">
            <CardHeader>
              <CardTitle className="text-center">Nota Geral do Perfil</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center space-y-4">
                <div className="text-6xl font-bold text-primary">{scores.nota_geral}</div>
                <div className={`text-xl font-semibold ${getNotaStatus(scores.nota_geral).color}`}>
                  {getNotaStatus(scores.nota_geral).text}
                </div>
                <Progress value={scores.nota_geral * 10} className="h-3" />
                <p className="text-sm text-muted-foreground">
                  Perfil: @{extractedData.nome_usuario} | {extractedData.num_seguidores.toLocaleString()} seguidores
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Análise Detalhada por Critério</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-start gap-3 p-3 rounded-lg border">
                  {getStatusIcon(scores.foto_perfil)}
                  <div className="flex-1">
                    <div className="flex justify-between items-center">
                      <h4 className="font-semibold">Foto de Perfil</h4>
                      <span className={`font-bold ${getStatusColor(scores.foto_perfil)}`}>
                        {scores.foto_perfil}/5 <Star className="inline h-4 w-4" />
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      Avaliação: {extractedData.foto_perfil_avaliacao}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-lg border">
                  {getStatusIcon(scores.nome_usuario)}
                  <div className="flex-1">
                    <div className="flex justify-between items-center">
                      <h4 className="font-semibold">Nome de Usuário</h4>
                      <span className={`font-bold ${getStatusColor(scores.nome_usuario)}`}>
                        {scores.nome_usuario}/5 <Star className="inline h-4 w-4" />
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      @{extractedData.nome_usuario}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-lg border">
                  {getStatusIcon(scores.biografia)}
                  <div className="flex-1">
                    <div className="flex justify-between items-center">
                      <h4 className="font-semibold">Biografia</h4>
                      <span className={`font-bold ${getStatusColor(scores.biografia)}`}>
                        {scores.biografia}/5 <Star className="inline h-4 w-4" />
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {extractedData.biografia_texto || "Sem biografia"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-lg border">
                  {getStatusIcon(scores.seguidores)}
                  <div className="flex-1">
                    <div className="flex justify-between items-center">
                      <h4 className="font-semibold">Número de Seguidores</h4>
                      <span className={`font-bold ${getStatusColor(scores.seguidores)}`}>
                        {scores.seguidores}/5 <Star className="inline h-4 w-4" />
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {extractedData.num_seguidores.toLocaleString()} seguidores
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-lg border">
                  {getStatusIcon(scores.destaques)}
                  <div className="flex-1">
                    <div className="flex justify-between items-center">
                      <h4 className="font-semibold">Destaques</h4>
                      <span className={`font-bold ${getStatusColor(scores.destaques)}`}>
                        {scores.destaques}/5 <Star className="inline h-4 w-4" />
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {extractedData.tem_destaques ? "Possui destaques" : "Sem destaques"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-lg border">
                  {getStatusIcon(scores.contato)}
                  <div className="flex-1">
                    <div className="flex justify-between items-center">
                      <h4 className="font-semibold">Contato na Bio</h4>
                      <span className={`font-bold ${getStatusColor(scores.contato)}`}>
                        {scores.contato}/5 <Star className="inline h-4 w-4" />
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {extractedData.tem_contato_visivel ? "Contato visível" : "Sem contato visível"}
                    </p>
                  </div>
                </div>
              </div>

              <Button className="w-full" variant="outline">
                <Download className="mr-2 h-4 w-4" />
                Exportar Análise em PDF
              </Button>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
