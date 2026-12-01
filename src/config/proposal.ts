export type ProposalPhoto = {
  src: string;
  alt: string;
  caption: string;
  date?: string;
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
    title: "Pra Sempre com Você",
    artist: "Jorge & Mateus",
    spotifyUrl: "https://open.spotify.com/intl-pt/track/2KGv51jgAz8OTjNPyRryfq?si=8c60b584d63f40af",
  },
  devocional: {
    label: "Devocional",
    title: "Ela Une Todas as Coisas",
    artist: "Jorge Vercillo",
    spotifyUrl: "https://open.spotify.com/intl-pt/track/2fAwUj2Ezq0uB2ClAKEDb1?si=e7027585900c405e",
  },
  girassol: {
    label: "Girassol",
    title: "Seu Astral",
    artist: "Jorge & Mateus",
    spotifyUrl: "https://open.spotify.com/intl-pt/track/52dZKJz3FKnECt0LOxv37x?si=07bb8200b89a4b04",
  },
  alianca: {
    label: "Aliança",
    title: "Duas Metades",
    artist: "Jorge & Mateus",
    spotifyUrl: "https://open.spotify.com/intl-pt/track/24UHZm1bx25ITCNUfvadlN?si=3167420fdf294a54",
  },
} as const satisfies Record<PresentId, PresentMusic>;

export const SITE_CONFIG = {
  coupleNames: "Gabriel & Vitória",
  browserTitle: "Vitória & Gabriel • Uma História Só Nossa",
  shareDescription: "Uma surpresa especial feita com amor para você",
  startDate: "2026-05-07T21:40:00-03:00",
  verse: {
    reference: "Eclesiastes 4:9-12",
    text: "É melhor serem dois do que um, porque maior é a recompensa do trabalho de duas pessoas. Se caírem, um levantará o outro. Mas pobre do homem que cai e não tem quem o levante! Além do mais, se dois dormirem juntos, vão manter-se aquecidos. Como, porém, manter-se aquecido sozinho? Um homem sozinho pode ser vencido, mas dois conseguem defender-se. Um cordão de três dobras não se rompe com facilidade.",
  },
  photos: [
    {
      src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/foto3-OBu9u2o71Fkdt9tp3qFcWGaEWFqQep.jpeg",
      alt: "Casal abraçado diante do espelho usando camisas do Flamengo",
      caption: "Do mesmo time, na vida e no amor",
    },
    {
      src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/foto2-7lVRFHFjgn7WAsb5ZE8fpnTULWtk8w.jpeg",
      alt: "Casal sorrindo junto em uma noite especial",
      caption: "Seu sorriso ilumina tudo",
    },
    {
      src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/foto1-Nrw6KrXvVh9Nnsa4IcU9uthbavIwTz.jpeg",
      alt: "Casal abraçado em frente ao espelho",
      caption: "Um instante só nosso",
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
