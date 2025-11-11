// ui.js - UI behaviors extracted
import { prefersReducedMotion } from "./constants.js";
import { rafThrottle, idleTimer, inViewport } from "./utils.js";

export function setupBackToTop() {
  const btn = document.getElementById("backToTop");
  if (!btn) return;
  const attr = parseInt(btn.getAttribute("data-threshold") || "", 10);
  const threshold = Number.isFinite(attr) ? Math.max(0, attr) : 300;
  const onScroll = () => {
    const y = window.scrollY || document.documentElement.scrollTop;
    btn.classList.toggle("back-to-top--visible", y > threshold);
    document.body.classList.toggle("is-btt-visible", y > threshold);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  btn.addEventListener("click", () => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion.matches ? "auto" : "smooth",
    });
  });
}

export function setupParallaxHero() {
  const el = document.querySelector(".hero__art");
  if (!el || prefersReducedMotion.matches) return;
  const onScroll = rafThrottle(() => {
    const y = window.scrollY || document.documentElement.scrollTop;
    const shift = Math.min(60, y * 0.08);
    const scale = 1 + Math.min(0.02, y * 0.00006);
    el.style.transform = `translateY(${shift}px) scale(${scale})`;
  });
  window.addEventListener("scroll", onScroll, { passive: true });
}

export function setupInteractiveTilt() {
  if (prefersReducedMotion.matches) return;
  const sels = [
    ".guide-card",
    ".step-card",
    ".blog-card",
    ".project-card",
    ".testimonial-card",
  ];
  const cards = document.querySelectorAll(sels.join(","));
  const maxDeg = 6;
  cards.forEach((card) => {
    let rect;
    const onEnter = () => {
      rect = card.getBoundingClientRect();
      card.dataset.baseTransform = card.style.transform || "";
    };
    const onMove = (e) => {
      if (!rect) rect = card.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = (e.clientX - cx) / (rect.width / 2);
      const dy = (e.clientY - cy) / (rect.height / 2);
      const rotY = -dx * maxDeg;
      const rotX = dy * maxDeg;
      const base = card.dataset.baseTransform || "";
      card.style.transform = `${base} perspective(900px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateY(-4px)`;
    };
    const onLeave = () => {
      card.style.transform = card.dataset.baseTransform || "";
      delete card.dataset.baseTransform;
      rect = null;
    };
    card.addEventListener("mouseenter", onEnter);
    card.addEventListener("mousemove", rafThrottle(onMove));
    card.addEventListener("mouseleave", onLeave);
  });
}

export function setupPulseCta() {
  const timer = idleTimer({
    timeout: 5000,
    onIdle: () => {
      const cta = document.querySelector(".button--primary");
      if (cta && inViewport(cta)) cta.classList.add("pulse-active");
    },
    onActive: () => {
      document
        .querySelectorAll(".button--primary.pulse-active")
        .forEach((btn) => btn.classList.remove("pulse-active"));
    },
  });
  timer.start();
}

export function setupScrollSpy() {
  const nav = document.querySelector(".nav");
  if (!nav || !("IntersectionObserver" in window)) return;
  const links = Array.from(nav.querySelectorAll('a[href^="#"]'));
  const map = new Map();
  links.forEach((a) => {
    const id = a.getAttribute("href").slice(1);
    const el = document.getElementById(id);
    if (el) map.set(el, a);
  });
  let scheduled = false;
  let lastActive = null;
  const updateActive = (visible) => {
    let best = null;
    let bestRatio = 0;
    visible.forEach((v) => {
      if (v.intersectionRatio > bestRatio) {
        best = v;
        bestRatio = v.intersectionRatio;
      }
    });
    if (!best) return;
    const link = map.get(best.target);
    if (!link) return;
    if (lastActive === link) return;
    links.forEach((l) => l.classList.remove("active"));
    link.classList.add("active");
    lastActive = link;
  };
  const ioCallback = (entries) => {
    const visible = entries.filter((e) => e.isIntersecting);
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        updateActive(visible);
      });
    }
  };
  const obs = new IntersectionObserver(ioCallback, {
    rootMargin: "-40% 0px -50% 0px",
    threshold: [0, 0.25, 0.5, 0.75, 1],
  });
  map.forEach((_, el) => obs.observe(el));
}

// Modal com focus trap
export function showQrModal({ dataUrl, filename, title }) {
  const modal = document.getElementById("qrModal");
  const img = document.getElementById("qr-modal-img");
  const downloadBtn = document.getElementById("qr-modal-download");
  const titleEl = document.getElementById("qr-modal-title");
  if (!modal || !img || !downloadBtn) return;
  const prevFocus = document.activeElement;
  if (titleEl && title) titleEl.textContent = title;

  // Limpa QR anterior
  img.classList.remove("modal__img--visible");
  img.removeAttribute("src");
  img.alt = "QR Code gerado";
  // Atribui nova fonte (dataURL gerado)
  img.src = dataUrl;

  modal.classList.add("modal--open");
  modal.removeAttribute("aria-hidden");
  document.body.classList.add("modal-open");
  requestAnimationFrame(() => img.classList.add("modal__img--visible"));

  // Focus trap
  const focusables = Array.from(
    modal.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => !el.hasAttribute("disabled"));
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  (first || downloadBtn).focus();

  function onKey(e) {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
    if (e.key === "Tab") {
      if (focusables.length === 0) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }
  function onDismiss() {
    close();
  }
  function onBackdrop(e) {
    if (e.target.classList.contains("modal__backdrop")) close();
  }

  document.addEventListener("keydown", onKey);
  modal
    .querySelectorAll('[data-dismiss="modal"]')
    .forEach((btn) => btn.addEventListener("click", onDismiss));
  modal.addEventListener("click", onBackdrop);
  downloadBtn.onclick = () => {
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = filename || "qr.png";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  function close() {
    modal.classList.remove("modal--open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    img.classList.remove("modal__img--visible");
    img.removeAttribute("src");
    document.removeEventListener("keydown", onKey);
    modal
      .querySelectorAll('[data-dismiss="modal"]')
      .forEach((btn) => btn.removeEventListener("click", onDismiss));
    modal.removeEventListener("click", onBackdrop);
    if (prevFocus && typeof prevFocus.focus === "function") prevFocus.focus();
  }
}
