// Utils for Lixo Zero Express
// Small, dependency-free helpers used by scripts.js (ESM)

export function rafThrottle(fn) {
  let ticking = false;
  let lastArgs;
  return function throttled(...args) {
    lastArgs = args;
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        fn.apply(this, lastArgs);
      });
    }
  };
}

export function idleTimer({
  timeout = 5000,
  onIdle = () => {},
  onActive = () => {},
} = {}) {
  let timerId = null;
  let idle = false;

  const reset = () => {
    clearTimeout(timerId);
    if (idle) {
      idle = false;
      onActive();
    }
    timerId = setTimeout(() => {
      idle = true;
      onIdle();
    }, timeout);
  };

  const onEvent = () => reset();

  const start = () => {
    ["pointerdown", "keydown", "scroll", "touchstart", "mousemove"].forEach(
      (ev) => {
        window.addEventListener(ev, onEvent, { passive: true });
      }
    );
    reset();
  };

  const stop = () => {
    ["pointerdown", "keydown", "scroll", "touchstart", "mousemove"].forEach(
      (ev) => {
        window.removeEventListener(ev, onEvent);
      }
    );
    clearTimeout(timerId);
  };

  return { start, stop, reset };
}

export async function copyToClipboard(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (_) {}
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return !!ok;
  } catch (_) {
    return false;
  }
}

export function inViewport(el) {
  if (!el) return false;
  const rect = el.getBoundingClientRect();
  return (
    rect.top < window.innerHeight &&
    rect.bottom > 0 &&
    rect.left < window.innerWidth &&
    rect.right > 0
  );
}
