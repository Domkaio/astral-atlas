/**
 * Astral Atlas — dados dos corpos do Sistema Solar.
 *
 * Legenda dos campos (nomes curtos mantidos por compatibilidade com o motor):
 *   n  nome                    t  classificação            c  cor (hex)
 *   r  raio médio (km)         m  massa                    d  duração do dia
 *   g  gravidade superficial   T  temperatura média       s  descrição
 *   mo total de luas conhecidas
 *   ml luas listadas: [nome, semi-eixo maior (mil km), período orbital (dias)]
 *   ring  1 se possui anéis    sun  1 se for o Sol
 *
 * Elementos orbitais aproximados (época J2000, plano da eclíptica):
 *   a  semi-eixo maior (UA)    e  excentricidade           P  período (dias)
 *   L  longitude média (°)     w  longitude do periélio (°)
 * Inclinação e nó ascendente ficam em ORBIT_INCLINATION (js/config.js).
 * Valores dos planetas anões distantes são aproximados.
 */
const SUN = {
  n: "Sol",
  t: "Estrela anã amarela (G2V)",
  c: "#ffcc55",
  r: 696340,
  m: "1,989×10³⁰ kg",
  d: "~25 dias (equador)",
  g: "274 m/s²",
  T: "5.500 °C (superfície)",
  mo: 0,
  sun: 1,
  s: "A estrela do nosso sistema: contém 99,86% de toda a massa do Sistema Solar. Funde 600 milhões de toneladas de hidrogênio por segundo.",
  ml: []
};

