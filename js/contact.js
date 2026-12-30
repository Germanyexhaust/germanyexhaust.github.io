import {
  loadGlobalConfig,
  fetchJSON,
  initNavigation,
  buildWhatsAppUrl,
  showToast,
} from "./app.js";

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(`Copied: ${text}`);
  } catch {
    showToast("Copy failed — please copy manually");
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  const config = await loadGlobalConfig();
  initNavigation(config);

  const grid = document.querySelector("[data-contact-grid]");
  const titleEl = document.querySelector("[data-contact-title]");
  const subtitleEl = document.querySelector("[data-contact-subtitle]");

  try {
    const data = await fetchJSON("js/contact.json");
    if (titleEl) titleEl.textContent = data.title || "Contact Us";
    if (subtitleEl) subtitleEl.textContent = data.subtitle || "";

    const channels = (data.channels || []).map((ch) => {
      let href = ch.href;
      let value = ch.value;

      if (ch.type === "phone") {
        value = config.phone || value;
        href = `tel:${value}`;
      } else if (ch.type === "whatsapp") {
        value = config.whatsapp || config.phone || value;
        href = buildWhatsAppUrl(value, ch.message || "Hello Germany Exhaust!");
      } else if (ch.type === "map") {
        href = config.mapUrl || href;
        value = config.address || value;
      } else if (ch.type === "email") {
        value = config.email || value;
        href = `mailto:${value}`;
      }
      return { ...ch, value, href };
    });

    if (grid) {
      grid.innerHTML = channels
        .map(
          (ch) => `
          <article class="contact-card">
            <h3>${ch.label}</h3>
            <p>${ch.value || ""}</p>
            <div class="contact-card-actions">
              <a
                class="btn ${ch.type === "whatsapp" ? "btn-whatsapp" : "btn-primary"}"
                href="${ch.href || "#"}"
                ${ch.external ? 'target="_blank" rel="noopener noreferrer"' : ""}
              >
                ${ch.actionLabel || "Open"}
              </a>
              ${
                ch.copyable && ch.value
                  ? `<button type="button" class="btn btn-secondary" data-copy="${ch.value}">Copy</button>`
                  : ""
              }
            </div>
          </article>
        `
        )
        .join("");

      grid.addEventListener("click", (e) => {
        const copyBtn = e.target.closest("[data-copy]");
        if (copyBtn) copyText(copyBtn.dataset.copy);
      });
    }
  } catch (err) {
    console.error("Contact JSON error:", err);
  }
});