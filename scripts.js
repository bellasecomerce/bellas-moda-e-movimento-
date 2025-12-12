// Configurações iniciais: trocar número da loja e (opcional) link de pagamento
const SHOP_PHONE = "+55 11 9XXXX-XXXX"; // <-- substitua pelo WhatsApp da sua mãe (com DDI +55 e DDD)
const PAYMENT_LINK_PLACEHOLDER = "https://seulinkdepagamento.com/COLE_AQUI"; // <-- quando a mãe tiver um link, cole aqui

// Produtos iniciais (exemplos). Troque fotos/nomes/preços conforme quiser.
const PRODUCTS = [
  { id: "p1", category: "Lingerie", name: "Conjunto Delicado - Renda", price: 89.90, img: "" },
  { id: "p2", category: "Fitness", name: "Legging Compressiva", price: 129.90, img: "" },
  { id: "p3", category: "Pijamas", name: "Pijama Algodão - Confort", price: 79.90, img: "" },
  { id: "p4", category: "Moda Praia", name: "Biquíni Nó - Estampa", price: 99.90, img: "" },
  { id: "p5", category: "Casual", name: "Vestido Casual Midi", price: 149.90, img: "" },
  { id: "p6", category: "Lingerie", name: "Sutiã Sustentação", price: 99.90, img: "" },
  { id: "p7", category: "Fitness", name: "Top de Treino Reforçado", price: 69.90, img: "" },
  { id: "p8", category: "Pijamas", name: "Short & Camiseta Relax", price: 59.90, img: "" }
];

document.addEventListener("DOMContentLoaded", () => {
  // informação ano e telefone visíveis
  document.getElementById("year").textContent = new Date().getFullYear();
  document.getElementById("shop-phone-display").textContent = SHOP_PHONE;

  // render products
  const grid = document.getElementById("product-grid");
  PRODUCTS.forEach(p => {
    const card = document.createElement("div");
    card.className = "product";
    card.innerHTML = `
      <div class="img">${p.img ? `<img src="${p.img}" alt="${p.name}" />` : '<div style="padding:10px">Foto</div>'}</div>
      <h4>${p.name}</h4>
      <p class="cat">${p.category}</p>
      <div class="price">R$ ${p.price.toFixed(2).replace(".",",")}</div>
      <div class="actions">
        <button class="btn btn-primary add-to-cart" data-id="${p.id}">Adicionar</button>
        <button class="btn btn-secondary" onclick="quickView('${p.id}')">Ver</button>
      </div>
    `;
    grid.appendChild(card);
  });

  // cart button
  const cartBtn = document.getElementById("cart-button");
  cartBtn.addEventListener("click", () => openCart());

  // add-to-cart handlers
  document.querySelectorAll(".add-to-cart").forEach(b => {
    b.addEventListener("click", (e) => {
      const id = e.currentTarget.getAttribute("data-id");
      addToCart(id, 1);
    });
  });

  // init cart from localStorage
  loadCart();
  updateCartCount();
});

// ---------- Cart logic ----------
let CART = {}; // { productId: qty }

function saveCart(){
  localStorage.setItem("bellas_cart", JSON.stringify(CART));
}

function loadCart(){
  const raw = localStorage.getItem("bellas_cart");
  if(raw){
    try { CART = JSON.parse(raw); } catch(e){ CART = {}; }
  } else CART = {};
}

function addToCart(id, qty=1){
  if(!CART[id]) CART[id] = 0;
  CART[id] += qty;
  saveCart();
  updateCartCount();
  openCart();
}

function removeFromCart(id){
  delete CART[id];
  saveCart();
  renderCartItems();
  updateCartCount();
}

function changeQty(id, qty){
  if(qty <= 0) removeFromCart(id);
  else CART[id] = qty;
  saveCart();
  renderCartItems();
  updateCartCount();
}

function updateCartCount(){
  const count = Object.values(CART).reduce((a,b)=>a+b,0);
  document.getElementById("cart-count").textContent = count;
  document.querySelector("#cart-button").setAttribute("aria-label", `Carrinho (${count})`);
}

// ---------- Cart modal UI ----------
function openCart(){
  renderCartItems();
  const modal = document.getElementById("cart-modal");
  modal.classList.remove("hidden");
  modal.setAttribute("aria-hidden", "false");
  document.getElementById("close-cart").addEventListener("click", closeCart);
  // checkout form submit
  document.getElementById("checkout-form").addEventListener("submit", handleCheckout);
  document.getElementById("pay-link-btn").addEventListener("click", generatePaymentLink);
}

