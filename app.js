// Lógica compartilhada: carrinho (localStorage), formatação, cabeçalho e WhatsApp.
const CHAVE_CARRINHO = "farol_carrinho";

function lerCarrinho() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_CARRINHO)) || [];
  } catch (e) {
    return [];
  }
}

function salvarCarrinho(itens) {
  localStorage.setItem(CHAVE_CARRINHO, JSON.stringify(itens));
}

function adicionarAoCarrinho(id, tamanho) {
  const itens = lerCarrinho();
  const existente = itens.find((i) => i.id === id && i.tamanho === tamanho);
  if (existente) existente.qtd += 1;
  else itens.push({ id, tamanho, qtd: 1 });
  salvarCarrinho(itens);
}

function removerDoCarrinho(indice) {
  const itens = lerCarrinho();
  itens.splice(indice, 1);
  salvarCarrinho(itens);
}

function totalDeItens() {
  return lerCarrinho().reduce((soma, i) => soma + i.qtd, 0);
}

function formatarPreco(valor) {
  return "R$ " + valor.toFixed(2).replace(".", ",");
}

function atualizarContadorSacola() {
  const el = document.getElementById("sacola-link");
  if (!el) return;
  const n = totalDeItens();
  el.textContent = n > 0 ? `Sacola (${n})` : "Sacola";
}

function montarMensagemWhatsApp() {
  const itens = lerCarrinho();
  let total = 0;
  let temConsulta = false;
  const linhas = itens.map((i) => {
    const p = PRODUTOS[i.id];
    const preco = p.precos[i.tamanho];
    const nome = `${p.nome} - ${p.marca} (${i.tamanho})`;
    if (preco === null) {
      temConsulta = true;
      return `• ${i.qtd}x ${nome} - sob consulta`;
    }
    total += preco * i.qtd;
    return `• ${i.qtd}x ${nome} - ${formatarPreco(preco)} un.`;
  });
  let msg = "Olá! Gostaria de fazer um pedido de decants:\n\n" + linhas.join("\n");
  msg += `\n\nValor total: ${formatarPreco(total)}`;
  if (temConsulta) msg += " (+ itens sob consulta)";
  return msg;
}

function urlWhatsApp() {
  return `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(montarMensagemWhatsApp())}`;
}

document.addEventListener("DOMContentLoaded", atualizarContadorSacola);
