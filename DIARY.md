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

## Próximos passos (aguardando Wilson)
1. Wilson jogar pelo link e aprovar/ajustar.
2. Vitrines (AI Lounge etc.) só depois do ok dele.
3. Fase 2 quando ele quiser (estrutura já preparada).
