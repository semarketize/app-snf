import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Target, Instagram, Video, BarChart3, GraduationCap, DollarSign, Users, Eye, Filter, Calendar as CalendarIcon, ExternalLink } from "lucide-react";
import { GamificationWidget } from "@/components/GamificationWidget";
import { ChatAssistant } from "@/components/ChatAssistant";
import { supabase } from "@/integrations/supabase/client";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Link } from "react-router-dom";
import { format, subDays, startOfDay, endOfDay } from "date-fns";
import { pt } from "date-fns/locale";
export default function Dashboard() {
  const { user } = useAuth();
  const [kpis, setKpis] = useState({
    totalInvestido: 0,
    totalSeguidores: 0,
    totalVisitas: 0,
    custoSeguidor: 0,
    custoVisita: 0
  });
  
  // Estados dos filtros
  const [campanhas, setCampanhas] = useState<any[]>([]);
  const [campanhaFiltro, setCampanhaFiltro] = useState('todas');
  const [dataInicio, setDataInicio] = useState<Date>(subDays(new Date(), 30));
  const [dataFim, setDataFim] = useState<Date>(new Date());
  const [tempDataInicio, setTempDataInicio] = useState<Date>(subDays(new Date(), 30));
  const [tempDataFim, setTempDataFim] = useState<Date>(new Date());
  const [periodoAtivo, setPeriodoAtivo] = useState('30');
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

  useEffect(() => {
    loadCampanhas();
  }, [user]);

  useEffect(() => {
    loadKPIs();
  }, [user, campanhaFiltro, dataInicio, dataFim, campanhas]);

  const loadCampanhas = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('fanometro')
      .select('*')
      .eq('user_id', user.id)
      .order('data_inicio', { ascending: false });
    if (data) {
      setCampanhas(data);
    }
  };

  const loadKPIs = async () => {
    if (!user || campanhas.length === 0) return;
    
    let campanhasFiltradas = campanhas;
    
    // Filtro por campanha específica
    if (campanhaFiltro !== 'todas') {
      campanhasFiltradas = campanhas.filter(c => c.id === campanhaFiltro);
    }
    
    // Filtro por período
    campanhasFiltradas = campanhasFiltradas.filter(camp => {
      const campData = new Date(camp.data_inicio);
      return campData >= startOfDay(dataInicio) && campData <= endOfDay(dataFim);
    });
    
    const totalInvestido = campanhasFiltradas.reduce((acc, camp) => acc + (camp.investimento || 0), 0);
    const totalSeguidores = campanhasFiltradas.reduce((acc, camp) => acc + ((camp.seguidores_depois || 0) - (camp.seguidores_antes || 0)), 0);
    const totalVisitas = campanhasFiltradas.reduce((acc, camp) => acc + ((camp.visitas_perfil_depois || 0) - (camp.visitas_perfil_antes || 0)), 0);
    
    setKpis({
      totalInvestido,
      totalSeguidores,
      totalVisitas,
      custoSeguidor: totalSeguidores > 0 ? totalInvestido / totalSeguidores : 0,
      custoVisita: totalVisitas > 0 ? totalInvestido / totalVisitas : 0
    });
  };

  const aplicarPeriodoRapido = (dias: number) => {
    const novaDataInicio = subDays(new Date(), dias);
    setTempDataInicio(novaDataInicio);
    setTempDataFim(new Date());
    setPeriodoAtivo(dias.toString());
  };

  const aplicarPeriodoMaximo = () => {
    if (campanhas.length === 0) return;
    const datasMaisAntigas = campanhas.map(c => new Date(c.data_inicio));
    const dataMaisAntiga = new Date(Math.min(...datasMaisAntigas.map(d => d.getTime())));
    setTempDataInicio(dataMaisAntiga);
    setTempDataFim(new Date());
    setPeriodoAtivo('maximo');
  };

  const aplicarFiltroData = () => {
    setDataInicio(tempDataInicio);
    setDataFim(tempDataFim);
    setIsDatePickerOpen(false);
  };

  const cancelarFiltroData = () => {
    setTempDataInicio(dataInicio);
    setTempDataFim(dataFim);
    setIsDatePickerOpen(false);
  };
  return <div className="pt-4 sm:pt-6 lg:pt-8 max-w-7xl mx-auto">
      <div className="xl:grid xl:grid-cols-[1fr_320px] xl:gap-8">
        {/* Main content */}
        <div className="space-y-6">
          {/* Welcome */}
          <div>
            <h1 className="font-bold text-5xl">Olá, {user?.user_metadata?.full_name || "Usuário"}! 👋</h1>
          </div>

          {/* Filtros */}
          <div className="flex flex-col sm:flex-row gap-3 mb-6 justify-between items-start sm:items-center">
            <div className="flex flex-col sm:flex-row gap-3">
              {/* Filtro de Campanha */}
              <Select value={campanhaFiltro} onValueChange={setCampanhaFiltro}>
                <SelectTrigger className="w-full sm:w-64">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Todas as campanhas</SelectItem>
                  {campanhas.map((camp) => (
                    <SelectItem key={camp.id} value={camp.id}>
                      {camp.nome_campanha || `Campanha ${camp.id.slice(0, 8)}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Filtro de Período */}
              <Popover open={isDatePickerOpen} onOpenChange={setIsDatePickerOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full sm:w-auto">
                    <CalendarIcon className="w-4 h-4 mr-2" />
                    {format(dataInicio, "dd/MM/yyyy", { locale: pt })} até {format(dataFim, "dd/MM/yyyy", { locale: pt })}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-4" align="start">
                  <div className="space-y-4">
                    {/* Campos de Data */}
                    <div className="flex items-center gap-2">
                      <Input
                        value={format(tempDataInicio, "dd/MM/yyyy", { locale: pt })}
                        readOnly
                        className="w-32"
                      />
                      <span className="text-sm text-muted-foreground">até</span>
                      <Input
                        value={format(tempDataFim, "dd/MM/yyyy", { locale: pt })}
                        readOnly
                        className="w-32"
                      />
                    </div>

                    {/* Calendário */}
                    <Calendar
                      mode="range"
                      selected={{ from: tempDataInicio, to: tempDataFim }}
                      onSelect={(range) => {
                        if (range?.from) setTempDataInicio(range.from);
                        if (range?.to) setTempDataFim(range.to);
                        setPeriodoAtivo('custom');
                      }}
                      locale={pt}
                      numberOfMonths={1}
                      className="pointer-events-auto"
                    />

                    {/* Períodos Rápidos */}
                    <div className="grid grid-cols-5 gap-2">
                      {[
                        { label: '1d', dias: 1 },
                        { label: '7d', dias: 7 },
                        { label: '15d', dias: 15 },
                        { label: '30d', dias: 30 },
                        { label: '45d', dias: 45 },
                        { label: '3m', dias: 90 },
                        { label: '6m', dias: 180 },
                        { label: '12m', dias: 365 },
                        { label: '18m', dias: 547 },
                        { label: '24m', dias: 730 }
                      ].map(({ label, dias }) => (
                        <Button
                          key={label}
                          size="sm"
                          variant="outline"
                          onClick={() => aplicarPeriodoRapido(dias)}
                          className={periodoAtivo === dias.toString() ? 'bg-[#2253dd] text-white border-[#2253dd] shadow-sm' : 'hover:bg-gray-50 hover:border-gray-300'}
                        >
                          {label}
                        </Button>
                      ))}
                    </div>

                    {/* Todo o Período */}
                    <Button
                      variant="outline"
                      className={`w-full ${periodoAtivo === 'maximo' ? 'bg-[#2253dd] text-white border-[#2253dd]' : ''}`}
                      onClick={aplicarPeriodoMaximo}
                    >
                      Todo o Período (Máximo)
                    </Button>

                    {/* Botões de Ação */}
                    <div className="flex gap-2">
                      <Button variant="outline" onClick={cancelarFiltroData} className="flex-1">
                        Cancelar
                      </Button>
                      <Button onClick={aplicarFiltroData} className="flex-1 bg-[#2253dd] hover:bg-blue-700">
                        Aplicar
                      </Button>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            </div>

            {/* Link Ver mais Detalhes */}
            <Link 
              to="/fanometro" 
              className="flex items-center gap-1.5 text-sm font-medium text-gray-400 hover:text-gray-600 transition-colors group"
            >
              Ver mais Detalhes
              <ExternalLink className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>

          {/* KPIs */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-3">
                  <DollarSign className="w-5 h-5 text-green-600" />
                  <span className="text-sm font-medium text-gray-600">Valor Investido</span>
                </div>
                <div className="text-3xl font-semibold text-gray-900">
                  R$ {kpis.totalInvestido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-3">
                  <Users className="w-5 h-5 text-blue-600" />
                  <span className="text-sm font-medium text-gray-600">Seguidores</span>
                </div>
                <div className="text-3xl font-semibold text-gray-900">
                  +{kpis.totalSeguidores.toLocaleString('pt-BR')}
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-3">
                  <Eye className="w-5 h-5 text-purple-600" />
                  <span className="text-sm font-medium text-gray-600">Visitas ao Perfil</span>
                </div>
                <div className="text-3xl font-semibold text-gray-900">
                  +{kpis.totalVisitas.toLocaleString('pt-BR')}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Access Tools */}
          <div>
            <h2 className="font-bold mb-4 text-3xl">🚀 Acesso Rápido</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="hover:shadow-md transition-shadow cursor-pointer group" onClick={() => window.location.href = "/plano-marketing"}>
                <CardHeader>
                  <div className="w-12 h-12 rounded-lg bg-gradient-primary flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                    <Target className="w-6 h-6 text-white" />
                  </div>
                  <CardTitle className="text-lg">Plano de Marketing</CardTitle>
                  <CardDescription>Análise completa de mercado e estratégias</CardDescription>
                </CardHeader>
              </Card>

              <Card className="hover:shadow-md transition-shadow cursor-pointer group" onClick={() => window.location.href = "/gerador-campanha"}>
                <CardHeader>
                  <div className="w-12 h-12 rounded-lg bg-gradient-primary flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                    <Video className="w-6 h-6 text-white" />
                  </div>
                  <CardTitle className="text-lg">Gerador de Campanha</CardTitle>
                  <CardDescription>Crie roteiros de vídeo com IA</CardDescription>
                </CardHeader>
              </Card>

              <Card className="hover:shadow-md transition-shadow cursor-pointer group" onClick={() => window.location.href = "/avaliador-instagram"}>
                <CardHeader>
                  <div className="w-12 h-12 rounded-lg bg-gradient-primary flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                    <Instagram className="w-6 h-6 text-white" />
                  </div>
                  <CardTitle className="text-lg">Avaliador de Instagram</CardTitle>
                  <CardDescription>Diagnóstico rápido do seu perfil</CardDescription>
                </CardHeader>
              </Card>

              <Card className="hover:shadow-md transition-shadow cursor-pointer group" onClick={() => window.location.href = "/fanometro"}>
                <CardHeader>
                  <div className="w-12 h-12 rounded-lg bg-gradient-primary flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                    <BarChart3 className="w-6 h-6 text-white" />
                  </div>
                  <CardTitle className="text-lg">Fãdômetro</CardTitle>
                  <CardDescription>Acompanhe suas campanhas</CardDescription>
                </CardHeader>
              </Card>
            </div>
          </div>

          {/* Portal de Aulas */}
          <Card className="bg-gradient-hero text-white overflow-hidden relative">
            <div className="absolute inset-0 bg-black/20" />
            <CardHeader className="relative z-10">
              <div className="flex items-center gap-2 mb-2">
                <GraduationCap className="w-8 h-8" />
                <CardTitle className="text-2xl">Acesse o Portal de Aulas</CardTitle>
              </div>
              <CardDescription className="text-white/90">
                Acesse todas as suas aulas, materiais complementares e acompanhe seu progresso de aprendizado em um só lugar.
              </CardDescription>
            </CardHeader>
            <CardContent className="relative z-10">
              <Button size="lg" variant="secondary" onClick={() => window.open("https://clube.semarketize.com", "_blank")}>
                Acessar Portal de Aulas
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Gamification Sidebar */}
        <div className="mt-6 xl:mt-0">
          <GamificationWidget />
        </div>
      </div>

      {/* Chat Assistant */}
      <ChatAssistant />
    </div>;
}