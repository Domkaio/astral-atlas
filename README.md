# Astral Atlas v3.1 — Observatório 3D

Sistema Solar, Via Láctea e Grupo Local em 3D (Three.js r128/WebGL), sem build nem backend. Compatível com GitHub Pages.

## Executar
Abra `index.html` (ou Live Server). O Three.js vem do cdnjs; para uso offline, coloque `three.min.js` (r128) em `vendor/`.

## Navegação por escalas (zoom contínuo)
Afaste a câmera e o sistema encolhe → aparece a **Via Láctea** (inclinada ~60° em relação ao plano do Sistema Solar, com o Sol no centro da cena) → depois o **Grupo Local** (Andrômeda, Triângulo, Nuvens de Magalhães em posições reais a partir de coordenadas galácticas e distâncias publicadas). Aproxime-se de um astro (role sobre ele) e a câmera passa a **orbitá-lo** com texturas de alta resolução geradas sob demanda (relevo, brilho oceânico na Terra, Grande Mancha Vermelha em Júpiter). Afastar de um corpo devolve à visão do sistema. Atalhos: trilha de escalas à esquerda, breadcrumbs clicáveis, teclas 1/2/3, Esc.

## Recursos
Posições em tempo real (Kepler + inclinações), controle de velocidade/pausa/data, luas com nomes (Júpiter, Saturno, Urano, Netuno, Plutão…), busca (inclui luas), catálogo com filtro e favoritos, ajustes (qualidade, reduzir movimento, cursor), toque (arrastar/pinça).

## Limitações
- Escalas visuais: distâncias do sistema em √, tamanhos de planetas/luas estilizados, e a transição entre escalas é uma representação (cada nível tem escala própria).
- Via Láctea: estrelas **procedurais/ilustrativas**. Texturas dos planetas **procedurais**, não fotos.
- Elementos de planetas-anões distantes aproximados. Não testado em navegador durante a geração (só sintaxe).

## Roadmap
Catálogos JSON + GitHub Actions, exoplanetas, estrelas reais (HYG/Gaia), constelações, cometas/asteroides, sondas, buracos negros, comparador, calculadoras, áudio, aglomerados e universo observável.

Autor: João Castro (Domkaio)
