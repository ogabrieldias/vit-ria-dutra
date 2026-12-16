export type ChapterId =
  | "buque"
  | "versiculo"
  | "devocional"
  | "girassol"
  | "alianca"
  | "certificado"
  | "poemas";

export const CHAPTER_IDS: readonly ChapterId[] = [
  "buque",
  "versiculo",
  "devocional",
  "girassol",
  "alianca",
  "certificado",
  "poemas",
];

/**
 * Aliases aceitos para garantir retrocompatibilidade entre tags NFC:
 * - #poesias -> poemas
 * - #versiculos -> versiculo
 */
export const HASH_ALIASES: Record<string, ChapterId> = {
  poesias: "poemas",
  versiculos: "versiculo",
};

export type ProposalPhoto = {
  src: string;
  alt: string;
  caption: string;
  date?: string;
  objectPosition?: string;
};

export type ChapterMusic = {
  title: string;
  artist: string;
  /** Caminho do arquivo de áudio dentro de public/audios (acessado via /audios/...) */
  src: string;
  /** Segundo inicial da música (opcional, ex: 45 para começar em 0:45) */
  startAt?: number;
};

export type DevocionalBookConfig = {
  id: "devocional";
  badge: string;
  title: string;
  dedication: string;
  buttonLabel: string;
  markedLabel: string;
  prayerOrNote: string;
};

type SiteSectionCopy = {
  id: ChapterId;
  chapter: string;
  present: string;
  title: string;
  description: string;
  music: ChapterMusic;
};

/**
 * Mapeamento das rotas âncora (NFC) e músicas por capítulo:
 * - #buque      (hero)          -> /audios/Pra Sempre Com Você - Jorge & Mateus.mp3
 * - #versiculo  (devotional)    -> /audios/Rubel - Partilhar.mp3
 * - #devocional (devocionalBook)-> Livro de Devocional (dedicatória + marca-página)
 * - #girassol   (gallery)       -> /audios/Seu Astral - Jorge & Mateus.mp3
 * - #alianca    (proposal)      -> /audios/Aliança - Tribalistas.mp3
 */
export const SITE_CONFIG = {
  coupleNames: "Gabriel & Vitória",
  pageTitle: "Vitória & Gabriel • Uma História Só Nossa",
  pageDescription: "Uma surpresa especial feita com amor para você",
  startDate: "2026-05-07T21:40:00-03:00",
  verse: {
    reference: "Eclesiastes 4:9-12",
    text: "É melhor serem dois do que um, porque maior é a recompensa do trabalho de duas pessoas. Se caírem, um levantará o outro. Mas pobre do homem que cai e não tem quem o levante! Além do mais, se dois dormirem juntos, vão manter‑se aquecidos. Como, porém, manter‑se aquecido sozinho? Um homem sozinho pode ser vencido, mas dois conseguem defender‑se. Um cordão de três dobras não se rompe com facilidade.",
  },
  devocionalBook: {
    id: "devocional",
    badge: "CAPÍTULO 03 • NOSSA CAMINHADA DIÁRIA",
    title: "Para caminharmos juntos na Palavra",
    dedication:
      "Escolhi este devocional para que cada dia tenha um instante nosso de pausa, oração e propósito — construindo uma fé viva e um amor que cresce com raízes firmes.",
    buttonLabel: "Marcar início da nossa leitura",
    markedLabel: "Nosso 1º devocional marcado",
    prayerOrNote:
      "Senhor, ensina-nos a caminhar lado a lado com paciência, mansidão e gratidão. Que a Tua Palavra seja o alicerce de cada conversa, decisão e sonho que vamos viver juntos.",
  } satisfies DevocionalBookConfig,
  photos: [
    {
      src: "/foto1.jpeg",
      alt: "Gabriel e Vitória abraçados em frente ao espelho",
      caption: "Onde tudo se encontra",
      objectPosition: "50% 28%",
    },
    {
      src: "/foto2.jpeg",
      alt: "Gabriel e Vitória sorrindo juntos à noite",
      caption: "O brilho do seu sorriso",
      objectPosition: "50% 25%",
    },
    {
      src: "/foto3.jpeg",
      alt: "Gabriel dando um beijo carinhoso no rosto de Vitória",
      caption: "Nosso jeito simples de ser",
      objectPosition: "50% 24%",
    },
  ] satisfies readonly [ProposalPhoto, ProposalPhoto, ProposalPhoto],
  sections: {
    hero: {
      id: "buque",
      chapter: "CAPÍTULO 01 • BUQUÊ",
      present: "Buquê",
      title: "Uma história para ler devagar",
      description:
        "Cada detalhe foi pensado para você. Ouça nossa música e guarde com carinho o começo deste momento.",
      music: {
        title: "Pra Sempre Com Você",
        artist: "Jorge & Mateus",
        src: "/audios/Pra Sempre Com Você - Jorge & Mateus.mp3",
      },
    },
    devotional: {
      id: "versiculo",
      chapter: "CAPÍTULO 02 • NOSSA BASE",
      present: "Versículo",
      title: "Uma caminhada com propósito",
      description:
        "O amor verdadeiro é uma decisão diária e prática, muito mais do que um simples sentimento passageiro.",
      music: {
        title: "Partilhar",
        artist: "Rubel",
        src: "/audios/Rubel - Partilhar.mp3",
      },
    },
    gallery: {
      id: "girassol",
      chapter: "CAPÍTULO 04 • GIRASSOL",
      present: "Girassol",
      title: "Um pouco da luz que você traz",
      description:
        "O girassol acompanha a luz com simplicidade. Há presenças que fazem o mesmo: tornam os dias mais claros só por estarem por perto.",
      music: {
        title: "Seu Astral",
        artist: "Jorge & Mateus",
        src: "/audios/Seu Astral - Jorge & Mateus.mp3",
      },
    },
    proposal: {
      id: "alianca",
      chapter: "CAPÍTULO 05 • ALIANÇA",
      present: "Aliança",
      title: "E se o próximo capítulo for nosso?",
      description:
        "Uma pergunta feita com carinho, sem pressa e com o coração inteiro.",
      question: "Aceita namorar comigo?",
      acceptLabel: "Sim, eu aceito",
      music: {
        title: "Aliança",
        artist: "Tribalistas",
        src: "/audios/Aliança - Tribalistas.mp3",
      },
    },
  } satisfies {
    hero: SiteSectionCopy;
    devotional: SiteSectionCopy;
    gallery: SiteSectionCopy;
    proposal: SiteSectionCopy & { question: string; acceptLabel: string };
  },
} as const;
