let appData = { services: [], blog: [], settings: {}, menu: [] };
let deferredPrompt = null;
let menuCart = {};
let currentMenuCat = "All";

// 1. Apply Branding from config.js
document.documentElement.style.setProperty("--primary", APP_CONFIG.themeColor);
document.documentElement.style.setProperty("--accent", APP_CONFIG.accentColor);
document.title = APP_CONFIG.businessName;
document.getElementById("nav-title").textContent = APP_CONFIG.businessName;
if (APP_CONFIG.logoUrl) document.getElementById("nav-logo").src = APP_CONFIG.logoUrl;
document.getElementById("nav-location").textContent = APP_CONFIG.locationTag;
document.getElementById("hero-name").textContent = APP_CONFIG.businessName;
document.getElementById("hero-tagline").textContent = APP_CONFIG.tagline;
document.getElementById("hero-box").style.backgroundImage = "url('" + APP_CONFIG.heroImage + "')";
document.getElementById("contact-name").textContent = APP_CONFIG.businessName;
document.getElementById("contact-loc").textContent = APP_CONFIG.locationTag;
document.getElementById("call-link").href = "tel:" + APP_CONFIG.phoneNumber;

// Build QR Code & Google Map URLs safely
const qrHost = ["api", "qrserver", "com"].join(".");
const qrEl = document.getElementById("app-qr");
if (qrEl) {
  qrEl.src = "https://" + qrHost + "/v1/create-qr-code/?size=200x200&data=" + encodeURIComponent(window.location.href);
}

const cleanPlace = encodeURIComponent("farouk Gardens Hotel Kayunga Uganda");
const mapHost = ["maps", "google", "com"].join(".");
const mapEl = document.getElementById("map-frame");
if (mapEl) {
  mapEl.src = "https://" + mapHost + "/maps?q=" + cleanPlace + "&t=&z=15&ie=UTF8&iwloc=&output=embed";
}

const dirBtn = document.getElementById("directions-link");
if (dirBtn) {
  dirBtn.href = "https://" + mapHost + "/maps?q=" + cleanPlace;
}

// 2. Fetch Live Data from Google Sheets
async function loadSheetData() {
  const cached = localStorage.getItem("cached_sheet_data");
  if (cached) {
    appData = JSON.parse(cached);
    renderApp();
  }

  try {
    const res = await fetch(APP_CONFIG.API_URL, { cache: "no-store" });
    const freshData = await res.json();
    appData = freshData;
    localStorage.setItem("cached_sheet_data", JSON.stringify(freshData));
    renderApp();
  } catch (err) {
    console.warn("Using offline cache:", err);
  }
}

// 3. Render Sections
function renderApp() {
  if (appData.settings && appData.settings.PromoBanner) {
    const banner = document.getElementById("promo-banner");
    banner.textContent = "✨ " + appData.settings.PromoBanner;
    banner.style.display = "block";
  }

  const services = appData.services || [];
  document.getElementById("home-featured").innerHTML = services.slice(0, 2).map(serviceCard).join("");
  buildCategoryPills(services);
  renderFilteredServices("All");

  const menuItems = appData.menu || [];
  buildMenuPills(menuItems);
  renderFilteredMenu(currentMenuCat);

  const posts = appData.blog || [];
  document.getElementById("home-blog").innerHTML = posts.slice(0, 2).map((p, i) => blogCard(p, i)).join("");
  document.getElementById("all-blog").innerHTML = posts.map((p, i) => blogCard(p, i)).join("");
}

function getVideoEmbed(url, fallbackImg) {
  if (!url) return "";
  const cleanUrl = String(url).trim();

  const ytMatch = cleanUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  if (ytMatch) {
    const ytHost = ["www", "youtube", "com"].join(".");
    return '<div style="position:relative; padding-bottom:56.25%; height:0; overflow:hidden; background:#000;"><iframe src="https://' + ytHost + '/embed/' + ytMatch[1] + '" style="position:absolute; top:0; left:0; width:100%; height:100%; border:0;" allowfullscreen loading="lazy"></iframe></div>';
  }

  const ttMatch = cleanUrl.match(/tiktok\.com\/.*\/video\/(\d+)/);
  if (ttMatch) {
    const ttHost = ["www", "tiktok", "com"].join(".");
    return '<div style="position:relative; width:100%; height:440px; overflow:hidden; background:#000;"><iframe src="https://' + ttHost + '/embed/v2/' + ttMatch[1] + '" style="width:100%; height:100%; border:0;" allowfullscreen loading="lazy"></iframe></div>';
  }

  const thumb = fallbackImg || "./hero.jpg";
  return '<div style="position:relative;"><img src="' + thumb + '" alt="Video preview" loading="lazy" /><a href="' + cleanUrl + '" target="_blank" style="position:absolute; bottom:12px; right:12px; background:#000; color:#fff; padding:8px 14px; border-radius:20px; text-decoration:none; font-weight:700; font-size:0.82rem; box-shadow:0 2px 8px rgba(0,0,0,0.4);">▶ Watch Video</a></div>';
}

