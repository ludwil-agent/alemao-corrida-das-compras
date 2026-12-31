# Diário — ALEMÃO: A Corrida das Compras

## 31/12/2026 — nascimento do projeto
- Wilson mandou o prompt completo do jogo (guardado em `PROMPT-DO-WILSON.md`) e a
  imagem oficial do Alemão (`alemao-referencia.png`): cachorro branco de orelhas
  pontudas rosadas por dentro, focinho rosado, olhos castanhos, uniforme azul
  Rigas Supermercados, joinha.
- Mandou também imagem de referência do mercado e dos botões/HUD (supermercado 3D
  amplo, piso azul-turquesa reflexivo, placas de oferta, lista de compras no
  canto, cronômetro no topo, medidor de boost) pedindo a mesma qualidade do
  personagem e do mercado, e a mesma qualidade/resolução do Crazy Cat Courier.
- Nome aprovado por Wilson: **ALEMÃO — A CORRIDA DAS COMPRAS**.
- **Ordem dele: construir e testar localmente, NÃO publicar no GitHub até o ok
  dele** ("Esse projeto ainda não").

## Fase 1 construída (local)
- Motor 3D próprio em WebGL (sem bibliotecas): luz cinematográfica, sombras de
  contato, reflexos no piso, qualidade adaptativa AUTO/ULTRA/ALTO/LEVE.
- Supermercado gigante: 10 corredores com cor e placa próprias, prateleiras
  cheias, freezers, clientes, funcionários, operadores, placas de oferta,
  paletes, carrinhos espalhados, identidade Rigas.
- Alemão em blocos/esferas com uniforme e logotipo, expressões que mudam
  (feliz, concentrado, empolgado, surpreso, ansioso, comemoração, triste de
  orelhas baixas).
- Carrinho dirigível com física, boost com rastros de luz, colisões, GPS com
  caminho no chão + mini mapa, lista de 10 produtos (um por corredor), moedas
  e tickets, cronômetro de 3:00 com alertas, caixa 01 com fila e leitura,
  vitória/derrota com saldo e dívida salvos, PT primeiro com PT/EN, áudio
  sintetizado com volume.
- Testes automatizados da lógica em `tests/logic.test.mjs`; conferência visual
  em tamanho de celular em `screenshots/`.

## 31/12/2026 — publicado no GitHub com o ok do Wilson
- Wilson pediu um link para testar antes de anunciar e deu o ok expresso
  ("Pode publicar no GitHub para eu testar" / "Tem meu ok").
- Repositório público: https://github.com/ludwil-agent/alemao-corrida-das-compras
- Jogar: https://ludwil-agent.github.io/alemao-corrida-das-compras/
- Sem anúncio em vitrines ainda — Wilson testa primeiro.

## 31/12/2026 — feedback do Wilson jogando (mudanças aplicadas e publicadas)
Wilson testou e pediu, com as palavras dele:
- **Controles**: os botões estavam "muito encavalados um em cima do outro".
  Agora é igual ao jogo do gatinho: joystick redondo para esquerda/direita e
  só dois botões redondos — **ANDAR** e, em cima dele, o de **andar rápido**
  (no lugar do booster). Coleta automática ao passar pelo produto.
- **Cachorrinho novo**: ele não gostou do Alemão quadrado ("colagem de cubos")
  e mandou imagem nova (`alemao-novo-referencia.jpg`): cachorrinho fofo
  arredondado e orgânico, cabeça grande branca, olhinhos pretos redondos,
  narizinho preto, bochechas rosadas, jardineira azul-celeste com botões
  dourados. Ajuste dele logo depois: **orelhas brancas** (na imagem eram
  azul-escuras), "igualzinho". Identidade/uniforme Rigas e nome Alemão mantidos.
- **Mercado mais amplo**: "como se fosse uma cidade mesmo, igual nas ruas do
  jogo do gatinho" — corredores bem largos, uma prateleira longe da outra,
  visual mais realista e orgânico (produtos redondos, pontas de gôndola e
  pilares arredondados, superfícies lisinhas), mantendo luz/sombra/reflexo.
- **Início livre**: nada de começar travado de frente para um caixa; começa de
  cara para o primeiro corredor da lista, caixa no mapa bem no finalzinho.
- **Lista aleatória**: nada de ordem corredor a corredor; a lista apita onde
  buscar, bem espalhado (saltos de 4+ corredores), e o último item bem longe
  do caixa 01 para vir rasgando até lá. Velocidades recalibradas (ANDAR 15,
  RÁPIDO 24) para continuar vencível nos 3 minutos: percurso típico medido
  ~1.204u ≈ 140s a 10 u/s de média conservadora, pior sorteado ~160s.
- Testes atualizados: 44/44. Capturas novas em `screenshots/` (menu, início,
  corredor, produto, cachorrinho de perto, caixa, vitória, derrota).

