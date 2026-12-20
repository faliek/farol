// Product catalog. `null` price means "Sob consulta" (price on request).
const WHATSAPP_NUMBER = "5562998061602";

const SIZES = Object.freeze(["2 ml", "3 ml", "4 ml", "5 ml", "10 ml", "Frasco"]);

const PRODUCTS = Object.freeze({
  "carioca": Object.freeze({
    id: "carioca",
    name: "Carioca",
    brand: "Granado",
    prices: Object.freeze({
      "2 ml": 19.9,
      "3 ml": 27.9,
      "4 ml": 34.9,
      "5 ml": 42.9,
      "10 ml": 79.9,
      "Frasco": null,
    }),
  }),
  "acqua-di-gio-parfum": Object.freeze({
    id: "acqua-di-gio-parfum",
    name: "Acqua di Gio Parfum",
    brand: "Giorgio Armani",
    prices: Object.freeze({
      "2 ml": 32.9,
      "3 ml": 42.9,
      "4 ml": 52.9,
      "5 ml": 62.9,
      "10 ml": 114.9,
      "Frasco": null,
    }),
  }),
  "armani-code-parfum": Object.freeze({
    id: "armani-code-parfum",
    name: "Armani Code Parfum",
    brand: "Giorgio Armani",
    prices: Object.freeze({
      "2 ml": 34.9,
      "3 ml": 44.9,
      "4 ml": 54.9,
      "5 ml": 64.9,
      "10 ml": 119.9,
      "Frasco": null,
    }),
  }),
  "bossa": Object.freeze({
    id: "bossa",
    name: "Bossa",
    brand: "Granado",
    prices: Object.freeze({
      "2 ml": 19.9,
      "3 ml": 27.9,
      "4 ml": 34.9,
      "5 ml": 42.9,
      "10 ml": 79.9,
      "Frasco": null,
    }),
  }),
  "ck-one": Object.freeze({
    id: "ck-one",
    name: "CK One",
    brand: "Calvin Klein",
    prices: Object.freeze({
      "2 ml": 16.9,
      "3 ml": 22.9,
      "4 ml": 28.9,
      "5 ml": 34.9,
      "10 ml": 64.9,
      "Frasco": null,
    }),
  }),
  "stronger-with-you-intensely": Object.freeze({
    id: "stronger-with-you-intensely",
    name: "Stronger With You Intensely",
    brand: "Emporio Armani",
    prices: Object.freeze({
      "2 ml": 34.9,
      "3 ml": 44.9,
      "4 ml": 54.9,
      "5 ml": 64.9,
      "10 ml": 119.9,
      "Frasco": null,
    }),
  }),
  "ck-be": Object.freeze({
    id: "ck-be",
    name: "CK Be",
    brand: "Calvin Klein",
    prices: Object.freeze({
      "2 ml": 16.9,
      "3 ml": 22.9,
      "4 ml": 28.9,
      "5 ml": 34.9,
      "10 ml": 64.9,
      "Frasco": null,
    }),
  }),
  "versace-pour-homme": Object.freeze({
    id: "versace-pour-homme",
    name: "Versace Pour Homme",
    brand: "Versace",
    prices: Object.freeze({
      "2 ml": 26.9,
      "3 ml": 35.9,
      "4 ml": 44.9,
      "5 ml": 52.9,
      "10 ml": 96.9,
      "Frasco": null,
    }),
  }),
});

// Featured cards displayed on the home page (all initialized at 2 ml).
const HOME_CARDS = Object.freeze([
  Object.freeze({ id: "carioca", size: "2 ml" }),
  Object.freeze({ id: "acqua-di-gio-parfum", size: "2 ml" }),
  Object.freeze({ id: "armani-code-parfum", size: "2 ml" }),
  Object.freeze({ id: "bossa", size: "2 ml" }),
  Object.freeze({ id: "ck-one", size: "2 ml" }),
  Object.freeze({ id: "stronger-with-you-intensely", size: "2 ml" }),
  Object.freeze({ id: "ck-be", size: "2 ml" }),
  Object.freeze({ id: "versace-pour-homme", size: "2 ml" }),
]);
