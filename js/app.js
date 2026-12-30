const REMOTE_CONFIG_URL =
  "https://raw.githubusercontent.com/Germanyexhaust/germanyexhaust.github.io/refs/heads/main/js/config.js";

const DEFAULT_CONFIG = {
  brandName: "Germany Exhaust",
  phone: "+201288363022",
  whatsapp: "201288363022",
  email: "info@germanyexhaust.com",
  address: "El Mokattam, Cairo, Egypt",
  mapUrl: "https://maps.app.goo.gl/WJEjesS9J1JMUkFQ7",
  instagram: "https://www.instagram.com/germanyexhaust.shop",
  facebook: "https://www.facebook.com/germanyexhaust.shop",
  tiktok: "https://www.tiktok.com/@germanyexhaust",
  imageBaseUrl:
    "https://raw.githubusercontent.com/Germanyexhaust/germanyexhaust.github.io/main/img/",
};

function parseRemoteConfig(rawText) {
  // Safely extract common JS object patterns (window.CONFIG = {...}, const config = {...}, export default {...})
  try {
    const match = rawText.match(/\{[\s\S]*\}/);
    if (!match) return {};
    // Attempt strict JSON parse first, then safe Function evaluation for JS object literals
    try {
      return JSON.parse(match[0]);
    } catch {
      const evaluated = new Function(`"use strict"; return (${match[0]});`)();
      return evaluated && typeof evaluated === "object" ? evaluated : {};
    }
  } catch {
    return {};
  }
}

export async function loadGlobalConfig() {
  try {
    const res = await fetch(REMOTE_CONFIG_URL, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    const remote = parseRemoteConfig(text);
    return { ...DEFAULT_CONFIG, ...remote };
  } catch (err) {
    console.warn("Using fallback config (remote fetch unavailable):", err.message);
    return { ...DEFAULT_CONFIG };
  }
}

export async function fetchJSON(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to load ${path}: HTTP ${res.status}`);
  return res.json();
}

export function resolveImageUrl(imageField, baseUrl = "/img/") {
  if (!imageField) return "img/placeholder.svg";
  if (/^https?:\/\//i.test(imageField)) return imageField;
  const cleanFile = imageField.replace(/^\/?img\//i, "").replace(/^\/+/, "");
  const cleanBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return `${cleanBase}${cleanFile}`;
}

export function buildWhatsAppUrl(phoneOrNumber, message = "") {
  const digits = String(phoneOrNumber || "").replace(/\D/g, "");
  if (!digits) return "#";
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${digits}${encoded ? `?text=${encoded}` : ""}`;
}

export function showToast(message) {
  let toast = document.getElementById("app-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "app-toast";
    toast.className = "toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2200);
}

export function initNavigation(config) {
  const brandEls = document.querySelectorAll("[data-brand-name]");
  brandEls.forEach((el) => {
    el.textContent = config.brandName || DEFAULT_CONFIG.brandName;
  });

  const yearEl = document.querySelector("[data-current-year]");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const toggle = document.querySelector("[data-nav-toggle]");
  const nav = document.querySelector("[data-site-nav]");
  if (!toggle || !nav) return;

  toggle.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(isOpen));
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    });
  });
}
