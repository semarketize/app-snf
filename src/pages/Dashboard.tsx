import { useEffect, useState, useMemo, memo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Target, Instagram, Video, BarChart3, GraduationCap, DollarSign, Users, Eye, Calendar as CalendarIcon, ExternalLink, ArrowRight, Shield } from "lucide-react";
import { motion } from "framer-motion";
import { GamificationWidget } from "@/components/GamificationWidget";
import { ChatAssistant } from "@/components/ChatAssistant";
import { supabase } from "@/integrations/supabase/client";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Link } from "react-router-dom";
import { format, subDays, startOfDay, endOfDay } from "date-fns";
import { pt } from "date-fns/locale";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import clubeBg from "@/assets/clube-bg.webp";
import CreditBalance from "@/components/CreditBalance";
export default function Dashboard() {
  const {
    user
  } = useAuth();
  const { isSuperAdmin } = useAdminAuth();
  const [kpis, setKpis] = useState({
    totalInvestido: 0,
    totalSeguidores: 0,
    totalVisitas: 0,
    custoSeguidor: 0,
    custoVisita: 0
  });

  // Estados dos filtros
  const [campanhas, setCampanhas] = useState<any[]>([]);
  const [dataInicio, setDataInicio] = useState<Date>(subDays(new Date(), 30));
  const [dataFim, setDataFim] = useState<Date>(new Date());
  const [tempDataInicio, setTempDataInicio] = useState<Date>(subDays(new Date(), 30));
  const [tempDataFim, setTempDataFim] = useState<Date>(new Date());
  const [periodoAtivo, setPeriodoAtivo] = useState('30');
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

  // Debounce dos filtros de data para evitar recálculos excessivos
  const debouncedDataInicio = useDebouncedValue(dataInicio, 500);
  const debouncedDataFim = useDebouncedValue(dataFim, 500);

  useEffect(() => {
    loadCampanhas();
  }, [user]);

  useEffect(() => {
    loadKPIs();
  }, [user, debouncedDataInicio, debouncedDataFim, campanhas]);
  const loadCampanhas = async () => {
    if (!user) return;
    const {
      data
    } = await supabase.from('fanometro').select('*').eq('user_id', user.id).order('data_inicio', {
      ascending: false
    });
    if (data) {
      setCampanhas(data);
    }
  };
  // Memoização dos cálculos de KPIs para evitar recálculos desnecessários
  const kpisCalculados = useMemo(() => {
    if (!user || campanhas.length === 0) {
      return {
        totalInvestido: 0,
        totalSeguidores: 0,
        totalVisitas: 0,
        custoSeguidor: 0,
        custoVisita: 0
      };
    }

    // Filtro por período usando valores debounced
    const campanhasFiltradas = campanhas.filter(camp => {
      const campData = new Date(camp.data_inicio);
      return campData >= startOfDay(debouncedDataInicio) && campData <= endOfDay(debouncedDataFim);
    });
    
    const totalInvestido = campanhasFiltradas.reduce((acc, camp) => acc + (camp.investimento || 0), 0);
    const totalSeguidores = campanhasFiltradas.reduce((acc, camp) => acc + ((camp.seguidores_depois || 0) - (camp.seguidores_antes || 0)), 0);
    const totalVisitas = campanhasFiltradas.reduce((acc, camp) => acc + ((camp.visitas_perfil_depois || 0) - (camp.visitas_perfil_antes || 0)), 0);
    
    return {
      totalInvestido,
      totalSeguidores,
      totalVisitas,
      custoSeguidor: totalSeguidores > 0 ? totalInvestido / totalSeguidores : 0,
      custoVisita: totalVisitas > 0 ? totalInvestido / totalVisitas : 0
    };
  }, [user, campanhas, debouncedDataInicio, debouncedDataFim]);

  const loadKPIs = async () => {
    setKpis(kpisCalculados);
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
  return <div className="w-full max-w-7xl mx-auto px-0 sm:px-4">
      {/* Super Admin Quick Access */}
      {isSuperAdmin && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4"
        >
          <Link to="/admin">
            <Card className="bg-gradient-to-r from-red-950 to-red-900 border-red-800 hover:from-red-900 hover:to-red-800 transition-all cursor-pointer group">
              <CardContent className="py-3 px-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-red-800/50">
                      <Shield className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="text-white font-medium">Painel Super Admin</p>
                      <p className="text-red-200 text-sm">Acesse o painel administrativo completo</p>
                    </div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-white group-hover:translate-x-1 transition-transform" />
                </div>
              </CardContent>
            </Card>
          </Link>
        </motion.div>
      )}

      {/* Welcome */}
      <div className="mb-4 sm:mb-6">
        <h1 className="font-bold text-3xl sm:text-4xl lg:text-5xl">Olá, {user?.user_metadata?.full_name || "Usuário"}! 👋</h1>
      </div>

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 mb-4 sm:mb-6">
        {/* Filtro de Período */}
        <Popover open={isDatePickerOpen} onOpenChange={setIsDatePickerOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" className="w-full sm:w-auto">
              <CalendarIcon className="w-4 h-4 mr-2" />
              {format(dataInicio, "dd/MM/yyyy", {
              locale: pt
            })} até {format(dataFim, "dd/MM/yyyy", {
              locale: pt
            })}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-4" align="start">
            <div className="space-y-4">
              {/* Campos de Data */}
              <div className="flex items-center gap-2">
                <Input value={format(tempDataInicio, "dd/MM/yyyy", {
                locale: pt
              })} readOnly className="w-32" />
                <span className="text-sm text-muted-foreground">até</span>
                <Input value={format(tempDataFim, "dd/MM/yyyy", {
                locale: pt
              })} readOnly className="w-32" />
              </div>

              {/* Calendário */}
              <Calendar mode="range" selected={{
              from: tempDataInicio,
              to: tempDataFim
            }} onSelect={range => {
              if (range?.from) setTempDataInicio(range.from);
              if (range?.to) setTempDataFim(range.to);
              setPeriodoAtivo('custom');
            }} locale={pt} numberOfMonths={1} className="pointer-events-auto" />

              {/* Períodos Rápidos */}
              <div className="grid grid-cols-5 gap-2">
                {[{
                label: '1d',
                dias: 1
              }, {
                label: '7d',
                dias: 7
              }, {
                label: '15d',
                dias: 15
              }, {
                label: '30d',
                dias: 30
              }, {
                label: '45d',
                dias: 45
              }, {
                label: '3m',
                dias: 90
              }, {
                label: '6m',
                dias: 180
              }, {
                label: '12m',
                dias: 365
              }, {
                label: '18m',
                dias: 547
              }, {
                label: '24m',
                dias: 730
              }].map(({
                label,
                dias
              }) => <Button key={label} size="sm" variant="outline" onClick={() => aplicarPeriodoRapido(dias)} className={periodoAtivo === dias.toString() ? 'bg-[#2253dd] text-white border-[#2253dd] shadow-sm' : 'hover:bg-gray-50 hover:border-gray-300'}>
                    {label}
                  </Button>)}
              </div>

              {/* Todo o Período */}
              <Button variant="outline" className={`w-full ${periodoAtivo === 'maximo' ? 'bg-[#2253dd] text-white border-[#2253dd]' : ''}`} onClick={aplicarPeriodoMaximo}>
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

      <div className="xl:grid xl:grid-cols-[1fr_320px] xl:gap-8">
        {/* Main content */}
        <div className="space-y-4 sm:space-y-6">
          {/* KPIs Header */}
          <div className="flex justify-end mb-2">
            <Link to="/fanometro" className="flex items-center gap-1.5 text-sm font-medium text-gray-400 hover:text-gray-600 transition-colors group">
              Ver mais Detalhes
              <ExternalLink className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>

          {/* KPIs */}
          <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-3">
                  <DollarSign className="w-5 h-5 text-green-600" />
                  <span className="text-sm font-medium text-gray-600">Valor Investido</span>
                </div>
                <div className="text-3xl font-semibold text-gray-900">
                  R$ {kpis.totalInvestido.toLocaleString('pt-BR', {
                  minimumFractionDigits: 2
                })}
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
            <h2 className="font-bold mb-3 sm:mb-4 text-xl sm:text-2xl">🚀 Acesso Rápido</h2>
            
            {/* Mobile Version - Vertical List */}
            <div className="flex flex-col gap-3 sm:hidden">
              {[{
              icon: Target,
              title: "Plano de Marketing",
              description: "Análise completa de mercado",
              link: "/plano-marketing",
              color: "text-blue-600"
            }, {
              icon: Video,
              title: "Gerador de Campanha",
              description: "Roteiros VSE personalizados",
              link: "/gerador-campanha",
              color: "text-red-600"
            }, {
              icon: Instagram,
              title: "Avaliador de Instagram",
              description: "Diagnóstico rápido do seu perfil",
              link: "/avaliador-instagram",
              color: "text-pink-600"
            }, {
              icon: BarChart3,
              title: "Fãdômetro",
              description: "Acompanhe seus resultados",
              link: "/fanometro",
              color: "text-purple-600"
            }].map((ferramenta, index) => <Card key={index} className="hover:bg-gray-50/80 hover:shadow-md transition-all duration-300 cursor-pointer group border-gray-200" onClick={() => window.location.href = ferramenta.link}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      <div className="p-2 rounded-lg bg-gray-100 group-hover:bg-gray-200 transition-colors duration-300">
                        <ferramenta.icon className={`w-5 h-5 ${ferramenta.color}`} />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-800 mb-0.5">{ferramenta.title}</h4>
                        <p className="text-sm text-gray-600">{ferramenta.description}</p>
                      </div>
                      <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-[#2253dd] group-hover:translate-x-1 transition-all duration-300" />
                    </div>
                  </CardContent>
                </Card>)}
            </div>

            {/* Desktop/Tablet Version - Grid */}
            <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {[{
              icon: Target,
              title: "Plano de Marketing",
              description: "Análise completa de mercado",
              link: "/plano-marketing",
              color: "text-blue-600",
              badge: "Estratégia"
            }, {
              icon: Video,
              title: "Gerador de Campanha",
              description: "Roteiros VSE personalizados",
              link: "/gerador-campanha",
              color: "text-red-600",
              badge: "Criação"
            }, {
              icon: Instagram,
              title: "Avaliador de Instagram",
              description: "Diagnóstico rápido do seu perfil",
              link: "/avaliador-instagram",
              color: "text-pink-600",
              badge: "Diagnóstico"
            }, {
              icon: BarChart3,
              title: "Fãdômetro",
              description: "Acompanhe seus resultados",
              link: "/fanometro",
              color: "text-purple-600",
              badge: "Analytics"
            }].map((ferramenta, index) => <motion.div key={index} initial={{
              opacity: 0,
              y: 20
            }} animate={{
              opacity: 1,
              y: 0
            }} transition={{
              delay: 0.1 + index * 0.08,
              duration: 0.4,
              ease: [0.4, 0, 0.2, 1]
            }} className="h-full card-tool-animated">
                  <a href={ferramenta.link} className="block h-full">
                    <Card className="bg-white border-gray-200 h-full hover:bg-gray-50/80 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 ease-out group">
                      <CardContent className="p-4">
                        <div className="flex flex-col gap-3">
                          <div className="flex items-center justify-between">
                            <div className="p-2 rounded-lg transition-transform duration-200 group-hover:scale-110">
                              <ferramenta.icon className={`w-6 h-6 ${ferramenta.color}`} />
                            </div>
                            <Badge variant="outline" className="text-xs transition-all duration-300 group-hover:bg-[#2253dd] group-hover:text-white group-hover:border-[#2253dd]">
                              {ferramenta.badge}
                            </Badge>
                          </div>
                          <div className="flex-1">
                            <h4 className="font-medium text-gray-800 group-hover:text-[#2253dd] transition-colors duration-300 mb-1">
                              {ferramenta.title}
                            </h4>
                            <p className="text-sm text-gray-600">{ferramenta.description}</p>
                          </div>
                          <div className="flex justify-end">
                            <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-[#2253dd] group-hover:translate-x-2 transition-all duration-300 ease-out" />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </a>
                </motion.div>)}
            </div>
          </div>

          {/* Portal de Aulas */}
          <Card className="text-white overflow-hidden relative rounded-2xl border-none shadow-xl">
          <div className="absolute inset-0 bg-cover bg-center blur-[2px]" style={{ backgroundImage: `url(${clubeBg})` }}>
            <img src={clubeBg} alt="" className="w-full h-full object-cover" loading="lazy" />
          </div>
          <div className="absolute inset-0 bg-gradient-to-br from-blue-600/60 via-blue-800/80 to-black/85" />
            <CardContent className="relative z-10 p-8">
              <div className="flex items-start gap-4 mb-6">
                <div className="p-3 rounded-xl bg-blue-400/20 backdrop-blur-sm">
                  <GraduationCap className="w-8 h-8" />
                </div>
                <div className="flex-1">
                  <h3 className="text-3xl font-bold mb-3">Acesse o Clube Marketize</h3>
                  <p className="text-white/90 text-base leading-relaxed">
                    Acesse todas as suas aulas, materiais complementares e acompanhe seu progresso de aprendizado em um só lugar.
                  </p>
                </div>
              </div>
              <Button size="lg" className="bg-white hover:bg-white/90 text-blue-600 font-semibold shadow-lg hover:shadow-xl transition-all duration-300" onClick={() => window.open("https://clube.semarketize.com", "_blank")}>
                Acessar Portal de Aulas
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Gamification Sidebar */}
        <div className="mt-4 sm:mt-6 xl:mt-0 space-y-4">
          <CreditBalance />
          <GamificationWidget />
        </div>
      </div>

      {/* Chat Assistant */}
      <ChatAssistant />
    </div>;
}