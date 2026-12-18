// Catálogo fictício. Edite aqui nomes, marcas e preços.
// preco: valor em reais por tamanho. `null` = "Sob consulta".
const WHATSAPP_NUMERO = "5562998061602";

const TAMANHOS = ["2 ml", "3 ml", "4 ml", "5 ml", "10 ml", "Frasco"];

const PRODUTOS = {
  bossa: {
    id: "bossa",
    nome: "Bossa",
    marca: "Granado",
    precos: {
      "2 ml": 19.9,
      "3 ml": 27.9,
      "4 ml": 35.9,
      "5 ml": 42.9,
      "10 ml": 79.9,
      "Frasco": null,
    },
  },
  "acqua-di-gio": {
    id: "acqua-di-gio",
    nome: "Acqua di Gio",
    marca: "Armani",
    precos: {
      "2 ml": 29.9,
      "3 ml": 39.9,
      "4 ml": 49.9,
      "5 ml": 59.9,
      "10 ml": 109.9,
      "Frasco": null,
    },
  },
};

// Cards exibidos na home (duplicados só para preencher a página, como no Figma).
const HOME_CARDS = [
  { id: "bossa", tamanho: "2 ml" },
  { id: "acqua-di-gio", tamanho: "2 ml" },
  { id: "acqua-di-gio", tamanho: "4 ml" },
  { id: "bossa", tamanho: "Frasco" },
];
