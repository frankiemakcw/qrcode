(() => {
  const contentEl = document.getElementById("content");
  const sizeEl = document.getElementById("size");
  const marginEl = document.getElementById("margin");
  const levelEl = document.getElementById("level");
  const fgEl = document.getElementById("fg");
  const bgEl = document.getElementById("bg");
  const qrHost = document.getElementById("qrcode");
  const downloadPngBtn = document.getElementById("downloadPng");
  const statusEl = document.getElementById("status");

  let lastPayload = "";
  let lastDataUrl = "";
  let debounceTimer = 0;

  const levelMap = {
    L: QRCode.CorrectLevel.L,
    M: QRCode.CorrectLevel.M,
    Q: QRCode.CorrectLevel.Q,
    H: QRCode.CorrectLevel.H,
  };

  function setButtonsEnabled(enabled) {
    downloadPngBtn.disabled = !enabled;
  }

  function setStatus(message) {
    statusEl.textContent = message;
  }

  function slugFromContent(value) {
    const base = value
      .trim()
      .slice(0, 32)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return base || "qr-code";
  }

  function clearQr() {
    qrHost.innerHTML = "";
    lastPayload = "";
    lastDataUrl = "";
    setButtonsEnabled(false);
  }

  function createPaddedCanvas(source, totalSize, margin, bgColor) {
    const canvas = document.createElement("canvas");
    canvas.width = totalSize;
    canvas.height = totalSize;

    const ctx = canvas.getContext("2d");
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, totalSize, totalSize);

    const inner = Math.max(totalSize - margin * 2, 32);
    ctx.drawImage(source, margin, margin, inner, inner);
    return canvas;
  }

  function renderQr() {
    const text = contentEl.value.trim();

    if (!text) {
      clearQr();
      setStatus("");
      return;
    }

    if (typeof QRCode === "undefined") {
      clearQr();
      setStatus("QR library failed to load. Refresh the page.");
      return;
    }

    const totalSize = Number(sizeEl.value);
    const margin = Number(marginEl.value);
    const inner = Math.max(totalSize - margin * 2, 32);
    const bgColor = bgEl.value;

    const temp = document.createElement("div");
    temp.style.cssText = "position:absolute;left:-9999px;top:-9999px;";
    document.body.appendChild(temp);

    try {
      new QRCode(temp, {
        text,
        width: inner,
        height: inner,
        colorDark: fgEl.value,
        colorLight: bgColor,
        correctLevel: levelMap[levelEl.value] ?? QRCode.CorrectLevel.M,
      });

      const source = temp.querySelector("canvas") || temp.querySelector("img");
      if (!source) {
        throw new Error("QR render produced no image");
      }

      const padded = createPaddedCanvas(source, totalSize, margin, bgColor);
      qrHost.innerHTML = "";
      qrHost.appendChild(padded);

      lastPayload = text;
      lastDataUrl = padded.toDataURL("image/png");
      setButtonsEnabled(true);
      setStatus("Ready to download");
    } catch (error) {
      clearQr();
      setStatus("Could not generate this QR code. Try shorter content.");
      console.error(error);
    } finally {
      temp.remove();
    }
  }

  function downloadPng() {
    if (!lastPayload || !lastDataUrl) return;

    const link = document.createElement("a");
    link.download = `${slugFromContent(lastPayload)}.png`;
    link.href = lastDataUrl;
    link.click();
    setStatus("PNG downloaded");
  }

  function scheduleRender() {
    window.clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(renderQr, 120);
  }

  contentEl.addEventListener("input", scheduleRender);
  sizeEl.addEventListener("change", renderQr);
  marginEl.addEventListener("change", renderQr);
  levelEl.addEventListener("change", renderQr);
  fgEl.addEventListener("input", renderQr);
  bgEl.addEventListener("input", renderQr);
  downloadPngBtn.addEventListener("click", downloadPng);

  contentEl.focus();
})();
