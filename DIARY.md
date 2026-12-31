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

## Próximos passos (aguardando Wilson)
1. Wilson jogar a versão nova e aprovar/ajustar.
2. Vitrines (AI Lounge etc.) só depois do ok dele.
3. Fase 2 quando ele quiser (estrutura já preparada).
