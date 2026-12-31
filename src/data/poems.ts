export type Poem = {
  id: string;
  title: string;
  subtitle?: string;
  date?: string;
  verses: string;
};

/**
 * Edite suas poesias reais dentro do array `POEMS` abaixo.
 * Dica: use quebras de linha normais dentro das crases (`...`) para preservar
 * cada verso e estrofe exatamente como você escreveu.
 */
export const POEMS: readonly Poem[] = [
  {
    id: "encontro-no-caminho",
    title: "Duas almas no mesmo caminho",
    subtitle: "O começo de tudo • Escrito para você",
    date: "Nosso encontro",
    verses: `Não faz muito tempo que nem nos conhecíamos.
Éramos apenas duas almas andando sem nos vermos.

E então, um dia, sem qualquer aviso prévio,
nos encontramos no mesmo caminho.
Às vezes, dizem que certos encontros mudam a vida —
este é um deles.

É estranho, eu sei:
quanto mais eu te conheço,
mais eu me esqueço de como era a minha vida sem você.
Você me faz uma pessoa melhor e, por isso, sou grato a você.`,
  },
  {
    id: "junho-1880-encontro",
    title: "Quando o silêncio virou casa",
    subtitle: "Memória do nosso encontro",
    date: "08 de junho de 1880",
    verses: `Não foi preciso nenhum grande discurso,
bastou a calma do seu jeito de chegar,
para o tempo desacelerar no pulso
e o meu coração aprender a esperar.

Entre palavras simples e risos sem pressa,
descobri que amar também é descansar —
é olhar nos seus olhos e ter certeza
de que é ao seu lado que eu quero ficar.`,
  },
  {
    id: "junho-1924-girassol",
    title: "Onde mora a sua luz",
    subtitle: "Ano de publicação de Vinte poemas de amor • Para o nosso futuro",
    date: "1924",
    verses: `Como o girassol conhece a direção do dia,
meu pensamento sempre encontra o seu sorriso —
simples, verdadeiro, feito poesia
que transforma o comum em paraíso.

Que estas linhas fiquem guardadas aqui,
como lembrança do que ainda vai florescer:
de tudo que eu já sinto por você
e de toda a história que vamos viver.`,
  },
];