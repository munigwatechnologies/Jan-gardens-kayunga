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
document.getElementById("hero-box").style.backgroundImage = `url('${APP_CONFIG.heroImage}')`;
document.getElementById("contact-name").textContent = APP_CONFIG.businessName;
document.getElementById("contact-loc").textContent = APP_CONFIG.locationTag;
document.getElementById("call-link").href = `tel:${APP_CONFIG.phoneNumber}`;

// Build full QR & Map URLs safely
const qrDomain = ["api", "qrserver", "com"].join(".");
const qrUrl = "https://" + qrDomain + "/v1/create-qr-code/?size=200x200&data=" + encodeURIComponent(window.location.href);
document.getElementById("app-qr").src = qrUrl;

const cleanPlace = encodeURIComponent("Jan Gardens Hotel Kayunga Uganda");
const mapDomain = ["maps", "google", "com"].join(".");
document.getElementById("map-frame").src = "https://" + mapDomain + "/maps?q=" + cleanPlace + "&t=&z=15&ie=UTF8&iwloc=&output=embed";

const dirBtn = document.getElementById("directions-link");
if (dirBtn) {
  dirBtn.href = "https://" + mapDomain + "/maps?q=" + cleanPlace;
}

const cleanPlace = encodeURIComponent("Jan Gardens Hotel Kayunga Uganda");
const cleanMapDomain = "https://google.com".replace(/^https?:\/\//, "");
document.getElementById("map-frame").src = "https://" + cleanMapDomain + "/maps?q=" + cleanPlace + "&t=&z=15&ie=UTF8&iwloc=&output=embed";

const dirBtn = document.getElementById("directions-link");
if (dirBtn) {
  dirBtn.href = "https://" + cleanMapDomain + "/maps?q=" + cleanPlace;
}

// Search specifically for Jan Gardens Hotel Kayunga so Google Maps pins the exact spot
const cleanPlace = encodeURIComponent("Jan Gardens Hotel Kayunga Uganda");
const mapHost = "https://google.com";
document.getElementById("map-frame").src = "https://" + mapHost + "/maps?q=" + cleanPlace + "&t=&z=15&ie=UTF8&iwloc=&output=embed";

const dirBtn = document.getElementById("directions-link");
if (dirBtn) {
  dirBtn.href = "https://" + mapHost + "/maps?q=" + cleanPlace;
}

// 2. Fetch Live Data from Google Sheets
async function loadSheetData() {
  // Load instant cached version first if offline/slow
  const cached = localStorage.getItem("cached_sheet_data");
  if (cached) {
    appData = JSON.parse(cached);
    renderApp();
  }

  try {
    const res = await fetch(APP_CONFIG.API_URL);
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
  // Promo Banner
  if (appData.settings && appData.settings.PromoBanner) {
    const banner = document.getElementById("promo-banner");
    banner.textContent = "✨ " + appData.settings.PromoBanner;
    banner.style.display = "block";
  }

  // Services
  const services = appData.services || [];
  document.getElementById("home-featured").innerHTML = services.slice(0, 2).map(serviceCard).join("");
  buildCategoryPills(services);
  renderFilteredServices("All");

  // Blog
  const posts = appData.blog || [];
  document.getElementById("home-blog").innerHTML = posts.slice(0, 2).map((p, i) => blogCard(p, i)).join("");
  document.getElementById("all-blog").innerHTML = posts.map((p, i) => blogCard(p, i)).join("");
}

function serviceCard(item) {
  const title = item.Title || item.ROOMS || "Service";
  const img = item.ImageURL && item.ImageURL.startsWith("http")
    ? item.ImageURL
    : "https://unsplash.com";

  return `
    <div class="card">
      <img src="${img}" alt="${title}" loading="lazy" />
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
  const img = post.ImageURL && post.ImageURL.startsWith("http")
    ? post.ImageURL
    : "https://unsplash.com";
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

// 4. WhatsApp Booking Helpers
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
  document.getElementById(`view-${viewName}`).classList.add("active");
  document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
  btn.classList.add("active");
  window.scrollTo(0, 0);
}

function openArticle(index) {
  const post = appData.blog[index];
  if (!post) return;
  document.getElementById("modal-img").src = post.ImageURL || "";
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
  document.getElementById("install-btn").style.display = "block";
});

document.getElementById("install-btn").addEventListener("click", async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  document.getElementById("install-btn").style.display = "none";
});

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
}

loadSheetData();
