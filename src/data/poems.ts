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
    id: "primeiro-olhar",
    title: "Quando o silêncio virou casa",
    subtitle: "Texto modelo I • Substitua pelo seu poema",
    date: "07 de maio",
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
    id: "tres-dobras",
    title: "Cordão de três dobras",
    subtitle: "Texto modelo II • Substitua pelo seu poema",
    date: "Nossa base",
    verses: `Se o dia pesar e o vento tentar dobrar,
haverá sempre duas mãos para sustentar,
uma oração silenciosa antes de dormir
e a paz de saber para onde ir.

Não é sobre dias perfeitos sem estação,
mas sobre escolher o mesmo chão,
guardar sua mão dentro da minha
e caminhar juntos em cada manhã.`,
  },
  {
    id: "luz-de-girassol",
    title: "Onde mora a sua luz",
    subtitle: "Texto modelo III • Substitua pelo seu poema",
    date: "Para o nosso começo",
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
