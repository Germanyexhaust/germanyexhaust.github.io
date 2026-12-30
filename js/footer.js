async function loadFooter() {
  const placeholder = document.getElementById("footer-placeholder");
  if (!placeholder) return;

  try {
    const response = await fetch("footer.html");
    if (!response.ok) throw new Error("Failed to load footer");
    
    placeholder.innerHTML = await response.text();

    // Update the copyright year automatically
    const yearEl = placeholder.querySelector("[data-current-year]");
    if (yearEl) {
      yearEl.textContent = new Date().getFullYear();
    }
  } catch (err) {
    console.error("Footer load error:", err);
  }
}

loadFooter();