function closeCart(){
  const modal = document.getElementById("cart-modal");
  modal.classList.add("hidden");
  modal.setAttribute("aria-hidden", "true");
}

function renderCartItems(){
  const container = document.getElementById("cart-items");
  container.innerHTML = "";
  let subtotal = 0;
  if(Object.keys(CART).length === 0){
    container.innerHTML = "<p>Seu carrinho está vazio.</p>";
  } else {
    for(const id of Object.keys(CART)){
      const prod = PRODUCTS.find(p => p.id === id);
      const qty = CART[id];
      const lineTotal = prod.price * qty;
      subtotal += lineTotal;
      const div = document.createElement("div");
      div.className = "cart-item";
      div.innerHTML = `
        <div class="thumb">${prod.img ? `<img src="${prod.img}" alt="${prod.name}" />` : 'Foto'}</div>
        <div class="meta">
          <div><strong>${prod.name}</strong></div>
          <div>R$ ${prod.price.toFixed(2).replace(".",",")} x <span class="qty">${qty}</span></div>
          <div class="qty-controls">
            <button class="btn" onclick="changeQty('${id}', ${qty - 1})">-</button>
            <button class="btn" onclick="changeQty('${id}', ${qty + 1})">+</button>
            <button class="btn" onclick="removeFromCart('${id}')">Remover</button>
          </div>
        </div>
      `;
      container.appendChild(div);
    }
  }
  document.getElementById("cart-subtotal").textContent = `R$ ${subtotal.toFixed(2).replace(".",",")}`;
}

// ---------- Checkout ----------

function handleCheckout(event){
  event.preventDefault();
  const form = event.target;
  const data = {
    name: form.customerName.value.trim(),
    address: form.address.value.trim(),
    shipping: form.shipping.value
  };
  if(!data.name){
    alert("Por favor preencha o nome.");
    return;
  }
  // monta resumo do pedido
  const items = Object.keys(CART).map(id => {
    const p = PRODUCTS.find(x => x.id === id);
    return `${p.name} (x${CART[id]}) - R$ ${ (p.price * CART[id]).toFixed(2).replace(".",",") }`;
  }).join("\n");
  const subtotal = Object.keys(CART).reduce((s, id) => {
    const p = PRODUCTS.find(x => x.id === id);
    return s + p.price * CART[id];
  }, 0);

  let message = `Olá, sou *${data.name}*.\nGostaria de fazer um pedido:\n\n${items}\n\nSubtotal: R$ ${subtotal.toFixed(2).replace(".",",")}\nForma de envio: ${data.shipping}\n`;
  if(data.address) message += `Endereço: ${data.address}\n`;
  message += `\nPode confirmar, por favor?`;

  // abre WhatsApp (web/APP)
  const phone = encodeURIComponent(SHOP_PHONE.replace(/\s/g,""));
  const text = encodeURIComponent(message);
  const waUrl = `https://api.whatsapp.com/send?phone=${phone}&text=${text}`;
  window.open(waUrl, "_blank");
}

function generatePaymentLink(){
  // esta função ajuda a colher um pedido e gerar instrução para pagamento
  // se PAYMENT_LINK_PLACEHOLDER for atualizado para um link real, vamos abrir ele
  if(PAYMENT_LINK_PLACEHOLDER && !PAYMENT_LINK_PLACEHOLDER.includes("COLE_AQUI")){
    window.open(PAYMENT_LINK_PLACEHOLDER, "_blank");
    return;
  }
  // se ainda é placeholder, gera uma mensagem com instruções para a dona da loja
  let items = Object.keys(CART).map(id => {
    const p = PRODUCTS.find(x => x.id === id);
    return `${p.name} (x${CART[id]}) - R$ ${(p.price * CART[id]).toFixed(2).replace(".",",")}`;
  }).join("\n");
  const subtotal = Object.keys(CART).reduce((s, id) => {
    const p = PRODUCTS.find(x => x.id === id);
    return s + p.price * CART[id];
  }, 0);

  const adminMessage = `Pedido para gerar link de pagamento:\n\n${items}\n\nSubtotal: R$ ${subtotal.toFixed(2).replace(".",",")}\n\nObservação: Cole o link de pagamento no PAYMENT_LINK_PLACEHOLDER no arquivo scripts.js`;
  alert("Ainda não há link de pagamento configurado. Mostre esta mensagem pra dona da loja:\n\n" + adminMessage);
}