## 31/12/2026 — segundo feedback do Wilson jogando (14:56, aplicado e publicado)
Wilson testou a versão nova e pediu mais, com as palavras dele:
- **Movimento para todos os lados**: "ele só vai pra frente, eu quero que ele
  vai pros lados também" — joystick redondo agora aponta a direção (frente,
  trás, esquerda, direita) relativa à câmera; **ANDAR** e **RÁPIDO** em cima
  são a velocidade; soltar tudo para com freio suave (o "parar" dele).
  WASD/setas nas quatro direções. Segurar p/ o lado não gira a câmera junto
  (defeito achado no teste dirigindo e corrigido).
- **Câmera que gira**: arrastar a tela gira ao redor dele para ver o resto do
  mercado, o rostinho dele e os materiais nas prateleiras; encurta sem
  atravessar prateleira/parede e volta a acompanhar atrás andando p/ frente.
- **Mais espaço**: mercado ainda maior (192×124), corredores com 10,5 de
  largura livre, prateleiras bem distantes e fundo/frente bem espaçoso para
  virar p/ esquerda/direita no fim do corredor.
- **Pegar tocando**: nada de passar perto e pegar. Ele para no lugar certo,
  o botão redondo **PEGAR!** aparece (ou toque no produto brilhando), ele
  estica a mãozinha, toca com brilho/som e o produto voa para o carrinho.
- **Lista bem doida**: continua aleatória e espalhada, indo e voltando entre
  corredores, último item longe do caixa. Velocidades ANDAR 19 / RÁPIDO 30;
  percurso típico ~1.436u ≈ 144s, pior sorteado ~166s — vencível nos 3 min.
- **Inglês primeiro com bandeirinhas**: a página inicial/história vem em
  inglês; 🇺🇸 = tudo em inglês, 🇧🇷 = tudo em português (menu, história, HUD,
  botões, balões, vitória/derrota, placas).
- **Balõezinhos dele conversando**: sobre a cabecinha, com latidinho —
  "estou sufocado", "preciso acelerar", o tempo real que falta aos 60/30/10s,
  no caixa pedindo para acelerar e, com alguém no caminho, "com licença, dá
  espaço pra mim passar?" — para as pessoas entenderem o que acontece.
- Testes: 65/65 automatizados + teste dirigindo de verdade no navegador em
  tamanho de celular (joystick 4 direções, parar, ANDAR/RÁPIDO, câmera
  girando, PEGAR tocando, bandeirinhas, balões). Capturas novas em
  `screenshots/` (menu, início, rosto, balão, pegando, corredor, produto,
  caixa, vitória, derrota, cachorrinho).

## 31/12/2026 — tela limpa a pedido do Wilson (15:22, aplicado e publicado)
Wilson mandou print do celular marcando a lista de compras: "ela está tomando
conta muito da tela do jogo e está incomodando um pouco". Pedido dele:
- **Lista pequenininha**: quadradinho pequeno lá em cima escrito "Lista"
  (inglês: "List"); clicando, ela cresce do jeito que estava, mostrando o
  que falta; clicando de novo, recolhe. Por padrão, recolhida em toda partida
  (o botão lateral 📋 e a tecla L fazem o mesmo).
- **Mini mapa com 50% de opacidade**, para ver o jogo através dele; ele
  acompanha a altura da lista aberta/recolhida.
- **Outras ferramentas discretas/translúcidas**: contadores do topo, objetivo,
  botões laterais (mapa, lista, som, bandeirinhas), medidor de rápido e botão
  de apoio mais transparentes — "deixa a tela bem mais limpa, só pra ver o
  jogo". Cronômetro, joystick, ANDAR/RÁPIDO e PEGAR continuam bem visíveis.
- Testes: 72/72 automatizados + clique real no navegador em 390×844
  (nasce recolhida 82×29, abre para a lista completa, recolhe de novo; mapa
  com opacidade computada 0.5). Capturas `screenshots/hud-clean.png` e
  `screenshots/hud-list-open.png`.

## 31/12/2026 — prompt mestre visual cinematográfico (15:42, aplicado e publicado)
Wilson entregou um prompt mestre de transformação visual com a imagem de
referência oficial do Alemão: "você vai mudar só o visual do jogo... deixar
de ser um visual quadriculado de polígonos e ser mais natural e orgânico".
Regras dele: não criar outro jogo, não apagar o projeto, não remover
funcionalidades, preservar controles e sistemas, implementar de verdade e
testar. O que foi feito sobre o jogo existente:
- **Personagem refeito pela referência oficial reenviada**: cachorro branco,
  orelhas grandes pontudas com interior rosado, olhos castanhos com íris,
  pupila e brilho, focinho rosado modelado com narinas, cabeça levemente
  inclinada, polo azul-celeste com mangas/gola azul-marinho, botões e
  logotipo Rigas no peito e nas costas, calça azul-celeste, cinto marinho
  com fivela prateada, tênis marinho de biqueira branca e cadarços, joinha
  na tela inicial. **Troca registrada**: substitui o cachorrinho fofo de
  orelhas caídas brancas e jardineira do pedido anterior, mantendo o estilo
  arredondado e orgânico, sem cubos.
