/* ============================================================
   ZeroUpload — 100% client-side PDF & Image Toolkit
   No uploads, no server, no build step required.
   ============================================================ */

(function () {
  "use strict";

  const cfg = window.APP_CONFIG || {};

  // ---- Config hydration (monetization links & sponsor slot) ----
  function initConfig() {
    const tipUrl = cfg.tipUrl || "https://ko-fi.com/";
    const tipLabel = cfg.tipLabel || "Buy me a coffee";

    const headerTip = document.getElementById("header-tip-btn");
    const headerTipLabel = document.getElementById("header-tip-label");
    const footerTip = document.getElementById("footer-tip-link");
    const toastTip = document.getElementById("toast-tip-link");

    if (headerTip) headerTip.href = tipUrl;
    if (headerTipLabel) headerTipLabel.textContent = tipLabel;
    if (footerTip) footerTip.href = tipUrl;
    if (toastTip) toastTip.href = tipUrl;

    const slot = document.getElementById("sponsor-slot");
    if (slot && cfg.adSlot) {
      if (!cfg.adSlot.enabled) {
        slot.hidden = true;
      } else {
        document.getElementById("sponsor-label").textContent = cfg.adSlot.label || "Sponsor";
        document.getElementById("sponsor-headline").textContent = cfg.adSlot.headline || "";
        document.getElementById("sponsor-desc").textContent = cfg.adSlot.description || "";
        const cta = document.getElementById("sponsor-cta");
        cta.textContent = cfg.adSlot.ctaText || "Learn more";
        cta.href = cfg.adSlot.ctaUrl || "#";
        if (/^https?:\/\//.test(cta.href)) {
          cta.target = "_blank";
          cta.rel = "noopener noreferrer sponsored";
        }
      }
    }
  }

  // ---- Utilities ----
  function formatBytes(bytes) {
    if (!bytes && bytes !== 0) return "";
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  }

  function sanitizeFilename(name, fallback, ext) {
    let clean = (name || "").trim() || fallback;
    clean = clean.replace(/[<>:"/\\|?*\x00-\x1F]/g, "_");
    if (ext && !clean.toLowerCase().endsWith(ext)) clean += ext;
    return clean;
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  let toastTimer = null;
  function showToast(text) {
    const toast = document.getElementById("toast");
    const toastText = document.getElementById("toast-text");
    if (!toast || !toastText) return;
    toastText.textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 5500);
  }

  function setStatus(id, msg, type = "") {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = msg;
    el.className = "status-msg" + (type ? " " + type : "");
  }

  function ensurePdfLib() {
    if (!window.PDFLib) {
      throw new Error("PDF engine is still loading or blocked. Please check your internet connection and refresh.");
    }
    return window.PDFLib;
  }

  function wireDropzone(zoneId, inputId, onFiles) {
    const zone = document.getElementById(zoneId);
    const input = document.getElementById(inputId);
    if (!zone || !input) return;

    zone.addEventListener("click", () => input.click());
    zone.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        input.click();
      }
    });
    input.addEventListener("change", () => {
      if (input.files && input.files.length) {
        onFiles(Array.from(input.files));
        input.value = "";
      }
    });

    ["dragenter", "dragover"].forEach((evt) => {
      zone.addEventListener(evt, (e) => {
        e.preventDefault();
        zone.classList.add("dragover");
      });
    });
    ["dragleave", "drop"].forEach((evt) => {
      zone.addEventListener(evt, (e) => {
        e.preventDefault();
        zone.classList.remove("dragover");
      });
    });
    zone.addEventListener("drop", (e) => {
      if (e.dataTransfer && e.dataTransfer.files.length) {
        onFiles(Array.from(e.dataTransfer.files));
      }
    });
  }

  // ---- Tab Navigation ----
  const tabs = Array.from(document.querySelectorAll(".tool-tab"));
  const panels = {
    merge: document.getElementById("panel-merge"),
    split: document.getElementById("panel-split"),
    img2pdf: document.getElementById("panel-img2pdf"),
    compress: document.getElementById("panel-compress"),
  };

  function activateTab(tool) {
    if (!panels[tool]) tool = "merge";
    tabs.forEach((btn) => {
      const isMatch = btn.dataset.tool === tool;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-selected", String(isMatch));
    });
    Object.entries(panels).forEach(([key, panel]) => {
      if (panel) panel.classList.toggle("active", key === tool);
    });
    if (location.hash !== "#" + tool) {
      history.replaceState(null, "", "#" + tool);
    }
  }

  tabs.forEach((btn) => {
    btn.addEventListener("click", () => activateTab(btn.dataset.tool));
  });

  // ============================================================
  // TOOL 1: Merge PDF
  // ============================================================
  const mergeFiles = [];
  const listMerge = document.getElementById("list-merge");
  const runMergeBtn = document.getElementById("run-merge");
  const clearMergeBtn = document.getElementById("clear-merge");

  function renderMergeList() {
    listMerge.innerHTML = "";
    mergeFiles.forEach((file, idx) => {
      const li = document.createElement("li");
      li.className = "file-item";
      li.innerHTML = `
        <div class="file-meta">
          <div class="file-name"></div>
          <div class="file-sub">${formatBytes(file.size)}</div>
        </div>
        <div class="file-controls">
          <button class="icon-btn" type="button" title="Move up" ${idx === 0 ? "disabled" : ""}>↑</button>
          <button class="icon-btn" type="button" title="Move down" ${idx === mergeFiles.length - 1 ? "disabled" : ""}>↓</button>
          <button class="icon-btn danger" type="button" title="Remove">✕</button>
        </div>
      `;
      li.querySelector(".file-name").textContent = file.name;
      const [up, down, del] = li.querySelectorAll(".icon-btn");
      up.addEventListener("click", () => {
        [mergeFiles[idx - 1], mergeFiles[idx]] = [mergeFiles[idx], mergeFiles[idx - 1]];
        renderMergeList();
      });
      down.addEventListener("click", () => {
        [mergeFiles[idx + 1], mergeFiles[idx]] = [mergeFiles[idx], mergeFiles[idx + 1]];
        renderMergeList();
      });
      del.addEventListener("click", () => {
        mergeFiles.splice(idx, 1);
        renderMergeList();
      });
      listMerge.appendChild(li);
    });
    runMergeBtn.disabled = mergeFiles.length < 2;
    clearMergeBtn.hidden = mergeFiles.length === 0;
  }

  wireDropzone("drop-merge", "input-merge", (files) => {
    const pdfs = files.filter((f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"));
    if (!pdfs.length) {
      setStatus("status-merge", "Please select PDF files only.", "error");
      return;
    }
    mergeFiles.push(...pdfs);
    renderMergeList();
    setStatus("status-merge", mergeFiles.length < 2 ? "Add at least one more PDF to merge." : `${mergeFiles.length} PDFs ready to merge.`);
  });

  clearMergeBtn.addEventListener("click", () => {
    mergeFiles.length = 0;
    renderMergeList();
    setStatus("status-merge", "");
  });

  runMergeBtn.addEventListener("click", async () => {
    try {
      const { PDFDocument } = ensurePdfLib();
      runMergeBtn.disabled = true;
      setStatus("status-merge", "Merging PDFs locally...");
      const merged = await PDFDocument.create();
      let totalPages = 0;

      for (const file of mergeFiles) {
        const bytes = await file.arrayBuffer();
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const pages = await merged.copyPages(doc, doc.getPageIndices());
        pages.forEach((p) => merged.addPage(p));
        totalPages += pages.length;
      }

      const outBytes = await merged.save();
      const filename = sanitizeFilename(document.getElementById("merge-filename").value, "merged.pdf", ".pdf");
      downloadBlob(new Blob([outBytes], { type: "application/pdf" }), filename);
      setStatus("status-merge", `Done! Merged ${mergeFiles.length} files (${totalPages} pages) into ${filename}.`, "success");
      showToast(`Merged ${totalPages} pages — saved as ${filename}`);
    } catch (err) {
      setStatus("status-merge", err.message || "Could not merge PDFs.", "error");
    } finally {
      runMergeBtn.disabled = mergeFiles.length < 2;
    }
  });

  // ============================================================
  // TOOL 2: Split / Extract PDF
  // ============================================================
  let splitFile = null;
  let splitDocBytes = null;
  let splitPageCount = 0;

  const splitInfo = document.getElementById("split-info");
  const runSplitBtn = document.getElementById("run-split");

  function parsePageRanges(input, maxPages) {
    const trimmed = (input || "").trim();
    if (!trimmed) {
      return Array.from({ length: maxPages }, (_, i) => i);
    }
    const indices = new Set();
    const parts = trimmed.split(",");
    for (const raw of parts) {
      const part = raw.trim();
      if (!part) continue;
      const rangeMatch = part.match(/^(\d+)\s*-\s*(\d+)$/);
      if (rangeMatch) {
        let start = parseInt(rangeMatch[1], 10);
        let end = parseInt(rangeMatch[2], 10);
        if (start > end) [start, end] = [end, start];
        for (let p = start; p <= end; p++) {
          if (p >= 1 && p <= maxPages) indices.add(p - 1);
        }
      } else if (/^\d+$/.test(part)) {
        const p = parseInt(part, 10);
        if (p >= 1 && p <= maxPages) indices.add(p - 1);
      } else {
        throw new Error(`Invalid page range: "${part}". Use numbers like 1-3, 5, 8.`);
      }
    }
    if (indices.size === 0) {
      throw new Error(`No valid pages selected. This PDF has ${maxPages} page(s).`);
    }
    return Array.from(indices).sort((a, b) => a - b);
  }

  wireDropzone("drop-split", "input-split", async (files) => {
    const file = files[0];
    if (!file || !(file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf"))) {
      setStatus("status-split", "Please select a valid PDF file.", "error");
      return;
    }
    try {
      const { PDFDocument } = ensurePdfLib();
      setStatus("status-split", "Reading PDF locally...");
      const bytes = await file.arrayBuffer();
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      splitFile = file;
      splitDocBytes = bytes;
      splitPageCount = doc.getPageCount();
      document.getElementById("split-file-name").textContent = file.name;
      document.getElementById("split-page-count").textContent = `${splitPageCount} page${splitPageCount === 1 ? "" : "s"}`;
      splitInfo.hidden = false;
      runSplitBtn.disabled = false;
      setStatus("status-split", "Enter page numbers or ranges to extract.");
    } catch (err) {
      setStatus("status-split", err.message || "Could not read PDF.", "error");
    }
  });

  document.getElementById("clear-split").addEventListener("click", () => {
    splitFile = null;
    splitDocBytes = null;
    splitPageCount = 0;
    splitInfo.hidden = true;
    runSplitBtn.disabled = true;
    document.getElementById("split-ranges").value = "";
    setStatus("status-split", "");
  });

  runSplitBtn.addEventListener("click", async () => {
    if (!splitDocBytes) return;
    try {
      const { PDFDocument } = ensurePdfLib();
      runSplitBtn.disabled = true;
      const rangeInput = document.getElementById("split-ranges").value;
      const pageIndices = parsePageRanges(rangeInput, splitPageCount);

      setStatus("status-split", `Extracting ${pageIndices.length} page(s)...`);
      const src = await PDFDocument.load(splitDocBytes, { ignoreEncryption: true });
      const out = await PDFDocument.create();
      const copied = await out.copyPages(src, pageIndices);
      copied.forEach((p) => out.addPage(p));

      const outBytes = await out.save();
      const filename = sanitizeFilename(document.getElementById("split-filename").value, "extracted.pdf", ".pdf");
      downloadBlob(new Blob([outBytes], { type: "application/pdf" }), filename);
      setStatus("status-split", `Done! Extracted ${pageIndices.length} page(s) into ${filename}.`, "success");
      showToast(`Extracted ${pageIndices.length} page(s) — saved as ${filename}`);
    } catch (err) {
      setStatus("status-split", err.message || "Could not split PDF.", "error");
    } finally {
      runSplitBtn.disabled = !splitDocBytes;
    }
  });

  // ============================================================
  // TOOL 3: Images to PDF
  // ============================================================
  const img2pdfFiles = [];
  const listImg2pdf = document.getElementById("list-img2pdf");
  const runImg2pdfBtn = document.getElementById("run-img2pdf");
  const clearImg2pdfBtn = document.getElementById("clear-img2pdf");

  function renderImg2pdfList() {
    listImg2pdf.innerHTML = "";
    img2pdfFiles.forEach((item, idx) => {
      const li = document.createElement("li");
      li.className = "file-item";
      li.innerHTML = `
        <img class="file-thumb" src="${item.url}" alt="" />
        <div class="file-meta">
          <div class="file-name"></div>
          <div class="file-sub">${formatBytes(item.file.size)}</div>
        </div>
        <div class="file-controls">
          <button class="icon-btn" type="button" title="Move up" ${idx === 0 ? "disabled" : ""}>↑</button>
          <button class="icon-btn" type="button" title="Move down" ${idx === img2pdfFiles.length - 1 ? "disabled" : ""}>↓</button>
          <button class="icon-btn danger" type="button" title="Remove">✕</button>
        </div>
      `;
      li.querySelector(".file-name").textContent = item.file.name;
      const [up, down, del] = li.querySelectorAll(".icon-btn");
      up.addEventListener("click", () => {
        [img2pdfFiles[idx - 1], img2pdfFiles[idx]] = [img2pdfFiles[idx], img2pdfFiles[idx - 1]];
        renderImg2pdfList();
      });
      down.addEventListener("click", () => {
        [img2pdfFiles[idx + 1], img2pdfFiles[idx]] = [img2pdfFiles[idx], img2pdfFiles[idx + 1]];
        renderImg2pdfList();
      });
      del.addEventListener("click", () => {
        URL.revokeObjectURL(item.url);
        img2pdfFiles.splice(idx, 1);
        renderImg2pdfList();
      });
      listImg2pdf.appendChild(li);
    });
    runImg2pdfBtn.disabled = img2pdfFiles.length === 0;
    clearImg2pdfBtn.hidden = img2pdfFiles.length === 0;
  }

  wireDropzone("drop-img2pdf", "input-img2pdf", (files) => {
    const imgs = files.filter((f) => f.type.startsWith("image/"));
    if (!imgs.length) {
      setStatus("status-img2pdf", "Please select JPG, PNG, or WebP images.", "error");
      return;
    }
    imgs.forEach((file) => img2pdfFiles.push({ file, url: URL.createObjectURL(file) }));
    renderImg2pdfList();
    setStatus("status-img2pdf", `${img2pdfFiles.length} image(s) ready.`);
  });

  clearImg2pdfBtn.addEventListener("click", () => {
    img2pdfFiles.forEach((item) => URL.revokeObjectURL(item.url));
    img2pdfFiles.length = 0;
    renderImg2pdfList();
    setStatus("status-img2pdf", "");
  });

  async function fileToImageBitmapOrImg(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error(`Could not decode image: ${file.name}`));
      };
      img.src = url;
    });
  }

  async function rasterizeToJpegBytes(file) {
    const img = await fileToImageBitmapOrImg(file);
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    const blob = await new Promise((res) => canvas.toBlob(res, "image/jpeg", 0.92));
    return blob.arrayBuffer();
  }

  runImg2pdfBtn.addEventListener("click", async () => {
    try {
      const { PDFDocument } = ensurePdfLib();
      runImg2pdfBtn.disabled = true;
      setStatus("status-img2pdf", "Building PDF locally...");

      const pdf = await PDFDocument.create();
      const pageSizeMode = document.getElementById("img2pdf-size").value;
      const margin = parseInt(document.getElementById("img2pdf-margin").value, 10) || 0;

      for (const item of img2pdfFiles) {
        const f = item.file;
        let embedded;
        if (f.type === "image/png") {
          embedded = await pdf.embedPng(await f.arrayBuffer());
        } else if (f.type === "image/jpeg") {
          embedded = await pdf.embedJpg(await f.arrayBuffer());
        } else {
          // Convert WebP or other browser-supported format to JPEG for pdf-lib
          embedded = await pdf.embedJpg(await rasterizeToJpegBytes(f));
        }

        const dims = embedded.scale(1);
        let pageW, pageH;
        if (pageSizeMode === "letter") {
          pageW = 612;
          pageH = 792;
        } else if (pageSizeMode === "a4") {
          pageW = 595.28;
          pageH = 841.89;
        } else {
          pageW = dims.width + margin * 2;
          pageH = dims.height + margin * 2;
        }

        const page = pdf.addPage([pageW, pageH]);
        const maxW = Math.max(10, pageW - margin * 2);
        const maxH = Math.max(10, pageH - margin * 2);
        const scale = Math.min(maxW / dims.width, maxH / dims.height);
        const drawW = dims.width * scale;
        const drawH = dims.height * scale;

        page.drawImage(embedded, {
          x: (pageW - drawW) / 2,
          y: (pageH - drawH) / 2,
          width: drawW,
          height: drawH,
        });
      }

      const outBytes = await pdf.save();
      const filename = sanitizeFilename(document.getElementById("img2pdf-filename").value, "images.pdf", ".pdf");
      downloadBlob(new Blob([outBytes], { type: "application/pdf" }), filename);
      setStatus("status-img2pdf", `Done! Created ${filename} with ${img2pdfFiles.length} page(s).`, "success");
      showToast(`Created PDF (${img2pdfFiles.length} pages) — saved as ${filename}`);
    } catch (err) {
      setStatus("status-img2pdf", err.message || "Could not create PDF.", "error");
    } finally {
      runImg2pdfBtn.disabled = img2pdfFiles.length === 0;
    }
  });

  // ============================================================
  // TOOL 4: Compress & Convert Images
  // ============================================================
  const compressItems = [];
  const listCompress = document.getElementById("list-compress");
  const runCompressBtn = document.getElementById("run-compress");
  const clearCompressBtn = document.getElementById("clear-compress");
  const qualityInput = document.getElementById("compress-quality");
  const qualityVal = document.getElementById("compress-quality-val");
  const formatSelect = document.getElementById("compress-format");
  const maxWidthSelect = document.getElementById("compress-maxwidth");
  const compressSummary = document.getElementById("compress-summary");

  qualityInput.addEventListener("input", () => {
    qualityVal.textContent = qualityInput.value + "%";
  });

  function renderCompressList() {
    listCompress.innerHTML = "";
    let origTotal = 0;
    let newTotal = 0;
    let hasCompressed = false;

    compressItems.forEach((item, idx) => {
      origTotal += item.file.size;
      let savingHtml = "";
      if (item.outBlob) {
        hasCompressed = true;
        newTotal += item.outBlob.size;
        const pct = Math.round((1 - item.outBlob.size / item.file.size) * 100);
        const label = pct >= 0 ? `${pct}% smaller` : `+${Math.abs(pct)}%`;
        savingHtml = ` → <strong>${formatBytes(item.outBlob.size)}</strong> <span class="file-savings">(${label})</span>`;
      }

      const li = document.createElement("li");
      li.className = "file-item";
      li.innerHTML = `
        <img class="file-thumb" src="${item.url}" alt="" />
        <div class="file-meta">
          <div class="file-name"></div>
          <div class="file-sub">${formatBytes(item.file.size)}${savingHtml}</div>
        </div>
        <div class="file-controls">
          ${item.outBlob ? '<button class="icon-btn" type="button" title="Download this image">↓</button>' : ""}
          <button class="icon-btn danger" type="button" title="Remove">✕</button>
        </div>
      `;
      li.querySelector(".file-name").textContent = item.file.name;
      const btns = li.querySelectorAll(".icon-btn");
      if (item.outBlob) {
        btns[0].addEventListener("click", () => downloadBlob(item.outBlob, item.outName));
        btns[1].addEventListener("click", () => {
          URL.revokeObjectURL(item.url);
          compressItems.splice(idx, 1);
          renderCompressList();
        });
      } else {
        btns[0].addEventListener("click", () => {
          URL.revokeObjectURL(item.url);
          compressItems.splice(idx, 1);
          renderCompressList();
        });
      }
      listCompress.appendChild(li);
    });

    if (hasCompressed && origTotal > 0) {
      const savedBytes = origTotal - newTotal;
      const pct = Math.round((savedBytes / origTotal) * 100);
      compressSummary.textContent = `Total: ${formatBytes(origTotal)} → ${formatBytes(newTotal)} (${pct >= 0 ? pct + "% saved" : Math.abs(pct) + "% larger"})`;
    } else if (compressItems.length) {
      compressSummary.textContent = `${compressItems.length} image(s) · ${formatBytes(origTotal)} total`;
    } else {
      compressSummary.textContent = "";
    }

    runCompressBtn.disabled = compressItems.length === 0;
    clearCompressBtn.hidden = compressItems.length === 0;
  }

  wireDropzone("drop-compress", "input-compress", (files) => {
    const imgs = files.filter((f) => f.type.startsWith("image/"));
    if (!imgs.length) {
      setStatus("status-compress", "Please select JPG, PNG, or WebP images.", "error");
      return;
    }
    imgs.forEach((file) => compressItems.push({ file, url: URL.createObjectURL(file), outBlob: null, outName: "" }));
    renderCompressList();
    setStatus("status-compress", "Adjust quality/format and click Compress & Download All.");
  });

  clearCompressBtn.addEventListener("click", () => {
    compressItems.forEach((item) => URL.revokeObjectURL(item.url));
    compressItems.length = 0;
    renderCompressList();
    setStatus("status-compress", "");
  });

  function extForMime(mime) {
    if (mime === "image/webp") return ".webp";
    if (mime === "image/jpeg") return ".jpg";
    return ".png";
  }

  async function compressOne(file, mime, quality, maxWidth) {
    const img = await fileToImageBitmapOrImg(file);
    let w = img.naturalWidth;
    let h = img.naturalHeight;
    if (maxWidth > 0 && w > maxWidth) {
      h = Math.round((h * maxWidth) / w);
      w = maxWidth;
    }
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (mime === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(img, 0, 0, w, h);
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error(`Failed to compress ${file.name}`))),
        mime,
        quality
      );
    });
  }

  runCompressBtn.addEventListener("click", async () => {
    try {
      runCompressBtn.disabled = true;
      const mime = formatSelect.value;
      const quality = Math.max(0.15, Math.min(1, parseInt(qualityInput.value, 10) / 100));
      const maxWidth = parseInt(maxWidthSelect.value, 10) || 0;
      const ext = extForMime(mime);

      setStatus("status-compress", "Compressing images locally...");

      for (let i = 0; i < compressItems.length; i++) {
        const item = compressItems[i];
        const blob = await compressOne(item.file, mime, quality, maxWidth);
        const base = item.file.name.replace(/\.[^/.]+$/, "");
        item.outBlob = blob;
        item.outName = sanitizeFilename(`${base}-compressed`, `image-${i + 1}`, ext);
        downloadBlob(blob, item.outName);
        if (compressItems.length > 1) {
          await new Promise((r) => setTimeout(r, 150));
        }
      }

      renderCompressList();
      setStatus("status-compress", `Done! Compressed and downloaded ${compressItems.length} image(s).`, "success");
      showToast(`Compressed ${compressItems.length} image(s) successfully`);
    } catch (err) {
      setStatus("status-compress", err.message || "Could not compress images.", "error");
    } finally {
      runCompressBtn.disabled = compressItems.length === 0;
    }
  });

  // ---- Init ----
  initConfig();
  const initialHash = location.hash.replace("#", "");
  const defaultTool = document.body.dataset.defaultTool || "merge";
  activateTab(panels[initialHash] ? initialHash : defaultTool);
})();
