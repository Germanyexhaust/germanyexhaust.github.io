import { loadGlobalConfig, fetchJSON, initNavigation } from "./app.js";

document.addEventListener("DOMContentLoaded", async () => {
  const config = await loadGlobalConfig();
  initNavigation(config);

  try {
    const data = await fetchJSON("js/index.json");

    if (data.meta?.title) document.title = data.meta.title;

    // Bind hero text
    const heroBadge = document.querySelector("[data-hero-badge]");
    const heroTitle = document.querySelector("[data-hero-title]");
    const heroDesc = document.querySelector("[data-hero-subtitle]");
    const heroPrimary = document.querySelector("[data-hero-cta-primary]");
    const heroSecondary = document.querySelector("[data-hero-cta-secondary]");

    if (heroBadge) heroBadge.textContent = data.hero?.badge || "";
    if (heroTitle) heroTitle.textContent = data.hero?.title || "";
    if (heroDesc) heroDesc.textContent = data.hero?.subtitle || "";
    if (heroPrimary && data.hero?.primaryCta) {
      heroPrimary.textContent = data.hero.primaryCta.label;
      heroPrimary.href = data.hero.primaryCta.href;
    }
    if (heroSecondary && data.hero?.secondaryCta) {
      heroSecondary.textContent = data.hero.secondaryCta.label;
      heroSecondary.href = data.hero.secondaryCta.href;
    }

    // Bind value propositions
    const vpTitle = document.querySelector("[data-vp-title]");
    const vpSubtitle = document.querySelector("[data-vp-subtitle]");
    const vpGrid = document.querySelector("[data-vp-grid]");

    if (vpTitle) vpTitle.textContent = data.valueProps?.title || "";
    if (vpSubtitle) vpSubtitle.textContent = data.valueProps?.subtitle || "";
    if (vpGrid && Array.isArray(data.valueProps?.items)) {
      vpGrid.innerHTML = data.valueProps.items
        .map(
          (item) => `
          <article class="card">
            <h3>${item.title}</h3>
            <p>${item.description}</p>
          </article>
        `
        )
        .join("");
    }

    // Bind CTA banner
    const ctaTitle = document.querySelector("[data-cta-title]");
    const ctaDesc = document.querySelector("[data-cta-desc]");
    const ctaBtn = document.querySelector("[data-cta-button]");

    if (ctaTitle) ctaTitle.textContent = data.ctaBanner?.title || "";
    if (ctaDesc) ctaDesc.textContent = data.ctaBanner?.description || "";
    if (ctaBtn && data.ctaBanner?.button) {
      ctaBtn.textContent = data.ctaBanner.button.label;
      ctaBtn.href = data.ctaBanner.button.href;
    }
  } catch (err) {
    console.error("Home page JSON error:", err);
  }
});