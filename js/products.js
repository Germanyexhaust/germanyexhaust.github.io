import {
  loadGlobalConfig,
  fetchJSON,
  initNavigation,
  resolveImageUrl,
  buildWhatsAppUrl,
} from "./app.js";

let categoryTree = {};
let allProducts = [];
let selectedPath = [];
let searchQuery = "";
let globalConfig = {};

function formatPrice(price) {
  if (price === null || price === undefined || price === "" || Number(price) === 0) {
    return { label: "Ask for Price", isQuoted: true };
  }
  return { label: `${price}`, isQuoted: false };
}

function getProductImages(product, baseUrl) {
  const list =
    Array.isArray(product.images) && product.images.length
      ? product.images
      : product.image
        ? [product.image]
        : [];
  return list.slice(0, 3).map((src) => resolveImageUrl(src, baseUrl));
}

function getNodeAtPath(tree, path) {
  let node = tree;
  for (const key of path) {
    if (!node || typeof node !== "object" || Array.isArray(node)) return null;
    node = node[key];
  }
  return node;
}

function getChildren(node) {
  if (!node) return [];
  if (Array.isArray(node)) return node;
  if (typeof node === "object") return Object.keys(node);
  return [];
}

function renderFilterLevels() {
  const container = document.querySelector("[data-filter-levels]");
  const pathEl = document.querySelector("[data-active-path]");
  if (!container) return;

  const levelLabels = ["Category", "Model / Type", "Sub-type", "Finish / Style", "Size"];
  let html = "";

  for (let level = 0; level <= selectedPath.length; level++) {
    const parentPath = selectedPath.slice(0, level);
    const node = level === 0 ? categoryTree : getNodeAtPath(categoryTree, parentPath);
    const options = getChildren(node);
    if (!options.length) break;

    const currentSelection = selectedPath[level] || "all";
    const label = levelLabels[level] || `Filter ${level + 1}`;

    html += `
      <div class="filter-row" data-level="${level}">
        <span class="filter-row-label">${label}:</span>
        <button
          type="button"
          class="chip ${currentSelection === "all" ? "is-active" : ""}"
          data-level="${level}"
          data-value="all"
        >All</button>
        ${options
          .map(
            (opt) => `
          <button
            type="button"
            class="chip ${currentSelection === opt ? "is-active" : ""}"
            data-level="${level}"
            data-value="${opt}"
          >${opt}</button>`
          )
          .join("")}
      </div>
    `;
  }

  container.innerHTML = html;

  if (pathEl) {
    if (selectedPath.length) {
      pathEl.innerHTML = `Showing: <strong>${selectedPath.join(" › ")}</strong> <button type="button" class="chip" style="min-height:28px;padding:0.15rem 0.6rem;font-size:0.78rem" data-clear-filters>Reset</button>`;
    } else {
      pathEl.innerHTML = "";
    }
  }
}

function getFilteredProducts() {
  const q = searchQuery.trim().toLowerCase();
  return allProducts.filter((item) => {
    const itemPath = Array.isArray(item.categoryPath)
      ? item.categoryPath
      : [item.category].filter(Boolean);

    const matchesPath = selectedPath.every(
      (seg, idx) => String(itemPath[idx] || "").toLowerCase() === seg.toLowerCase()
    );

    const matchesSearch =
      !q ||
      [item.sku, item.title1, item.title2, item.category, ...itemPath]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q));

    return matchesPath && matchesSearch;
  });
}

