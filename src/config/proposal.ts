export type ProposalPhoto = {
  src: string;
  alt: string;
  caption: string;
  date: string;
};

export type PresentId = "buque" | "devocional" | "girassol" | "alianca";

export type PresentMusic = {
  label: string;
  title: string | null;
  artist: string | null;
  spotifyUrl: string | null;
};

type SiteSectionCopy = {
  chapter: string;
  title: string;
  description: string;
};

export const PRESENT_MUSIC = {
  buque: {
    label: "Buquê",
    title: "Melhor Lugar",
    artist: "Jorge Vercillo",
    spotifyUrl: "https://open.spotify.com/intl-pt/track/77CJZAiIEjQISrIuCbzhB9?si=b04139db6bf24adc",
  },
  devocional: {
    label: "Devocional",
    title: null,
    artist: null,
    spotifyUrl: null,
  },
  girassol: {
    label: "Girassol",
    title: null,
    artist: null,
    spotifyUrl: null,
  },
  alianca: {
    label: "Aliança",
    title: null,
    artist: null,
    spotifyUrl: null,
  },
} as const satisfies Record<PresentId, PresentMusic>;

export const SITE_CONFIG = {
  coupleNames: "Gabriel & Vitória",
  browserTitle: "Vitória & Gabriel • Uma História Só Nossa",
  shareDescription: "Uma surpresa especial feita com amor para você",
  startDate: "2026-05-07T21:40:00-03:00",
  verse: {
    reference: "1 Coríntios 13:4-7",
    text: "O amor é paciente, o amor é bondoso. Não inveja, não se vangloria, não se orgulha. Não maltrata, não procura seus interesses, não se ira facilmente, não guarda rancor.",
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
      description: "Uma trilha sonora escolhida com amor para acompanhar esta surpresa.",
    },
    devotional: {
      chapter: "CAPÍTULO 02 • NOSSA BASE",
      title: "Uma caminhada com propósito",
      description: "O amor verdadeiro é uma decisão diária e prática, muito mais do que um simples sentimento passageiro.",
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
      buttonLabel: "Sim, eu aceito",
      questioner: "Obrigado",
    },
  } satisfies {
    hero: SiteSectionCopy;
    devotional: SiteSectionCopy;
    gallery: SiteSectionCopy;
    proposal: SiteSectionCopy & { question: string; buttonLabel: string; questioner: string };
  },
} as const;
