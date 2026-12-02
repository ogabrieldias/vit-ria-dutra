export type ChapterId = "buque" | "devocional" | "girassol" | "alianca";

export const CHAPTER_IDS: readonly ChapterId[] = [
  "buque",
  "devocional",
  "girassol",
  "alianca",
];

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
  embedUrl: string;
};

type SiteSectionCopy = {
  id: ChapterId;
  chapter: string;
  present: string;
  title: string;
  description: string;
  music: ChapterMusic;
};

export const SITE_CONFIG = {
  coupleNames: "Gabriel & Vitória",
  pageTitle: "Vitória & Gabriel • Uma História Só Nossa",
  pageDescription: "Uma surpresa especial feita com amor para você",
  startDate: "2026-05-07T21:40:00-03:00",
  verse: {
    reference: "Eclesiastes 4:9-12",
    text: "É melhor serem dois do que um, porque maior é a recompensa do trabalho de duas pessoas. Se caírem, um levantará o outro. Mas pobre do homem que cai e não tem quem o levante! Além do mais, se dois dormirem juntos, vão manter‑se aquecidos. Como, porém, manter‑se aquecido sozinho? Um homem sozinho pode ser vencido, mas dois conseguem defender‑se. Um cordão de três dobras não se rompe com facilidade.",
  },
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
        "Cada detalhe foi pensado para você. Dê o play na nossa música e guarde com carinho o começo deste momento.",
      music: {
        title: "Pra Sempre Com Você",
        artist: "Jorge & Mateus",
        embedUrl:
          "https://open.spotify.com/embed/track/2KGv51jgAz8OTjNPyRryfq?utm_source=generator&theme=0",
      },
    },
    devotional: {
      id: "devocional",
      chapter: "CAPÍTULO 02 • DEVOCIONAL",
      present: "Devocional",
      title: "Uma caminhada com propósito",
      description:
        "O amor verdadeiro é uma decisão diária e prática, muito mais do que um simples sentimento passageiro.",
      music: {
        title: "Ela Une Todas as Coisas",
        artist: "Jorge Vercillo",
        embedUrl:
          "https://open.spotify.com/embed/track/2fAwUj2Ezq0uB2ClAKEDb1?utm_source=generator&theme=0",
      },
    },
    gallery: {
      id: "girassol",
      chapter: "CAPÍTULO 03 • GIRASSOL",
      present: "Girassol",
      title: "Um pouco da luz que você traz",
      description:
        "O girassol acompanha a luz com simplicidade. Há presenças que fazem o mesmo: tornam os dias mais claros só por estarem por perto.",
      music: {
        title: "Seu Astral",
        artist: "Jorge & Mateus",
        embedUrl:
          "https://open.spotify.com/embed/track/52dZKJz3FKnECt0LOxv37x?utm_source=generator&theme=0",
      },
    },
    proposal: {
      id: "alianca",
      chapter: "CAPÍTULO 04 • ALIANÇA",
      present: "Aliança",
      title: "E se o próximo capítulo for nosso?",
      description:
        "Uma pergunta feita com carinho, sem pressa e com o coração inteiro.",
      question: "Aceita namorar comigo?",
      acceptLabel: "Sim, eu aceito",
      music: {
        title: "Duas Metades",
        artist: "Jorge & Mateus",
        embedUrl:
          "https://open.spotify.com/embed/track/24UHZm1bx25ITCNUfvadlN?utm_source=generator&theme=0",
      },
    },
  } satisfies {
    hero: SiteSectionCopy;
    devotional: SiteSectionCopy;
    gallery: SiteSectionCopy;
    proposal: SiteSectionCopy & { question: string; acceptLabel: string };
  },
} as const;