function renderProducts() {
  const grid = document.querySelector("[data-product-grid]");
  const countEl = document.querySelector("[data-result-count]");
  if (!grid) return;

  const items = getFilteredProducts();
  if (countEl) {
    countEl.textContent = `${items.length} ${items.length === 1 ? "product" : "products"}`;
  }

  if (!items.length) {
    grid.innerHTML = `<div class="empty-state">No products match your current selection.</div>`;
    return;
  }

  const baseUrl = globalConfig.imageBaseUrl || "/img/";
  grid.innerHTML = items
    .map((p, idx) => {
      const images = getProductImages(p, baseUrl);
      const hasMultiple = images.length > 1;
      const label = Array.isArray(p.categoryPath)
        ? p.categoryPath.join(" › ")
        : p.category || "";
      const priceInfo = formatPrice(p.price);

      return `
        <article class="product-card" data-images='${JSON.stringify(images)}' data-img-idx="0">
          <div class="product-media">
            <img
              src="${images[0] || "img/placeholder.svg"}"
              alt="${p.title1 || "Product"}"
              loading="lazy"
              onerror="this.onerror=null;this.src='img/placeholder.svg';"
            />
            ${
              hasMultiple
                ? `
                  <button type="button" class="card-img-nav prev" data-img-step="-1" aria-label="Previous image">‹</button>
                  <button type="button" class="card-img-nav next" data-img-step="1" aria-label="Next image">›</button>
                  <div class="card-img-dots">
                    ${images
                      .map(
                        (_, i) =>
                          `<button type="button" class="card-dot ${i === 0 ? "is-active" : ""}" data-img-dot="${i}" aria-label="View image ${i + 1}"></button>`
                      )
                      .join("")}
                  </div>
                `
                : ""
            }
          </div>
          <div class="product-body">
            <div class="product-meta">
              <span class="product-category">${label}</span>
              <span>SKU: ${p.sku || "-"}</span>
            </div>
            <h3 class="product-title">${p.title1 || ""}</h3>
            <p class="product-subtitle">${p.title2 || ""}</p>
            <div class="product-price-row">
              <span class="price-badge ${priceInfo.isQuoted ? "is-quoted" : ""}">${priceInfo.label}</span>
            </div>
            <div class="product-footer">
              <button
                type="button"
                class="btn btn-secondary"
                style="width: 100%"
                data-open-product="${encodeURIComponent(p.sku || String(idx))}"
              >
                Quick View
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function openModal(product) {
  const backdrop = document.querySelector("[data-modal-backdrop]");
  if (!backdrop || !product) return;

  const img = backdrop.querySelector("[data-modal-img]");
  const cat = backdrop.querySelector("[data-modal-category]");
  const sku = backdrop.querySelector("[data-modal-sku]");
  const title1 = backdrop.querySelector("[data-modal-title1]");
  const title2 = backdrop.querySelector("[data-modal-title2]");
  const priceEl = backdrop.querySelector("[data-modal-price]");
  const inquiryBtn = backdrop.querySelector("[data-modal-inquiry]");
  const callBtn = backdrop.querySelector("[data-modal-call]");

  const priceInfo = formatPrice(product.price);
  const images = getProductImages(product, globalConfig.imageBaseUrl || "/img/");

  img.src = images[0] || "img/placeholder.svg";
  img.alt = product.title1 || "Product";
  cat.textContent = Array.isArray(product.categoryPath)
    ? product.categoryPath.join(" › ")
    : product.category || "";
  sku.textContent = `SKU: ${product.sku || "N/A"}`;
  title1.textContent = product.title1 || "";
  title2.textContent = product.title2 || "";
  if (priceEl) {
    priceEl.textContent = priceInfo.label;
    priceEl.className = `price-badge ${priceInfo.isQuoted ? "is-quoted" : ""}`;
  }

  const msg = `Hello, I'm interested in: ${product.title1} (SKU: ${product.sku}). Please share price and availability.`;
  inquiryBtn.href = buildWhatsAppUrl(globalConfig.whatsapp || globalConfig.phone, msg);

  if (globalConfig.phone) {
    callBtn.href = `tel:${globalConfig.phone}`;
    callBtn.hidden = false;
  } else {
    callBtn.hidden = true;
  }

  backdrop.classList.add("is-open");
  backdrop.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeModal() {
  const backdrop = document.querySelector("[data-modal-backdrop]");
  if (!backdrop) return;
  backdrop.classList.remove("is-open");
  backdrop.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

function initBackToTop() {
  const btn = document.querySelector("[data-back-to-top]");
  if (!btn) return;

  window.addEventListener(
    "scroll",
    () => {
      btn.classList.toggle("is-visible", window.scrollY > 400);
    },
    { passive: true }
  );

  btn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  globalConfig = await loadGlobalConfig();
  initNavigation(globalConfig);
  initBackToTop();

  const levelsContainer = document.querySelector("[data-filter-levels]");
  const pathEl = document.querySelector("[data-active-path]");
  const searchInput = document.querySelector("[data-search-input]");
  const grid = document.querySelector("[data-product-grid]");
  const backdrop = document.querySelector("[data-modal-backdrop]");

  if (levelsContainer) {
    levelsContainer.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-level][data-value]");
      if (!btn) return;
      const level = Number(btn.dataset.level);
      const val = btn.dataset.value;

      if (val === "all") {
        selectedPath = selectedPath.slice(0, level);
      } else {
        selectedPath = [...selectedPath.slice(0, level), val];
      }
      renderFilterLevels();
      renderProducts();
    });
  }

  if (pathEl) {
    pathEl.addEventListener("click", (e) => {
      if (e.target.closest("[data-clear-filters]")) {
        selectedPath = [];
        renderFilterLevels();
        renderProducts();
      }
    });
  }

  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      searchQuery = e.target.value;
      renderProducts();
    });
  }

  if (grid) {
    grid.addEventListener("click", (e) => {
      const stepBtn = e.target.closest("[data-img-step]");
      const dotBtn = e.target.closest("[data-img-dot]");

      if (stepBtn || dotBtn) {
        const card = e.target.closest(".product-card");
        const imgs = JSON.parse(card.dataset.images || "[]");
        if (imgs.length <= 1) return;

        let nextIdx = Number(card.dataset.imgIdx || 0);
        if (stepBtn) {
          nextIdx = (nextIdx + Number(stepBtn.dataset.imgStep) + imgs.length) % imgs.length;
        } else if (dotBtn) {
          nextIdx = Number(dotBtn.dataset.imgDot);
        }

        card.dataset.imgIdx = String(nextIdx);
        card.querySelector(".product-media img").src = imgs[nextIdx];
        card.querySelectorAll(".card-dot").forEach((dot, i) => {
          dot.classList.toggle("is-active", i === nextIdx);
        });
        return;
      }

      const btn = e.target.closest("[data-open-product]");
      if (!btn) return;
      const key = decodeURIComponent(btn.dataset.openProduct);
      const found = allProducts.find((p, i) => (p.sku || String(i)) === key);
      openModal(found);
    });
  }

  if (backdrop) {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop || e.target.closest("[data-modal-close]")) {
        closeModal();
      }
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });

  try {
    const [tree, products] = await Promise.all([
      fetchJSON("js/categories.json"),
      fetchJSON("js/products.json"),
    ]);
    categoryTree = tree || {};
    allProducts = Array.isArray(products) ? products : [];
    renderFilterLevels();
    renderProducts();
  } catch (err) {
    console.error("Catalog load error:", err);
    if (grid) {
      grid.innerHTML = `<div class="empty-state">Unable to load products right now.</div>`;
    }
  }
});