- **Animação orgânica**: respiração, passada das pernas ao andar, balanço
  das orelhas, rabinho abanando, cabeça inclinada, piscada e expressões.
- **Materiais PBR aproximados por vértice** no motor WebGL próprio:
  rugosidade, metalicidade, pelo/tecido orgânico com sheen e detalhe
  procedural de fios/trama, emissivo. Madeira/papelão foscos, metal das
  prateleiras e do carrinho, vidro transparente dos freezers com produtos
  atrás, piso polido com reflexo, olhos e nariz brilhantes.
- **Iluminação cinematográfica**: luz principal quente, preenchimento frio,
  recorte/sheen, ambiente hemisférico, oclusão de contato aproximada,
  reflexo de ambiente, névoa, tonemap ACES, vinheta suave, luminárias
  emissivas, cones de luz volumétrica leves e poeira suspensa brilhando.
- **Cenário e pessoas**: geometria orgânica (cápsulas e caixas
  arredondadas), decoração (bandeirinhas, balões, plantas penduradas,
  pontas promocionais, círculos coloridos nas entradas), clientes,
  funcionários e operadores arredondados com cabelos variados e braços
  animados. Mercado amplo e corredores largos preservados.
- **Teto honesto**: é o motor WebGL próprio do jogo — sem ray tracing, sem
  sombras dinâmicas de verdade (sombra de contato suave + oclusão
  aproximada), pelo por textura procedural/sheen (não fios individuais) e
  materiais PBR aproximados no shader, para continuar fluido no celular
  fraco com qualidade adaptativa.
- Testes: 80/80 automatizados + teste dirigindo de verdade no navegador em
  tamanho de celular. Capturas novas em `screenshots/`.

## Próximos passos (aguardando Wilson)
1. Wilson jogar a versão nova e aprovar/ajustar.
2. Vitrines (AI Lounge etc.) só depois do ok dele.
3. Fase 2 quando ele quiser (estrutura já preparada).

## Aprimoramento visual guardado para o futuro (pedido do Wilson, 31/12/2026 17:00)

Wilson gostou do visual cinematográfico aplicado e perguntou se é o máximo de realismo sem travar o navegador. Resposta honesta registrada: é o máximo que dá para manter **fluido no celular fraco dele** (qualidade adaptativa, efeitos pesados só no detalhe alto). Forçar mais — sombra dinâmica de verdade, pelo fio a fio, reflexo em tempo real — trava o aparelho e acaba a diversão. Salto grande tipo render de estúdio da imagem de referência o navegador não entrega jogando.

**Guardado para o futuro:** ainda dá para lapidar um pouco mais sem travar, em detalhes pontuais de acabamento:
- rostinho do Alemão mais perto da referência oficial;
- cores e luz;
- textura das embalagens/produtos.

É ganho pequeno de acabamento, não salto de realismo. Fazer só quando Wilson pedir, dizendo onde quer o capricho. O prompt mestre completo está em `PROMPT-MESTRE-VISUAL-CINEMATOGRAFICO.md` e a referência em `alemao-referencia-prompt-mestre.png`, para reaplicar o mesmo padrão em outros jogos quando ele mandar.

## Conserto de perto: olhos, nariz e mãozinha (feedback do Wilson, 31/12/2026 17:16)

Wilson testou no celular e mandou dois prints de perto: a parte preta/brilho
do olho saltava para fora parecendo verruga, as narinas viraram duas
bolinhas para fora, e os dedos estavam estranhos/desproporcionais, com dedo
saindo perto do cotovelo. Pediu olho encaixado/fundo, narina profunda e mão
mais humana, fofinha e gordinha estilo Disney Pixar.

- **Olhos fundos**: nova geometria `cap` (lente rasa rente à superfície).
  Órbita com sombra + branco + íris castanha + pupila + brilho como lentes
  inclinadas seguindo a curvatura da cabeça — de frente continua expressivo,
  de perfil/de perto não salta mais.
- **Narinas profundas**: lente escura rente ao nariz com miolo mais escuro
  (cavidade), nariz um pouco menor e brilho rente (sem bolinha branca).
- **Mãozinha nova**: palma gordinha com almofadinha, 4 dedos proporcionais
  saindo da borda da palma e polegar na lateral interna. Aberta para
  pegar/celebrar; fechada (dedos dobrados + polegar esticado) no joinha —
  agora à frente do peito, legível — e segurando o carrinho.
- **Outros personagens**: clientes/funcionários/operadores com olho fundo
  rente ao rosto, nariz embutido e dedinhos + polegar na palma.
- Cenas de conferência de perto: `?shot=closeup|profile|hand`.
  Capturas `screenshots/closeup.png`, `profile.png`, `hand.png`.
- Testes: 87/87 automatizados.
