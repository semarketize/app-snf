import { useState } from "react";
import { MessageCircle, X, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useNavigate } from "react-router-dom";

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'assistant';
  timestamp: Date;
}

export function ChatAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: 'Olá! 👋 Sou seu assistente virtual. Como posso te ajudar hoje?',
      sender: 'assistant',
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const navigate = useNavigate();

  const handleSendMessage = () => {
    if (!inputValue.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputValue,
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');

    // Resposta automática baseada em palavras-chave
    setTimeout(() => {
      const response = getAssistantResponse(inputValue.toLowerCase());
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: response.text,
        sender: 'assistant',
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMessage]);

      // Navegação automática se houver rota
      if (response.route) {
        setTimeout(() => {
          navigate(response.route!);
          setIsOpen(false);
        }, 1000);
      }
    }, 500);
  };

  const getAssistantResponse = (input: string): { text: string; route?: string } => {
    if (input.includes('plano') || input.includes('marketing') || input.includes('público')) {
      return {
        text: 'Vou te levar para o Plano de Marketing! Lá você pode criar uma análise completa do seu negócio. 🎯',
        route: '/plano-marketing',
      };
    }

    if (input.includes('instagram') || input.includes('perfil') || input.includes('avaliar') || input.includes('analisar')) {
      return {
        text: 'Perfeito! O Avaliador de Instagram pode te ajudar a melhorar seu perfil. Vou te levar até lá! 📸',
        route: '/avaliador-instagram',
      };
    }

    if (input.includes('roteiro') || input.includes('vídeo') || input.includes('vse') || input.includes('campanha') || input.includes('gerar')) {
      return {
        text: 'Vamos criar um roteiro incrível! Te levando para o Gerador de Campanha... 🎬',
        route: '/gerador-campanha',
      };
    }

    if (input.includes('fanômetro') || input.includes('fanometro') || input.includes('resultado') || input.includes('métricas') || input.includes('metricas')) {
      return {
        text: 'Ótimo! Vou te mostrar o Fãdômetro onde você pode acompanhar os resultados das suas campanhas! 📊',
        route: '/fanometro',
      };
    }

    if (input.includes('perfil') || input.includes('dados') || input.includes('conta')) {
      return {
        text: 'Te levando para a página de Perfil onde você pode atualizar suas informações! 👤',
        route: '/perfil',
      };
    }

    if (input.includes('ajuda') || input.includes('suporte') || input.includes('dúvida')) {
      return {
        text: 'Estou aqui para ajudar! Você pode me perguntar sobre:\n\n• Plano de Marketing\n• Avaliador de Instagram\n• Gerador de Campanha\n• Fãdômetro\n• Seu Perfil\n\nOu clique no botão do WhatsApp no canto da tela para falar diretamente com nossa equipe! 💬',
      };
    }

    if (input.includes('oi') || input.includes('olá') || input.includes('ola')) {
      return {
        text: 'Olá! 😊 Como posso te ajudar hoje? Posso te guiar para qualquer ferramenta do sistema!',
      };
    }

    return {
      text: 'Interessante! Para te ajudar melhor, você pode me perguntar sobre:\n\n• 📊 Plano de Marketing\n• 📸 Avaliador de Instagram\n• 🎬 Gerador de Campanha VSE\n• 📈 Fãdômetro (métricas)\n• 👤 Seu Perfil\n\nQual dessas ferramentas você gostaria de usar?',
    };
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (!isOpen) {
    return (
      <Button
        onClick={() => setIsOpen(true)}
        size="icon"
        className="fixed bottom-24 right-6 h-14 w-14 rounded-full shadow-elegant hover:shadow-glow transition-all animate-pulse hover:animate-none z-40"
      >
        <MessageCircle className="h-6 w-6" />
      </Button>
    );
  }

  return (
    <Card className="fixed bottom-24 right-6 w-96 h-[500px] shadow-elegant z-40 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b bg-gradient-primary text-white rounded-t-lg">
        <div className="flex items-center gap-2">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-white text-primary">AI</AvatarFallback>
          </Avatar>
          <div>
            <h3 className="font-semibold text-sm">Assistente Virtual</h3>
            <p className="text-xs opacity-90">Online</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsOpen(false)}
          className="text-white hover:bg-white/20"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-lg p-3 ${
                  message.sender === 'user'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted'
                }`}
              >
                <p className="text-sm whitespace-pre-wrap">{message.text}</p>
                <p className="text-xs opacity-70 mt-1">
                  {message.timestamp.toLocaleTimeString('pt-BR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="p-4 border-t">
        <div className="flex gap-2">
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Digite sua mensagem..."
            className="flex-1"
          />
          <Button onClick={handleSendMessage} size="icon">
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
