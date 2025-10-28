/**
 * Constantes e mapeamentos para geração de roteiros VSE UGC
 */

export const VSE_TOM_VOZ_OPTIONS = [
  {
    value: "ugc_autentico",
    label: "UGC Autêntico (Recomendado)",
    description: "Tom casual, pessoal e autêntico, como se fosse gravado por um cliente satisfeito"
  },
  {
    value: "storytelling_emocional",
    label: "Storytelling Emocional",
    description: "Narrativa envolvente focada em conexão emocional e jornada transformadora"
  },
  {
    value: "educativo_confiavel",
    label: "Educativo e Confiável",
    description: "Tom profissional mas acessível, focado em ensinar e construir autoridade"
  },
  {
    value: "energetico_motivacional",
    label: "Enérgico e Motivacional",
    description: "Tom vibrante e inspirador que motiva ação imediata"
  },
  {
    value: "conversacional_proximo",
    label: "Conversacional e Próximo",
    description: "Como se estivesse conversando com um amigo, informal mas respeitoso"
  }
];

export const VSE_CTA_OPTIONS = [
  {
    value: "venda_direta",
    label: "Venda Direta",
    description: "Chamar para WhatsApp, visita à loja ou compra imediata",
    instruction: "Finalize com CTA direto e urgente para ação comercial. Use verbos de ação fortes como 'Garanta', 'Reserve', 'Chame agora'. Inclua benefício emocional claro + elemento de urgência ou escassez. Exemplo: 'Chama no WhatsApp AGORA e garanta sua vaga com 20% OFF só hoje! Não perde essa!' ou 'Vem me visitar na [Endereço] e descobre como transformar [problema] em [solução]!'"
  },
  {
    value: "engajamento",
    label: "Engajamento",
    description: "Seguir perfil, salvar post, compartilhar conteúdo",
    instruction: "Finalize pedindo engajamento com promessa de valor contínuo. Use frases como 'Segue aqui', 'Me acompanha', 'Salva esse post'. Justifique o benefício de seguir/salvar com promessa de mais dicas/conteúdos valiosos. Exemplo: 'Segue aqui no @perfil pra não perder as próximas dicas que vão mudar seu [área]!' ou 'Salva esse post e compartilha com aquele amigo que precisa ver isso!'"
  },
  {
    value: "branding",
    label: "Branding",
    description: "Sem CTA explícito, foco em fortalecer marca e conexão",
    instruction: "Finalize com fechamento memorável que reforce a identidade da marca, SEM pedido de ação explícito. Foque em conexão emocional duradoura, valores da marca, ou frase de impacto que grude na memória. Exemplo: 'E é assim que a gente faz a diferença aqui em [localização]. Simples, próximo e de verdade.' ou 'Porque [nome da empresa] não é só [produto/serviço], é sobre [valor emocional maior].'"
  }
];

export function getCTAInstruction(ctaValue: string): string {
  const cta = VSE_CTA_OPTIONS.find(option => option.value === ctaValue);
  return cta?.instruction || VSE_CTA_OPTIONS[0].instruction;
}

export function getTomVozLabel(tomVozValue: string): string {
  const tom = VSE_TOM_VOZ_OPTIONS.find(option => option.value === tomVozValue);
  return tom?.label || tomVozValue;
}

export const VSE_VALIDATION_RULES = {
  MIN_SCENES: 7,
  MAX_SCENES: 9,
  MIN_SCENE_CHAR_LENGTH: 100,
  MIN_DURATION_SECONDS: 40,
  MAX_DURATION_SECONDS: 60,
};
