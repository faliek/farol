(function () {
  // Dados fictícios. Mais tarde esta lista passa a vir de um JSON ou de uma planilha.
  var PRODUTOS = {
    "bossa":        { nome: "Bossa",        marca: "Granado", precos: { 2: 19.90, 3: 27.90, 4: 34.90, 5: 42.90, 10: 79.90 } },
    "acqua-di-gio": { nome: "Acqua di Gio", marca: "Armani",  precos: { 2: 29.90, 3: 39.90, 4: 49.90, 5: 59.90, 10: 109.90 } }
  };

  // Mesma ordem e mesmos estados selecionados do frame do Figma.
  var VITRINE = [
    { produto: "bossa",        volume: "2" },
    { produto: "acqua-di-gio", volume: "2" },
    { produto: "acqua-di-gio", volume: "4" },
    { produto: "bossa",        volume: "frasco" }
  ];

  var LINHAS = [["2", "3", "4"], ["5", "10", "frasco"]];

  var moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  var rotulo = function (v) { return v === "frasco" ? "Frasco" : v + " ml"; };

  function precoHTML(p, vol) {
    if (vol === "frasco" || p.precos[vol] == null) {
      return '<span class="v">Sob consulta</span><span class="u"> / Frasco</span>';
    }
    return '<span class="v">' + moeda.format(p.precos[vol]) + '</span><span class="u"> / ' + vol + " ml</span>";
  }

  function chipHTML(v, selecionado) {
    return '<button type="button" class="chip" role="radio" data-vol="' + v + '" aria-checked="' + selecionado + '">' +
           '<span class="chip-text"><span>' + rotulo(v) + '</span><span class="ghost" aria-hidden="true">' + rotulo(v) + '</span></span></button>';
  }

  function cardHTML(item) {
    var p = PRODUTOS[item.produto];
    var linhas = LINHAS.map(function (l) {
      return '<div class="row">' + l.map(function (v) { return chipHTML(v, v === item.volume); }).join("") + "</div>";
    }).join("");
    return '<li class="card" data-produto="' + item.produto + '">' +
      '<div class="photo" role="img" aria-label="Foto de ' + p.nome + ' em breve"></div>' +
      '<h2 class="name t">' + p.nome + "</h2>" +
      '<p class="brand t">' + p.marca + "</p>" +
      '<div class="rule"></div>' +
      '<p class="price t" aria-live="polite">' + precoHTML(p, item.volume) + "</p>" +
      '<div class="chips" role="radiogroup" aria-label="Volume de ' + p.nome + '">' + linhas + "</div>" +
      "</li>";
  }

  var grid = document.getElementById("catalogo");
  grid.innerHTML = VITRINE.map(cardHTML).join("");

  grid.addEventListener("click", function (e) {
    var chip = e.target.closest(".chip");
    if (!chip) return;
    var card = chip.closest(".card");
    var p = PRODUTOS[card.dataset.produto];
    card.querySelectorAll(".chip").forEach(function (c) {
      c.setAttribute("aria-checked", c === chip ? "true" : "false");
    });
    card.querySelector(".price").innerHTML = precoHTML(p, chip.dataset.vol);
  });
})();
