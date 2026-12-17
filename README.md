# FAROL

Catálogo de decants de perfumes da FAROL. Site estático (HTML, CSS e JavaScript, sem build) com pedidos feitos pelo WhatsApp.

Este repositório tem, por enquanto, só a **home** (catálogo), replicada do layout do Figma. Os dados são fictícios.

## Como rodar

Abra o `index.html` no navegador, ou sirva a pasta com qualquer servidor estático:

```bash
npx serve .
```

A fonte (Funnel Sans) vem do Google Fonts, então é preciso internet para vê-la.

## Estrutura

```
index.html                 página da home
assets/
  css/styles.css           estilos (tokens de cor e tipografia no :root)
  js/catalogo.js           dados dos produtos e comportamento dos chips de volume
  brand/farol-logo.svg     logo
  brand/farol-symbol.svg   símbolo do rodapé
```

## O que já funciona

- Grade de produtos com foto (placeholder cinza), marca, nome, preço e chips de volume.
- Tocar num chip troca o volume daquele card e atualiza o preço. "Frasco" mostra "Sob consulta".
- Rodapé com a região de atendimento.

## Onde editar

- **Produtos e preços:** a lista `PRODUTOS` no começo de `assets/js/catalogo.js`. Os valores atuais são de exemplo.
- **Quais cards aparecem e o volume inicial de cada um:** a lista `VITRINE`, no mesmo arquivo.
- **Cores e medidas:** as variáveis no `:root` de `assets/css/styles.css`.
- **Fotos:** hoje são blocos cinza. Quando as imagens chegarem, o bloco `.photo` de cada card passa a receber uma `<img>`.

## Próximos passos

- Tela da sacola (botão "Sacola" ainda não abre nada).
- Fotos reais dos perfumes e dados reais.
- Mensagem de pedido montada automaticamente para o WhatsApp.
