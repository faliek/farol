// Product catalog. `null` price means "Sob consulta" (price on request).
const WHATSAPP_NUMBER = "5562998061602";

const SIZES = ["2 ml", "3 ml", "4 ml", "5 ml", "10 ml", "Frasco"];

const PRODUCTS = {
  bossa: {
    id: "bossa",
    name: "Bossa",
    brand: "Granado",
    prices: {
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
    name: "Acqua di Gio",
    brand: "Armani",
    prices: {
      "2 ml": 29.9,
      "3 ml": 39.9,
      "4 ml": 49.9,
      "5 ml": 59.9,
      "10 ml": 109.9,
      "Frasco": null,
    },
  },
};

// Featured cards displayed on the home page (all initialized at 2 ml).
const HOME_CARDS = [
  { id: "bossa", size: "2 ml" },
  { id: "acqua-di-gio", size: "2 ml" },
  { id: "acqua-di-gio", size: "2 ml" },
  { id: "bossa", size: "2 ml" },
];
