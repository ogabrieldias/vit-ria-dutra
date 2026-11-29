export type ProposalPhoto = {
  src: string;
  alt: string;
  caption: string;
  date: string;
};

type SiteSectionCopy = {
  chapter: string;
  title: string;
  description: string;
};

export const SITE_CONFIG = {
  coupleNames: "Pendente de configuração",
  startDate: null as string | null,
  spotifyEmbedUrl: null as string | null,
  verse: {
    reference: "Referência pendente de configuração",
    text: "Versículo pendente de configuração.",
  },
  photos: [
    {
      src: "",
      alt: "Fotografia pendente de configuração",
      caption: "Legenda pendente",
      date: "Data pendente",
    },
    {
      src: "",
      alt: "Fotografia pendente de configuração",
      caption: "Legenda pendente",
      date: "Data pendente",
    },
    {
      src: "",
      alt: "Fotografia pendente de configuração",
      caption: "Legenda pendente",
      date: "Data pendente",
    },
  ] satisfies readonly [ProposalPhoto, ProposalPhoto, ProposalPhoto],
  sections: {
    hero: {
      chapter: "CAPÍTULO 01 • O INÍCIO",
      title: "Uma história para ler devagar",
      description:
        "Antes de continuar, escolha uma música para nos acompanhar. A trilha sonora deixa este momento ainda mais nosso.",
    },
    devotional: {
      chapter: "CAPÍTULO 02 • NOSSA BASE",
      title: "Uma caminhada com propósito",
      description:
        "Que a nossa história seja construída com fé, oração, respeito e propósito — um passo de cada vez, com o coração aberto para o que podemos viver juntos.",
    },
    gallery: {
      chapter: "CAPÍTULO 03 • SUA LUZ",
      title: "Um pouco da luz que você traz",
      description:
        "O girassol acompanha a luz com simplicidade. Há presenças que fazem o mesmo: tornam os dias mais claros só por estarem por perto.",
    },
    proposal: {
      chapter: "CAPÍTULO 04 • O PEDIDO",
      title: "E se o próximo capítulo for nosso?",
      description: "Uma pergunta feita com carinho, sem pressa e com espaço para uma resposta sincera.",
      question: "Aceita namorar comigo?",
    },
  } satisfies {
    hero: SiteSectionCopy;
    devotional: SiteSectionCopy;
    gallery: SiteSectionCopy;
    proposal: SiteSectionCopy & { question: string };
  },
} as const;
