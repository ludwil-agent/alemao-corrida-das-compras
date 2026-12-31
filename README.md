# 🐶🛒 ALEMÃO — A Corrida das Compras

Jogo 3D de navegador: o **Alemão**, mascote da **Rigas Supermercados**, tem
**3 minutos** para pegar os **10 produtos da lista** nos 10 corredores do
supermercado gigante, coletar moedas e tickets e finalizar no **caixa 01**.
Conseguiu no tempo? **Ganha a compra!** O tempo acabou? A compra é por conta dele.

## ▶️ Jogar
**https://ludwil-agent.github.io/alemao-corrida-das-compras/**
(publicado em 31/12/2026 com o ok do Wilson, para ele testar)

## Como jogar
- **Celular:** joystick redondo anda para **frente, trás e para os lados**;
  **ANDAR** e, em cima dele, **RÁPIDO** são a velocidade (igual ao jogo do
  gatinho). Soltar tudo para com freio suave. **Arraste a tela para girar a
  câmera** e ver o mercado e o rostinho dele.
- **Computador:** WASD/setas nas quatro direções, Shift = rápido, E = pegar,
  M = mapa, L = lista.
- A **lista é aleatória e espalhada** a cada partida, com saltos grandes entre
  corredores; o último item fica bem longe do caixa, para vir rasgando até lá.
  Você começa livre, de cara para o primeiro corredor.
- Siga a **linha do GPS** no chão e o mini mapa; o produto da lista pisca com
  seta e feixe de luz. **Pare no lugar certo e toque PEGAR!** — ele estica a
  mãozinha, toca no produto e ele vai para o carrinho.
- **Tela limpa:** a lista nasce recolhida num quadradinho pequeno escrito
  **Lista/List** no topo; toque para abrir e ver o que falta, toque de novo
  para recolher. O mini mapa fica com **50% de opacidade** e os outros
  painéis/ferramentas são translúcidos, para ver mais o jogo.
- Ele **conversa em balõezinhos**: reclama do tempo, pede para acelerar no
  caixa e pede licença com educação a quem está no caminho.
- **Inglês primeiro**, com bandeirinhas 🇺🇸/🇧🇷 trocando tudo.
- Cronômetro: amarelo aos 60s, vermelho aos 30s, alerta nos 10s finais — e ele
  **não para** nem na fila do caixa.

## Visual cinematográfico (prompt mestre do Wilson, 31/12/2026)
Transformação visual sobre o jogo existente, sem remover funcionalidades:
personagem orgânico pela referência oficial (orelhas pontudas rosadas por
dentro, olhos castanhos, focinho rosado, polo Rigas com gola/mangas marinho,
cinto com fivela, tênis de biqueira branca), materiais PBR aproximados
(rugosidade/metal/pelo/tecido/emissivo), iluminação de 3 pontos com reflexo
de ambiente e tonemap, vidro transparente nos freezers, piso polido,
decoração, pessoas arredondadas com braços animados, poeira na luz e
qualidade adaptativa para celular fraco.

## O que tem na fase 1
Supermercado gigante e bem amplo, como uma cidade, com corredores largos e
10 corredores identificados (mercearia, doces, bebidas,
laticínios, açougue, hortifrúti, congelados, higiene, limpeza, padaria e café),
clientes circulando, funcionários repondo, freezers, placas de oferta, moedas
douradas e tickets de desconto, fila e leitura de produtos no caixa 01, telas
de vitória e derrota com saldo/dívida salvos no aparelho, inglês primeiro com
bandeirinhas 🇺🇸/🇧🇷, áudio sintetizado com botão de volume e qualidade adaptativa
AUTO/ULTRA/ALTO/LEVE para celular fraco.

## Rodar localmente
Abra `index.html` num servidor local simples, por exemplo:
`python3 -m http.server` e acesse `http://localhost:8000`.
Testes da lógica: `node tests/logic.test.mjs`.

## Créditos e licença
Desenhado e dirigido por **Wilson de Jesus (Ludwil Unity)**, feito com
assistência de IA. Código sob **PolyForm Noncommercial 1.0.0** (ver LICENSE e
NOTICE.md). Apoio voluntário: https://ko-fi.com/ludwilunity
