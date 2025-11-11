// Minimal QR Code generator (Version 1-L) for short URLs/text.
// Supports up to 25 alphanumeric chars (A-Z0-9 $%*+-./:). Falls back to byte mode for others (length <= 17).
// This is a simplified implementation focusing on version 1, error correction level L.
// Not intended for very long strings; will truncate if needed. MIT-like original implementation.

// Wrapper utilitário para a biblioteca qrcode.js externa.
// Responsável por gerar e inserir o QR na imagem do modal e retornar um dataURL para download.
// Assume que o script assets/vendor/qrcode.min.js já foi carregado e QRCode está disponível em window.
export async function generateQrDataUrl(text, size = 256, options = {}) {
  if (typeof text !== "string") text = String(text);
  // Garante que o elemento temporário exista para renderização invisível.
  const tempId = "__qr-temp";
  let temp = document.getElementById(tempId);
  if (!temp) {
    temp = document.createElement("div");
    temp.id = tempId;
    temp.style.position = "absolute";
    temp.style.left = "-9999px";
    temp.style.top = "0";
    temp.style.width = size + "px";
    temp.style.height = size + "px";
    document.body.appendChild(temp);
  }
  temp.innerHTML = "";
  const config = {
    text,
    width: size,
    height: size,
    colorDark: options.colorDark || "#000000",
    colorLight: options.colorLight || "#ffffff",
    correctLevel: window.QRCode?.CorrectLevel?.H || 2,
  };
  try {
    // Instancia QRCode na div oculta.
    const qr = new window.QRCode(temp, config);
    // Aguarda próximo frame para garantir que canvas/img esteja pronto.
    await new Promise((resolve) => requestAnimationFrame(resolve));
    // Tenta extrair canvas ou imagem gerada.
    const canvas = temp.querySelector("canvas");
    if (canvas) {
      return canvas.toDataURL("image/png");
    }
    const img = temp.querySelector("img");
    if (img && img.src) return img.src;
    throw new Error("QR não pôde ser gerado");
  } catch (e) {
    console.error("Falha ao gerar QR via qrcode.js", e);
    throw e;
  }
}