function serviceCard(item) {
  const title = item.Title || item.ROOMS || "Service";
  const img = item.ImageURL ? item.ImageURL.trim() : "./exe1.jpg";
  const mediaHtml = item.VideoURL ? getVideoEmbed(item.VideoURL, img) : '<img src="' + img + '" alt="' + title + '" loading="lazy" />';
  const safeTitle = title.replace(/'/g, "\\'");
  const safePrice = item.Price || "";

  return '<div class="card">' +
    mediaHtml +
    '<div class="card-body">' +
      '<div class="card-top">' +
        '<span class="card-title">' + title + '</span>' +
        '<span class="price-tag">' + safePrice + '</span>' +
      '</div>' +
      '<span class="badge">' + (item.Category || "") + '</span>' +
      '<p class="card-desc">' + (item.Description || "") + '</p>' +
      '<button class="btn-primary" onclick="bookItem(\'' + safeTitle + '\', \'' + safePrice + '\')">Book / Inquire on WhatsApp</button>' +
    '</div>' +
  '</div>';
}

function blogCard(post, index) {
  const dateStr = post.Date ? new Date(post.Date).toDateString() : "";
  const img = post.ImageURL && post.ImageURL.trim() ? post.ImageURL.trim() : "./amar.jpg";
  const preview = post.Summary || (post.FullText ? post.FullText.slice(0, 110) + "..." : "");

  return '<div class="card" onclick="openArticle(' + index + ')" style="cursor:pointer;">' +
    '<img src="' + img + '" alt="' + post.Title + '" loading="lazy" />' +
    '<div class="card-body">' +
      '<span class="badge">' + dateStr + '</span>' +
      '<div class="card-title" style="margin-bottom:6px;">' + post.Title + '</div>' +
      '<p class="card-desc">' + preview + '</p>' +
      '<strong style="color:var(--primary); font-size:0.85rem;">Read More →</strong>' +
    '</div>' +
  '</div>';
}

function buildCategoryPills(services) {
  const cats = ["All", ...new Set(services.map(s => s.Category).filter(Boolean))];
  document.getElementById("category-pills").innerHTML = cats.map((c, idx) =>
    '<button class="pill ' + (idx === 0 ? "active" : "") + '" onclick="selectCat(\'' + c + '\', this)">' + c + '</button>'
  ).join("");
}

function selectCat(cat, btn) {
  document.querySelectorAll("#category-pills .pill").forEach(p => p.classList.remove("active"));
  btn.classList.add("active");
  renderFilteredServices(cat);
}

function renderFilteredServices(cat) {
  const list = cat === "All"
    ? appData.services
    : appData.services.filter(s => s.Category === cat);
  document.getElementById("all-services").innerHTML = list.map(serviceCard).join("");
}

// =========================================================
// UPGRADED MENU SECTION WITH MULTI-ITEM CART & AUTO-BILLING
// =========================================================

function parsePriceNumber(rawPrice) {
  const digits = String(rawPrice || "0").replace(/[^0-9.]/g, "");
  return parseFloat(digits) || 0;
}

function menuCard(item, index) {
  const dish = item["Dish / Drink"] || "Dish";
  const rawPrice = item["Price (UGX)"] || "";
  const numPrice = parsePriceNumber(rawPrice);
  const displayPrice = numPrice > 0 ? "UGX " + numPrice.toLocaleString() : rawPrice;
  const cuisine = item["Cuisine / Origin"] ? " • " + item["Cuisine / Origin"] : "";
  const notes = item["Dietary / Notes"] ? '<span class="price-tag" style="background:#fef3c7; color:#92400e;">' + item["Dietary / Notes"] + '</span>' : "";
  const qty = menuCart[index] || 0;
  const cardBorder = qty > 0 ? "border: 2px solid var(--primary); background: #f9fdf9;" : "";

  const actionHtml = qty === 0
    ? '<button class="btn-primary" onclick="updateMenuCart(' + index + ', 1)">+ Add to Cart</button>'
    : '<div style="display:flex; align-items:center; justify-content:space-between; background:#e8f5e9; padding:6px 12px; border-radius:8px; border:1px solid var(--primary);">' +
        '<button onclick="updateMenuCart(' + index + ', -1)" style="width:32px; height:32px; border:none; border-radius:6px; background:var(--primary); color:#fff; font-weight:bold; font-size:18px; cursor:pointer;">−</button>' +
        '<strong style="color:var(--primary); font-size:15px;">' + qty + ' in Cart</strong>' +
        '<button onclick="updateMenuCart(' + index + ', 1)" style="width:32px; height:32px; border:none; border-radius:6px; background:var(--primary); color:#fff; font-weight:bold; font-size:18px; cursor:pointer;">+</button>' +
      '</div>';

  return '<div class="card" style="' + cardBorder + '">' +
    '<div class="card-body">' +
      '<div class="card-top">' +
        '<span class="card-title">' + dish + '</span>' +
        '<span class="price-tag">' + displayPrice + '</span>' +
      '</div>' +
      '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">' +
        '<span class="badge">' + (item.Category || "") + cuisine + '</span>' +
        notes +
      '</div>' +
      '<p class="card-desc">' + (item.Description || "") + '</p>' +
      actionHtml +
    '</div>' +
  '</div>';
}

function buildMenuPills(items) {
  const cats = ["All", ...new Set(items.map(m => m.Category).filter(Boolean))];
  document.getElementById("menu-pills").innerHTML = cats.map(c =>
    '<button class="pill ' + (c === currentMenuCat ? "active" : "") + '" onclick="selectMenuCat(\'' + c + '\', this)">' + c + '</button>'
  ).join("");
}

function selectMenuCat(cat, btn) {
  currentMenuCat = cat;
Use code with caution.
document.querySelectorAll("#menu-pills .pill").forEach(p => p.classList.remove("active"));
btn.classList.add("active");
renderFilteredMenu(cat);
}
function renderFilteredMenu(cat) {
const allMenu = appData.menu || [];

const html = allMenu
.map(function(item, idx) { return { item: item, idx: idx }; })
.filter(function(entry) { return cat === "All" || entry.item.Category === cat; })
.map(function(entry) { return menuCard(entry.item, entry.idx); })
.join("");
document.getElementById("all-menu").innerHTML = html;
}
function updateMenuCart(index, delta) {
menuCart[index] = (menuCart[index] || 0) + delta;
if (menuCart[index] <= 0) delete menuCart[index];
renderFilteredMenu(currentMenuCat);
updateCartUI();
}
function ensureCartUIExists() {
if (!document.getElementById("fg-cart-bar")) {
const bar = document.createElement("div");
bar.id = "fg-cart-bar";
bar.style.cssText = "display:none; position:fixed; bottom:68px; left:50%; transform:translateX(-50%); width:92%; max-width:460px; background:var(--primary, #1b5e20); color:#fff; padding:12px 16px; border-radius:14px; justify-content:space-between; align-items:center; box-shadow:0 6px 18px rgba(0,0,0,0.3); z-index:950; cursor:pointer;";
bar.onclick = openCartDrawer;
const leftBox = document.createElement("div");
const countLine = document.createElement("div");
countLine.style.cssText = "font-size:12px; opacity:0.9;";
countLine.textContent = "🛒 ";
const countSpan = document.createElement("span");
countSpan.id = "fg-cart-count";
countSpan.textContent = "0";
countLine.appendChild(countSpan);
countLine.appendChild(document.createTextNode(" items added"));
const totalLine = document.createElement("div");
totalLine.id = "fg-cart-total";
totalLine.style.cssText = "font-size:16px; font-weight:800;";
totalLine.textContent = "UGX 0";
leftBox.appendChild(countLine);
leftBox.appendChild(totalLine);
const rightBtn = document.createElement("div");
rightBtn.style.cssText = "background:#22c55e; color:#fff; padding:8px 14px; border-radius:8px; font-weight:800; font-size:13px;";
rightBtn.textContent = "View Bill & Order →";
bar.appendChild(leftBox);
bar.appendChild(rightBtn);
document.body.appendChild(bar);
}
if (!document.getElementById("fg-bill-modal")) {
const modal = document.createElement("div");
modal.id = "fg-bill-modal";
modal.style.cssText = "display:none; position:fixed; inset:0; background:rgba(0,0,0,0.6); align-items:flex-end; justify-content:center; z-index:1100;";
modal.onclick = function(e) { if (e.target.id === "fg-bill-modal") closeCartDrawer(); };
const sheet = document.createElement("div");
sheet.style.cssText = "background:#fff; width:100%; max-width:480px; border-radius:20px 20px 0 0; padding:20px; max-height:85vh; overflow-y:auto;";
const header = document.createElement("div");
header.style.cssText = "display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #eee; padding-bottom:10px; margin-bottom:10px;";
const title = document.createElement("h3");
title.style.cssText = "margin:0; color:var(--primary, #1b5e20);";
title.textContent = "Your Food & Drinks Bill";
const closeBtn = document.createElement("button");
closeBtn.style.cssText = "background:none; border:none; font-size:20px; cursor:pointer;";
closeBtn.textContent = "✕";
closeBtn.onclick = closeCartDrawer;
header.appendChild(title);
header.appendChild(closeBtn);
const itemsList = document.createElement("div");
itemsList.id = "fg-bill-items";
const totalRow = document.createElement("div");
totalRow.style.cssText = "display:flex; justify-content:space-between; font-size:18px; font-weight:800; color:var(--primary, #1b5e20); padding:14px 0; border-top:2px solid var(--primary, #1b5e20); margin-top:8px;";
const totalLabel = document.createElement("span");
totalLabel.textContent = "Total Bill:";
const totalVal = document.createElement("span");
totalVal.id = "fg-modal-total";
totalVal.textContent = "UGX 0";
totalRow.appendChild(totalLabel);
totalRow.appendChild(totalVal);
const noteInput = document.createElement("input");
noteInput.type = "text";
noteInput.id = "fg-order-note";
noteInput.placeholder = "Enter Room No., Table No., or Delivery Location...";
noteInput.style.cssText = "width:100%; padding:10px; border:1px solid #ccc; border-radius:8px; margin-bottom:12px; box-sizing:border-box; font-size:14px;";
const sendBtn = document.createElement("button");
sendBtn.style.cssText = "width:100%; padding:14px; border-radius:10px; border:none; background:#22c55e; color:#fff; font-size:16px; font-weight:800; cursor:pointer;";
sendBtn.textContent = "Order / Book on WhatsApp";
sendBtn.onclick = submitCartOrder;
sheet.appendChild(header);
sheet.appendChild(itemsList);
sheet.appendChild(totalRow);
sheet.appendChild(noteInput);
sheet.appendChild(sendBtn);
modal.appendChild(sheet);
document.body.appendChild(modal);
}
}
function updateCartUI() {
ensureCartUIExists();
let totalItems = 0;
let totalBill = 0;
for (const [idx, qty] of Object.entries(menuCart)) {
const item = appData.menu[idx];
if (item) {
totalItems += qty;
totalBill += parsePriceNumber(item["Price (UGX)"]) * qty;
}
}
const bar = document.getElementById("fg-cart-bar");
const isMenuTabActive = document.getElementById("view-menu").classList.contains("active");
if (totalItems === 0) {
bar.style.display = "none";
closeCartDrawer();
} else {
bar.style.display = isMenuTabActive ? "flex" : "none";
document.getElementById("fg-cart-count").textContent = totalItems;
document.getElementById("fg-cart-total").textContent = "UGX " + totalBill.toLocaleString();
document.getElementById("fg-modal-total").textContent = "UGX " + totalBill.toLocaleString();
}
const modal = document.getElementById("fg-bill-modal");
if (modal && modal.style.display === "flex") {
renderCartDrawerItems();
}
}
function openCartDrawer() {
ensureCartUIExists();
renderCartDrawerItems();
document.getElementById("fg-bill-modal").style.display = "flex";
}
function closeCartDrawer() {
const modal = document.getElementById("fg-bill-modal");
if (modal) modal.style.display = "none";
}
function renderCartDrawerItems() {

const listEl = document.getElementById("fg-bill-items");
listEl.innerHTML = Object.entries(menuCart).map(function(entry) {
const idx = entry[0];
const qty = entry[1];
const item = appData.menu[idx];
const unitPrice = parsePriceNumber(item["Price (UGX)"]);

const subTotal = unitPrice * qty;
return '' +
'' + item["Dish / Drink"] + '
UGX ' + unitPrice.toLocaleString() + ' × ' + qty + '' +
'' +
'UGX ' + subTotal.toLocaleString() + '' +
'−' +
'+' +
'' +
'';
}).join("");
}

function submitCartOrder() {
const note = document.getElementById("fg-order-note").value.trim();
let lines = ["" + APP_CONFIG.businessName.toUpperCase() + " - FOOD & DRINKS ORDER", "-----------------------------------------"];
let grandTotal = 0;
for (const [idx, qty] of Object.entries(menuCart)) {
const item = appData.menu[idx];
if (item) {

const subTotal = parsePriceNumber(item["Price (UGX)"]) * qty;
grandTotal += subTotal;
lines.push("• " + qty + "x " + item["Dish / Drink"] + " = UGX " + subTotal.toLocaleString());
}
}

lines.push("-----------------------------------------");
lines.push("TOTAL BILL: UGX " + grandTotal.toLocaleString() + "");

if (note) lines.push("Room / Table / Location: " + note);
openWhatsApp(lines.join("\n"));
}
// =========================================================
// 4. WhatsApp & Share Helpers
// =========================================================
function openWhatsApp(messageText) {

const cleanNumber = String(APP_CONFIG.whatsappNumber).replace(/\D/g, "");

const encodedMsg = encodeURIComponent(messageText);

const waUrl = ["https://", "wa.me/", cleanNumber, "?text=", encodedMsg].join("");
window.location.href = waUrl;
}

function bookGeneral() {
openWhatsApp("Hello " + APP_CONFIG.businessName + ", I would like to make an inquiry/booking.");
}

function bookItem(title, price) {
openWhatsApp("Hello " + APP_CONFIG.businessName + ", I am interested in booking: " + title + " (" + price + "). Is it available?");
}

function shareApp() {
const shareTitle = APP_CONFIG.businessName;

const shareText = "Check out " + APP_CONFIG.businessName + " (" + APP_CONFIG.locationTag + ") - rooms, gardens, updates & quick booking:";
const shareUrl = window.location.href;

if (navigator.share) {
navigator.share({
title: shareTitle,
text: shareText,
url: shareUrl
}).catch(() => {});
} else {

const fullMsg = encodeURIComponent(shareText + " " + shareUrl);

const waShare = ["https://", "wa.me/", "?text=", fullMsg].join("");
window.location.href = waShare;
}
}


// 5. Navigation & Modal
function switchTab(viewName, btn) {
document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
document.getElementById("view-" + viewName).classList.add("active");

document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
btn.classList.add("active");
window.scrollTo(0, 0);
updateCartUI();
}

function openArticle(index) {
const post = appData.blog[index];
if (!post) return;

const cleanImg = post.ImageURL && post.ImageURL.trim() ? post.ImageURL.trim() : "./event1.jpg";
const modalImg = document.getElementById("modal-img");

let modalVid = document.getElementById("modal-vid");

if (!modalVid) {
modalVid = document.createElement("div");
modalVid.id = "modal-vid";
modalImg.parentNode.insertBefore(modalVid, modalImg);
}

if (post.VideoURL) {
modalVid.innerHTML = getVideoEmbed(post.VideoURL, cleanImg);

modalImg.style.display = "none";
} else {
modalVid.innerHTML = "";
modalImg.src = cleanImg;
modalImg.style.display = "block";
}

document.getElementById("modal-date").textContent = post.Date ? new Date(post.Date).toDateString() : "";

document.getElementById("modal-title").textContent = post.Title;
document.getElementById("modal-body").textContent = post.FullText || post.Summary || "";
document.getElementById("article-modal").style.display = "block";
}

function closeModal(e) {
if (e.target.id === "article-modal") e.target.style.display = "none";
}


// 6. PWA Install Prompt & Service Worker
window.addEventListener("beforeinstallprompt", (e) => {
e.preventDefault();
deferredPrompt = e;
const instBtn = document.getElementById("install-btn");

if (instBtn) instBtn.style.display = "block";
});

const installBtnEl = document.getElementById("install-btn");

if (installBtnEl) {
installBtnEl.addEventListener("click", async () => {
if (!deferredPrompt) return;
deferredPrompt.prompt();
await deferredPrompt.userChoice;
deferredPrompt = null;
installBtnEl.style.display = "none";
});
}

if ("serviceWorker" in navigator) {
navigator.serviceWorker.register("sw.js");
}

loadSheetData();

  
    
   