Jogo desenvolvido em Novembro de 2021 para ilustrar alguns conceitos de uma matéria eletiva sobre negociação,
feito utilizando TypeScript e produzindo gráficos através de chamadas à API do HTML Canvas.

# Negocie para vencer 💵💰💲!

No jogo, você começa com 30 moedas e tem como objetivo chegar a 10 mil para ser declarado vencedor. Para isso, você deve negociar.

Na loja são encontrados itens a venda, e ao escolher um você é direcionado ao minigame de negociação.
Uma barra exibe um intervalo de valores possíveis, com uma região em verde que representa a zona de possível acordo.
Propor um valor abaixo da região fará com que o vendedor recuse sua oferta por ser baixa de mais, enquanto você, como comprador,
não se disporia a pagar um valor acima daquela faixa. Logo, você deve apertar a barra de espaço enquanto o cursor estiver na
região verde, isto é, em um valor que ambos os negociadores considerariam aceitável.
Mas, é claro, quanto mais à esquerda na barra melhor a oferta, pois te fará pagar menos.
O jogador tem três tentativas de acertar, e a negociação se
encerrará como fracassada se forem mal-sucedidas.

Em posse de alguns itens, é possível selecioná-los no inventário para buscar um comprador. Ao fazer isso, o jogador retorna
ao minigame de negociação, mas com os papéis invertidos: para maximizar os lucros, é útil tentar parar o cursor em movimento
quando estiver o mais à direita possível da zona de possível acordo. No entanto, se perder as três tentativas, o item é
considerado sem valor, e o investimento feito nele não poderá ser recuperado.

Na sua jornada de investimentos, você encontrará de itens cotidianos, como um lápis ou uma maçã, a mercadorias inusitadas
(ouvi dizer que você pode ter o seu próprio arco-íris!).

Jogue [aqui](https://emoji-market.netlify.app)

