import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export const WhatsAppButton = () => {
  const whatsappLink = "https://wa.me/5575992794737?text=Olá! Preciso de ajuda com o Seu Negócio Famoso. Pode me auxiliar?";

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            size="icon"
            className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-success hover:bg-success/90 shadow-lg animate-pulse hover:animate-none transition-all z-50"
            onClick={() => window.open(whatsappLink, "_blank")}
          >
            <MessageCircle className="w-6 h-6 text-white" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="left" className="bg-popover">
          <p>Precisa de ajuda? Fale conosco!</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};
