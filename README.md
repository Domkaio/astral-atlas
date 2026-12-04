# Astral Atlas v1.1 — Observatório 3D

## Navegação por escalas (zoom contínuo)
Afaste a câmera e o sistema encolhe → aparece a **Via Láctea** (inclinada ~60° em relação ao plano do Sistema Solar, com o Sol no centro da cena) → depois o **Grupo Local** (Andrômeda, Triângulo, Nuvens de Magalhães em posições reais a partir de coordenadas galácticas e distâncias publicadas). Aproxime-se de um astro (role sobre ele) e a câmera passa a **orbitá-lo** com texturas de alta resolução geradas sob demanda (relevo, brilho oceânico na Terra, Grande Mancha Vermelha em Júpiter). Afastar de um corpo devolve à visão do sistema. Atalhos: trilha de escalas à esquerda, breadcrumbs clicáveis, teclas 1/2/3, Esc.

## Texturas e gráficos (v1.1)
Ruído de gradiente (Perlin) com fbm/crateras/cristas em vez de ruído de valor. Terra com biomas, oceanos rasos/profundos, calotas, nuvens e brilho solar nos oceanos; Júpiter com Grande Mancha Vermelha e ovais; Netuno com cirros e mancha escura; Vênus e Marte com padrões próprios; corpos rochosos com crateras reais e relevo (bump map); Plutão com a região em coração; Io e Europa com aparência própria; anéis de Saturno com divisões (Cassini/Encke) e ringlets; atmosfera que ilumina só o lado voltado ao Sol.
A textura inicial é leve; ao aproximar-se do astro ela é refinada em etapas sem travar a tela. A resolução final depende de **Ajustes > Qualidade** (Baixa 512, Média 1024, Alta 2048).

## Recursos
Posições em tempo real (Kepler + inclinações), controle de velocidade/pausa/data, luas com nomes (Júpiter, Saturno, Urano, Netuno, Plutão…), busca (inclui luas), catálogo com filtro e favoritos, ajustes (qualidade, reduzir movimento, cursor), toque (arrastar/pinça).


Autor: João Castro (Domkaio)
