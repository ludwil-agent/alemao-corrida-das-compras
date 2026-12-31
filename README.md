# 🐶🛒 ALEMÃO — A Corrida das Compras

Jogo 3D de navegador: o **Alemão**, mascote da **Rigas Supermercados**, tem
**3 minutos** para pegar os **10 produtos da lista** nos 10 corredores do
supermercado gigante, coletar moedas e tickets e finalizar no **caixa 01**.
Conseguiu no tempo? **Ganha a compra!** O tempo acabou? A compra é por conta dele.

## ▶️ Jogar
**https://ludwil-agent.github.io/alemao-corrida-das-compras/**
(publicado em 31/12/2026 com o ok do Wilson, para ele testar)

## Como jogar
- **Celular:** joystick redondo para virar e só dois botões — **ANDAR** e, em
  cima dele, **RÁPIDO** (igual ao jogo do gatinho).
- **Computador:** WASD/setas, Shift = rápido, M = mapa, L = lista.
- A **lista é aleatória e espalhada** a cada partida, com saltos grandes entre
  corredores; o último item fica bem longe do caixa, para vir rasgando até lá.
  Você começa livre, de cara para o primeiro corredor.
- Siga a **linha do GPS** no chão e o mini mapa; o produto da lista pisca com
  seta e feixe de luz. Passe por ele para pegar.
- Cronômetro: amarelo aos 60s, vermelho aos 30s, alerta nos 10s finais — e ele
  **não para** nem na fila do caixa.

## O que tem na fase 1
Supermercado gigante e bem amplo, como uma cidade, com corredores largos e
10 corredores identificados (mercearia, doces, bebidas,
laticínios, açougue, hortifrúti, congelados, higiene, limpeza, padaria e café),
clientes circulando, funcionários repondo, freezers, placas de oferta, moedas
douradas e tickets de desconto, fila e leitura de produtos no caixa 01, telas
de vitória e derrota com saldo/dívida salvos no aparelho, português primeiro com
botão PT/EN, áudio sintetizado com botão de volume e qualidade adaptativa
AUTO/ULTRA/ALTO/LEVE para celular fraco.

## Rodar localmente
Abra `index.html` num servidor local simples, por exemplo:
`python3 -m http.server` e acesse `http://localhost:8000`.
Testes da lógica: `node tests/logic.test.mjs`.

## Créditos e licença
Desenhado e dirigido por **Wilson de Jesus (Ludwil Unity)**, feito com
assistência de IA. Código sob **PolyForm Noncommercial 1.0.0** (ver LICENSE e
NOTICE.md). Apoio voluntário: https://ko-fi.com/ludwilunity
