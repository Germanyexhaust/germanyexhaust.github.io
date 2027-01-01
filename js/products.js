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

let activePickerLevel = null;
let pendingPickerValue = "all";

function formatPrice(price) {
  if (price === null || price === undefined || price === "" || Number(price) === 0) {
    return { label: "Ask for Price", isQuoted: true };
  }
  return { label: `${price}`, isQuoted: false };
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

function getProductPaths(item) {
  if (Array.isArray(item.categoryPaths) && item.categoryPaths.length > 0) {
    return item.categoryPaths;
  }
  if (Array.isArray(item.categoryPath) && item.categoryPath.length > 0) {
    return [item.categoryPath];
  }
  return item.category ? [[item.category]] : [];
}

function getProductLabel(item) {
  const paths = getProductPaths(item);
  if (!paths.length) return item.category || "";
  return paths[0].join(" › ");
}

function ensurePickerModal() {
  let overlay = document.querySelector("[data-picker-overlay]");
  if (overlay) return overlay;

  overlay = document.createElement("div");
  overlay.className = "picker-overlay";
  overlay.setAttribute("data-picker-overlay", "");
  overlay.setAttribute("aria-hidden", "true");
  overlay.innerHTML = `
    <div class="picker-sheet" role="dialog" aria-modal="true">
      <div class="picker-handle"></div>
      <div class="picker-header">
        <button type="button" class="picker-btn picker-cancel" data-picker-cancel>Cancel</button>
        <span class="picker-title" data-picker-title>SELECT OPTION</span>
        <button type="button" class="picker-btn picker-done" data-picker-done>Done</button>
      </div>
      <div class="picker-list" data-picker-list></div>
    </div>
  `;
  document.body.appendChild(overlay);

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay || e.target.closest("[data-picker-cancel]")) {
      closePicker();
      return;
    }

    const optBtn = e.target.closest("[data-picker-option]");
    if (optBtn) {
      pendingPickerValue = optBtn.dataset.pickerOption;
      overlay.querySelectorAll("[data-picker-option]").forEach((el) => {
        el.classList.toggle("is-selected", el.dataset.pickerOption === pendingPickerValue);
      });
      return;
    }

    if (e.target.closest("[data-picker-done]")) {
      if (activePickerLevel !== null) {
        if (pendingPickerValue === "all") {
          selectedPath = selectedPath.slice(0, activePickerLevel);
        } else {
          selectedPath = [...selectedPath.slice(0, activePickerLevel), pendingPickerValue];
        }
        renderFilterLevels();
        renderProducts();
      }
      closePicker();
    }
  });

  return overlay;
}

function openPicker(level, label, options, currentSelection) {
  const overlay = ensurePickerModal();
  const titleEl = overlay.querySelector("[data-picker-title]");
  const listEl = overlay.querySelector("[data-picker-list]");

  activePickerLevel = level;
  pendingPickerValue = currentSelection || "all";
  titleEl.textContent = `SELECT ${label.toUpperCase()}`;

  const allOptions = ["all", ...options];
  listEl.innerHTML = allOptions
    .map((opt) => {
      const display = opt === "all" ? "All" : opt;
      const isSelected = pendingPickerValue === opt;
      return `
        <button
          type="button"
          class="picker-option ${isSelected ? "is-selected" : ""}"
          data-picker-option="${opt}"
        >
          <span class="picker-check" aria-hidden="true">✓</span>
          <span class="picker-option-text">${display}</span>
        </button>
      `;
    })
    .join("");

  overlay.classList.add("is-open");
  overlay.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closePicker() {
  const overlay = document.querySelector("[data-picker-overlay]");
  if (!overlay) return;
  overlay.classList.remove("is-open");
  overlay.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  activePickerLevel = null;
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
    const displayValue = currentSelection === "all" ? "All" : currentSelection;
    const label = levelLabels[level] || `Filter ${level + 1}`;

    html += `
      <div class="filter-dropdown-row">
        <span class="filter-row-label">${label}:</span>
        <button
          type="button"
          class="filter-trigger ${currentSelection !== "all" ? "has-value" : ""}"
          data-open-picker="${level}"
          data-picker-label="${label}"
        >
          <span>${displayValue}</span>
          <span class="filter-caret" aria-hidden="true">▾</span>
        </button>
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
    const paths = getProductPaths(item);

    const matchesPath =
      selectedPath.length === 0 ||
      paths.some((itemPath) =>
        selectedPath.every(
          (seg, idx) => String(itemPath[idx] || "").toLowerCase() === seg.toLowerCase()
        )
      );

    const flatPaths = paths.flat();
    const matchesSearch =
      !q ||
      [item.sku, item.title1, item.title2, item.category, ...flatPaths]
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
      const imgUrl = resolveImageUrl(p.image, baseUrl);
      const label = getProductLabel(p);
      const priceInfo = formatPrice(p.price);

      return `
        <article class="product-card">
          <div class="product-media">
            <img
              src="${imgUrl}"
              alt="${p.title1 || "Product"}"
              loading="lazy"
              onerror="this.onerror=null;this.src='img/placeholder.svg';"
            />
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

  img.src = resolveImageUrl(product.image, globalConfig.imageBaseUrl || "/img/");
  img.alt = product.title1 || "Product";
  cat.textContent = getProductLabel(product);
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
      const btn = e.target.closest("[data-open-picker]");
      if (!btn) return;
      const level = Number(btn.dataset.openPicker);
      const label = btn.dataset.pickerLabel || "Option";
      const parentPath = selectedPath.slice(0, level);
      const node = level === 0 ? categoryTree : getNodeAtPath(categoryTree, parentPath);
      const options = getChildren(node);
      const currentSelection = selectedPath[level] || "all";

      openPicker(level, label, options, currentSelection);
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
    if (e.key === "Escape") {
      closePicker();
      closeModal();
    }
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
