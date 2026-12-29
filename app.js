let appData = { services: [], blog: [], settings: {} };
let deferredPrompt = null;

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
  renderFilteredMenu("All");

  const posts = appData.blog || [];
  document.getElementById("home-blog").innerHTML = posts.slice(0, 2).map((p, i) => blogCard(p, i)).join("");
  document.getElementById("all-blog").innerHTML = posts.map((p, i) => blogCard(p, i)).join("");
}

function getVideoEmbed(url, fallbackImg) {
  if (!url) return "";
  const cleanUrl = String(url).trim();

  // 1. YouTube (standard, Shorts, or youtu.be)
  const ytMatch = cleanUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  if (ytMatch) {
    const ytHost = ["www", "youtube", "com"].join(".");
    return `<div style="position:relative; padding-bottom:56.25%; height:0; overflow:hidden; background:#000;">
      <iframe src="https://${ytHost}/embed/${ytMatch[1]}" style="position:absolute; top:0; left:0; width:100%; height:100%; border:0;" allowfullscreen loading="lazy"></iframe>
    </div>`;
  }

  // 2. TikTok full video link (/video/1234567890123456789)
  const ttMatch = cleanUrl.match(/tiktok\.com\/.*\/video\/(\d+)/);
  if (ttMatch) {
    const ttHost = ["www", "tiktok", "com"].join(".");
    return `<div style="position:relative; width:100%; height:440px; overflow:hidden; background:#000;">
      <iframe src="https://${ttHost}/embed/v2/${ttMatch[1]}" style="width:100%; height:100%; border:0;" allowfullscreen loading="lazy"></iframe>
    </div>`;
  }

  // 3. Fallback button for short TikTok links (https://tiktok.com / https://tiktok.com)
  const thumb = fallbackImg || "./hero.jpg";
  return `<div style="position:relative;">
    <img src="${thumb}" alt="Video preview" loading="lazy" />
    <a href="${cleanUrl}" target="_blank" style="position:absolute; bottom:12px; right:12px; background:#000; color:#fff; padding:8px 14px; border-radius:20px; text-decoration:none; font-weight:700; font-size:0.82rem; box-shadow:0 2px 8px rgba(0,0,0,0.4);">
      ▶ Watch Video
    </a>
  </div>`;
}

function serviceCard(item) {
  const title = item.Title || item.ROOMS || "Service";
  const img = item.ImageURL ? item.ImageURL.trim() : "./exe1.jpg";
  const mediaHtml = item.VideoURL ? getVideoEmbed(item.VideoURL, img) : `<img src="${img}" alt="${title}" loading="lazy" />`;

  return `
    <div class="card">
      ${mediaHtml}
      <div class="card-body">
        <div class="card-top">
          <span class="card-title">${title}</span>
          <span class="price-tag">${item.Price || ""}</span>
        </div>
        <span class="badge">${item.Category || ""}</span>
        <p class="card-desc">${item.Description || ""}</p>
        <button class="btn-primary" onclick="bookItem('${title.replace(/'/g, "\\'")}', '${item.Price || ""}')">
          Book / Inquire on WhatsApp
        </button>
      </div>
    </div>
  `;
}

function blogCard(post, index) {
  const dateStr = post.Date ? new Date(post.Date).toDateString() : "";
  const img = post.ImageURL && post.ImageURL.trim() ? post.ImageURL.trim() : "./amar.jpg";
  const preview = post.Summary || (post.FullText ? post.FullText.slice(0, 110) + "..." : "");

  return `
    <div class="card" onclick="openArticle(${index})" style="cursor:pointer;">
      <img src="${img}" alt="${post.Title}" loading="lazy" />
      <div class="card-body">
        <span class="badge">${dateStr}</span>
        <div class="card-title" style="margin-bottom:6px;">${post.Title}</div>
        <p class="card-desc">${preview}</p>
        <strong style="color:var(--primary); font-size:0.85rem;">Read More →</strong>
      </div>
    </div>
  `;
}

function buildCategoryPills(services) {
  const cats = ["All", ...new Set(services.map(s => s.Category).filter(Boolean))];
  document.getElementById("category-pills").innerHTML = cats.map((c, idx) =>
    `<button class="pill ${idx === 0 ? "active" : ""}" onclick="selectCat('${c}', this)">${c}</button>`
  ).join("");
}

function selectCat(cat, btn) {
  document.querySelectorAll(".pill").forEach(p => p.classList.remove("active"));
  btn.classList.add("active");
  renderFilteredServices(cat);
}

function renderFilteredServices(cat) {
  const list = cat === "All"
    ? appData.services
    : appData.services.filter(s => s.Category === cat);
  document.getElementById("all-services").innerHTML = list.map(serviceCard).join("");
}

function menuCard(item) {
  const dish = item["Dish / Drink"] || "Dish";
  const price = item["Price (UGX)"] || "";
  const cuisine = item["Cuisine / Origin"] ? " • " + item["Cuisine / Origin"] : "";
  const notes = item["Dietary / Notes"] ? `<span class="price-tag" style="background:#fef3c7; color:#92400e;">${item["Dietary / Notes"]}</span>` : "";

  return `
    <div class="card">
      <div class="card-body">
        <div class="card-top">
          <span class="card-title">${dish}</span>
          <span class="price-tag">${price}</span>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
          <span class="badge">${item.Category || ""}${cuisine}</span>
          ${notes}
        </div>
        <p class="card-desc">${item.Description || ""}</p>
        <button class="btn-primary" onclick="bookItem('${dish.replace(/'/g, "\\'")}', '${price}')">
          Order on WhatsApp
        </button>
      </div>
    </div>
  `;
}

function buildMenuPills(items) {
  const cats = ["All", ...new Set(items.map(m => m.Category).filter(Boolean))];
  document.getElementById("menu-pills").innerHTML = cats.map((c, idx) =>
    `<button class="pill ${idx === 0 ? "active" : ""}" onclick="selectMenuCat('${c}', this)">${c}</button>`
  ).join("");
}

function selectMenuCat(cat, btn) {
  document.querySelectorAll("#menu-pills .pill").forEach(p => p.classList.remove("active"));
  btn.classList.add("active");
  renderFilteredMenu(cat);
}

function renderFilteredMenu(cat) {
  const list = cat === "All" ? (appData.menu || []) : (appData.menu || []).filter(m => m.Category === cat);
  document.getElementById("all-menu").innerHTML = list.map(menuCard).join("");
}

// 4. WhatsApp & Share Helpers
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
  openWhatsApp("Hello " + APP_CONFIG.businessName + ", I am interested in booking: *" + title + "* (" + price + "). Is it available?");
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