const P = [
  {
    n: "Mercúrio",
    t: "Planeta rochoso",
    c: "#b5a79a",
    r: 2440,
    a: 0.3871,
    e: 0.2056,
    L: 252.25,
    w: 77.46,
    P: 87.969,
    m: "3,30×10²³ kg",
    d: "58,6 dias",
    g: "3,7 m/s²",
    T: "167 °C",
    mo: 0,
    s: "O menor e mais veloz planeta, sem atmosfera real. Um ano dura 88 dias terrestres e as variações térmicas são extremas.",
    ml: []
  },
  {
    n: "Vênus",
    t: "Planeta rochoso",
    c: "#e8c27a",
    r: 6052,
    a: 0.72333,
    e: 0.0068,
    L: 181.98,
    w: 131.53,
    P: 224.701,
    m: "4,87×10²⁴ kg",
    d: "243 dias (retrógrado)",
    g: "8,9 m/s²",
    T: "464 °C",
    mo: 0,
    s: "O mais quente do sistema por causa do efeito estufa extremo. Gira ao contrário e seu dia é maior que seu ano.",
    ml: []
  },
  {
    n: "Terra",
    t: "Planeta rochoso",
    c: "#4a9bff",
    r: 6371,
    a: 1,
    e: 0.0167,
    L: 100.46,
    w: 102.94,
    P: 365.256,
    m: "5,97×10²⁴ kg",
    d: "23h 56min",
    g: "9,8 m/s²",
    T: "15 °C",
    mo: 1,
    s: "Nosso lar e o único mundo conhecido com vida e oceanos líquidos na superfície.",
    ml: [
      ["Lua", 384.4, 27.32]
    ]
  },
  {
    n: "Marte",
    t: "Planeta rochoso",
    c: "#d9663d",
    r: 3390,
    a: 1.52366,
    e: 0.0934,
    L: 355.45,
    w: 336.04,
    P: 686.98,
    m: "6,42×10²³ kg",
    d: "24h 37min",
    g: "3,7 m/s²",
    T: "−63 °C",
    mo: 2,
    s: "O planeta vermelho abriga o Monte Olimpo, o maior vulcão conhecido (22 km), e o cânion Valles Marineris.",
    ml: [
      ["Fobos", 9.4, 0.32],
      ["Deimos", 23.5, 1.26]
    ]
  },
  {
    n: "Ceres",
    t: "Planeta anão (cinturão de asteroides)",
    c: "#9b9b9b",
    r: 473,
    a: 2.7675,
    e: 0.0758,
    L: 231.3,
    w: 153.9,
    P: 1681.6,
    m: "9,38×10²⁰ kg",
    d: "9h 4min",
    g: "0,28 m/s²",
    T: "−105 °C",
    mo: 0,
    s: "O maior objeto do cinturão de asteroides, com possível oceano subterrâneo e misteriosos depósitos de sal brilhantes.",
    ml: []
  },
  {
    n: "Júpiter",
    t: "Gigante gasoso",
    c: "#d8a56e",
    r: 69911,
    a: 5.2026,
    e: 0.0485,
    L: 34.4,
    w: 14.75,
    P: 4332.59,
    m: "1,90×10²⁷ kg",
    d: "9h 56min",
    g: "24,8 m/s²",
    T: "−110 °C",
    mo: 95,
    s: "O maior planeta: caberiam 1.300 Terras dentro dele. Sua Grande Mancha Vermelha é uma tempestade maior que a Terra.",
    ml: [
      ["Amalteia", 181, 0.5],
      ["Io", 421.7, 1.77],
      ["Europa", 671, 3.55],
      ["Ganimedes", 1070, 7.15],
      ["Calisto", 1883, 16.69],
      ["Himalia", 11461, 250.6],
      ["Elara", 11741, 259.6],
      ["Pasífae", 23624, 743]
    ]
  },
  {
    n: "Saturno",
    t: "Gigante gasoso",
    c: "#e6cf94",
    r: 58232,
    a: 9.5549,
    e: 0.0555,
    L: 49.94,
    w: 92.43,
    P: 10759.22,
    m: "5,68×10²⁶ kg",
    d: "10h 33min",
    g: "10,4 m/s²",
    T: "−140 °C",
    mo: 146,
    ring: 1,
    s: "Famoso pelos anéis de gelo e rocha. É menos denso que a água: flutuaria numa banheira cósmica.",
    ml: [
      ["Pan", 134, 0.58],
      ["Atlas", 138, 0.6],
      ["Prometeu", 139, 0.61],
      ["Pandora", 142, 0.63],
      ["Epimeteu", 151, 0.69],
      ["Jano", 151.5, 0.7],
      ["Mimas", 185.5, 0.94],
      ["Encélado", 238, 1.37],
      ["Tétis", 295, 1.89],
      ["Dione", 377, 2.74],
      ["Reia", 527, 4.52],
      ["Titã", 1222, 15.95],
      ["Hipérion", 1481, 21.3],
      ["Jápeto", 3561, 79.3],
      ["Febe", 12952, 550]
    ]
  },
  {
    n: "Urano",
    t: "Gigante de gelo",
    c: "#8fe3e8",
    r: 25362,
    a: 19.2184,
    e: 0.0463,
    L: 313.23,
    w: 170.96,
    P: 30688.5,
    m: "8,68×10²⁵ kg",
    d: "17h 14min",
    g: "8,9 m/s²",
    T: "−195 °C",
    mo: 28,
    ring: 1,
    s: "Gira \"deitado\", com inclinação de 98°. Tem 13 anéis tênues e luas batizadas com personagens de Shakespeare e Pope.",
    ml: [
      ["Cordélia", 49.8, 0.34],
      ["Ofélia", 53.8, 0.38],
      ["Bianca", 59.2, 0.43],
      ["Créssida", 61.8, 0.46],
      ["Desdêmona", 62.7, 0.47],
      ["Julieta", 64.4, 0.49],
      ["Pórcia", 66.1, 0.51],
      ["Rosalinda", 69.9, 0.56],
      ["Belinda", 75.3, 0.62],
      ["Puck", 86, 0.76],
      ["Miranda", 129.9, 1.41],
      ["Ariel", 190.9, 2.52],
      ["Umbriel", 266, 4.14],
      ["Titânia", 436.3, 8.71],
      ["Oberon", 583.5, 13.46],
      ["Calibã", 7231, 580],
      ["Sicorax", 12179, 1289],
      ["Próspero", 16256, 1978]
    ]
  },
  {
    n: "Netuno",
    t: "Gigante de gelo",
    c: "#3f63ff",
    r: 24622,
    a: 30.1104,
    e: 0.0095,
    L: 304.88,
    w: 44.97,
    P: 60182,
    m: "1,02×10²⁶ kg",
    d: "16h 6min",
    g: "11,2 m/s²",
    T: "−200 °C",
    mo: 16,
    s: "O mais distante dos planetas, com os ventos mais rápidos do sistema (2.100 km/h). Foi descoberto por cálculos matemáticos.",
    ml: [
      ["Náiade", 48.2, 0.29],
      ["Talassa", 50, 0.31],
      ["Despina", 52.5, 0.33],
      ["Galateia", 62, 0.43],
      ["Larissa", 73.5, 0.55],
      ["Hipocampo", 105.3, 0.95],
      ["Proteu", 117.6, 1.12],
      ["Tritão", 354.8, 5.88],
      ["Nereida", 5513, 360]
    ]
  },
  {
    n: "Plutão",
    t: "Planeta anão (Cinturão de Kuiper)",
    c: "#c9a98a",
    r: 1188,
    a: 39.48,
    e: 0.2488,
    L: 238.93,
    w: 224.07,
    P: 90560,
    m: "1,30×10²² kg",
    d: "6,4 dias",
    g: "0,62 m/s²",
    T: "−229 °C",
    mo: 5,
    s: "Reclassificado como planeta anão em 2006. Tem uma planície de gelo em formato de coração (Sputnik Planitia).",
    ml: [
      ["Caronte", 19.6, 6.39],
      ["Estige", 42.7, 20.2],
      ["Nix", 48.7, 24.9],
      ["Cérbero", 58, 32.2],
      ["Hidra", 64.8, 38.2]
    ]
  },
  {
    n: "Haumea",
    t: "Planeta anão (Kuiper)",
    c: "#e4e4ee",
    r: 780,
    a: 43.13,
    e: 0.195,
    L: 206,
    w: 1,
    P: 103410,
    m: "4,0×10²¹ kg",
    d: "3,9 horas",
    g: "0,44 m/s²",
    T: "−241 °C",
    mo: 2,
    s: "Tem formato de bola de rúgbi por girar muito rápido e possui um sistema de anéis.",
    ml: [
      ["Namaka", 25.7, 18.3],
      ["Hi'iaka", 49.9, 49.1]
    ]
  },
  {
    n: "Makemake",
    t: "Planeta anão (Kuiper)",
    c: "#d99b7a",
    r: 715,
    a: 45.79,
    e: 0.159,
    L: 179,
    w: 14.2,
    P: 111845,
    m: "3,1×10²¹ kg",
    d: "22,5 horas",
    g: "0,5 m/s²",
    T: "−239 °C",
    mo: 1,
    s: "Um dos maiores objetos do Cinturão de Kuiper, coberto por gelos de metano.",
    ml: [
      ["S/2015 (MK2)", 21, 12.4]
    ]
  },
  {
    n: "Éris",
    t: "Planeta anão (Disco disperso)",
    c: "#f1f1f7",
    r: 1163,
    a: 67.7,
    e: 0.44,
    L: 32.5,
    w: 187.5,
    P: 203830,
    m: "1,66×10²² kg",
    d: "25,9 horas",
    g: "0,82 m/s²",
    T: "−231 °C",
    mo: 1,
    s: "Quase do tamanho de Plutão e mais massivo; sua descoberta em 2005 levou à redefinição de \"planeta\".",
    ml: [
      ["Disnomia", 37.3, 15.8]
    ]
  }
];

/** Todos os corpos, Sol primeiro (índice 3 = Terra). */
const ALL = [SUN, ...P];
