const pdfDocCacheMap = new Map();

document.addEventListener("DOMContentLoaded", () => {
  const uploadForm = document.getElementById("uploadForm");
  const pdfInput = document.getElementById("pdfInput");
  const uploadBtn = document.getElementById("uploadBtn");
  const chatForm = document.getElementById("chatForm");
  const userQuery = document.getElementById("userQuery");
  const chatMessages = document.getElementById("chatMessages");
  const typingIndicator = document.getElementById("typingIndicator");

  // 1. PDF File Upload Handler (Multi-PDF Support)
  if (uploadForm) {
    uploadForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const files = pdfInput.files;

      if (!files || files.length === 0) {
        alert("Vui lòng chọn ít nhất 1 file PDF để tải lên!");
        return;
      }

      const formData = new FormData();
      for (let i = 0; i < files.length; i++) {
        formData.append("pdfFiles", files[i]);
      }

      uploadBtn.disabled = true;
      uploadBtn.innerHTML = `<i class="fa-solid fa-spinner animate-spin"></i> <span>Đang xử lý ${files.length} file PDF...</span>`;

      try {
        const response = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        const data = await response.json();

        if (data.success) {
          showNotification(data.message || "Tải các file PDF thành công!", "success");
          window.location.reload();
        } else {
          showNotification(data.message || "Lỗi tải file", "error");
        }
      } catch (err) {
        console.error(err);
        showNotification("Lỗi kết nối tới server.", "error");
      } finally {
        uploadBtn.disabled = false;
        uploadBtn.innerHTML = `<i class="fa-solid fa-upload"></i> <span>Upload & Nạp Các File PDF</span>`;
      }
    });
  }

  // 2. Chat Query Form Handler
  if (chatForm) {
    chatForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      await sendMessage();
    });
  }

  async function sendMessage() {
    const query = userQuery.value.trim();
    if (!query) return;

    appendMessage("user", query);
    userQuery.value = "";
    userQuery.style.height = "auto";

    typingIndicator.classList.remove("hidden");
    scrollToBottom();

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: query }),
      });

      const data = await response.json();

      if (data.success) {
        await appendMessage("bot", data.answer, data.sources, data.graphData);
      } else {
        await appendMessage("bot", `⚠️ ${data.message}`);
      }
    } catch (error) {
      console.error(error);
      await appendMessage("bot", "⚠️ Không thể kết nối tới Gemini API Server.");
    } finally {
      typingIndicator.classList.add("hidden");
      scrollToBottom();
    }
  }

  // Append Message to Chat Box
  async function appendMessage(sender, text, sources = null, graphData = null) {
    const msgDiv = document.createElement("div");
    msgDiv.className = `flex items-start gap-3 ${sender === "user" ? "justify-end" : "max-w-[88%]"}`;

    if (sender === "user") {
      msgDiv.innerHTML = `
        <div class="bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-2xl rounded-tr-none px-4 py-3 text-xs leading-relaxed max-w-[80%] shadow-lg shadow-indigo-600/10">
          <p>${escapeHtml(text)}</p>
        </div>
        <div class="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center shrink-0">
          <i class="fa-solid fa-user text-xs"></i>
        </div>
      `;
    } else {
      let sourcesHtml = "";
      const previewContainerId = `pdf-previews-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const graphCanvasId = `graph-canvas-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

      if (sources && sources.length > 0) {
        sourcesHtml = `
          <div class="mt-3 pt-3 border-t border-slate-800/80 text-[11px] text-slate-400">
            <p class="font-medium text-purple-400 flex items-center gap-1 mb-1.5">
              <i class="fa-solid fa-quote-left text-[10px]"></i> Nguồn trích dẫn (Vector Top-K Multi-PDF):
            </p>
            <div class="flex flex-wrap gap-1.5">
              ${sources
                .map(
                  (s) =>
                    `<span class="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 text-[10px] flex items-center gap-1">
                       <i class="fa-solid fa-file-pdf text-rose-400 text-[9px]"></i> ${escapeHtml(s.filename || 'PDF')} (Trang ${s.page})
                     </span>`,
                )
                .join("")}
            </div>
          </div>
        `;
      }

      let graphHtml = "";
      if (graphData && graphData.nodes && graphData.nodes.length > 0) {
        const encodedGraph = encodeURIComponent(JSON.stringify(graphData));
        graphHtml = `
          <div class="mt-3 pt-3 border-t border-slate-800/80 text-[11px]">
            <div class="flex items-center justify-between mb-1.5">
              <p class="font-medium text-emerald-400 flex items-center gap-1">
                <i class="fa-solid fa-diagram-project text-[11px]"></i> Sơ đồ Đồ Thị Tri Thức (Knowledge Graph):
              </p>
              <button onclick="openGraphModal('${encodedGraph}')" class="px-2 py-0.5 rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] flex items-center gap-1 font-medium transition cursor-pointer">
                <i class="fa-solid fa-expand text-[9px]"></i> Phóng to
              </button>
            </div>
            <div id="${graphCanvasId}" class="w-full h-48 bg-slate-950/80 border border-slate-800 rounded-xl overflow-hidden shadow-inner"></div>
          </div>
        `;
      }

      msgDiv.innerHTML = `
        <div class="w-8 h-8 rounded-lg bg-purple-600/20 border border-purple-500/30 text-purple-400 flex items-center justify-center shrink-0">
          <i class="fa-solid fa-robot text-sm"></i>
        </div>
        <div class="bg-slate-900/90 border border-slate-800 rounded-2xl rounded-tl-none p-4 text-xs text-slate-200 leading-relaxed shadow-md w-full">
          <div class="whitespace-pre-line">${escapeHtml(text)}</div>
          ${graphHtml}
          ${sourcesHtml}
        </div>
      `;

      // Async render Knowledge Graph with Vis.js
      if (graphData && graphData.nodes && graphData.nodes.length > 0 && typeof vis !== "undefined") {
        setTimeout(() => {
          const container = document.getElementById(graphCanvasId);
          if (!container) return;

          const nodes = new vis.DataSet(
            graphData.nodes.map((n) => ({
              id: n.id,
              label: n.label,
              color: { background: "#4f46e5", border: "#818cf8" },
              font: { color: "#ffffff", size: 10 },
              shape: "box",
              margin: 8,
            }))
          );

          const edges = new vis.DataSet(
            graphData.edges.map((e) => ({
              from: e.from,
              to: e.to,
              label: e.label,
              font: { color: "#94a3b8", size: 9, align: "top" },
              arrows: "to",
              color: { color: "#64748b" },
            }))
          );

          const data = { nodes, edges };
          const options = {
            physics: { enabled: true, solver: "forceAtlas2Based" },
            interaction: { zoomView: true, dragNodes: true },
          };

          new vis.Network(container, data, options);
        }, 100);
      }

    }

    chatMessages.appendChild(msgDiv);
    scrollToBottom();
  }

  function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  // API Connection Health Check
  async function checkApiHealth() {
    const dot = document.getElementById("apiStatusDot");
    const text = document.getElementById("apiStatusText");
    if (!dot || !text) return;

    try {
      const res = await fetch("/api/health");
      const data = await res.json();

      if (data.success) {
        dot.className = "w-2 h-2 rounded-full bg-emerald-400 animate-pulse";
        text.innerText = "Gemini API Connected";
        text.className = "text-emerald-400 font-medium";
      } else {
        dot.className = "w-2 h-2 rounded-full bg-rose-500";
        text.innerText = "API Key Error";
        text.className = "text-rose-400 font-medium";
        text.title = data.message || "Lỗi API Key";
      }
    } catch (e) {
      dot.className = "w-2 h-2 rounded-full bg-rose-500";
      text.innerText = "Server Offline";
    }
  }

  checkApiHealth();

  function showNotification(msg, type = "info") {
    alert(msg);
  }
});

// Helper PDF rendering using PDF.js for Multi-PDF support
async function loadPdfDocument(filename = null) {
  const cacheKey = filename || "default";
  if (pdfDocCacheMap.has(cacheKey)) return pdfDocCacheMap.get(cacheKey);
  if (typeof window.pdfjsLib === "undefined") return null;

  window.pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

  try {
    const url = filename
      ? `/api/pdf?filename=${encodeURIComponent(filename)}`
      : "/api/pdf";
    const pdf = await window.pdfjsLib.getDocument(url).promise;
    pdfDocCacheMap.set(cacheKey, pdf);
    return pdf;
  } catch (e) {
    console.warn(`[PDF.js] Chưa có file PDF [${filename}] để xem trước:`, e);
    return null;
  }
}

async function renderPdfPageToDataUrl(pageNum, filename = null, scale = 1.3) {
  try {
    const pdf = await loadPdfDocument(filename);
    if (!pdf) return null;
    if (pageNum > pdf.numPages || pageNum < 1) return null;

    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    canvas.height = viewport.height;
    canvas.width = viewport.width;

    await page.render({ canvasContext: context, viewport }).promise;
    return canvas.toDataURL("image/png");
  } catch (err) {
    console.error(`Lỗi render trang ${pageNum} file ${filename}:`, err);
    return null;
  }
}

// Knowledge Graph Fullscreen Modal Functions
let fullscreenNetworkInstance = null;

function openGraphModal(graphDataJsonStr) {
  try {
    const graphData = JSON.parse(decodeURIComponent(graphDataJsonStr));
    const modal = document.getElementById("graphModal");
    const container = document.getElementById("graphModalCanvas");

    if (!modal || !container || !graphData || !graphData.nodes) return;

    modal.classList.remove("hidden");
    container.innerHTML = "";

    const nodes = new vis.DataSet(
      graphData.nodes.map((n) => ({
        id: n.id,
        label: n.label,
        color: { background: "#4f46e5", border: "#818cf8" },
        font: { color: "#ffffff", size: 12 },
        shape: "box",
        margin: 10,
      }))
    );

    const edges = new vis.DataSet(
      graphData.edges.map((e) => ({
        from: e.from,
        to: e.to,
        label: e.label,
        font: { color: "#cbd5e1", size: 10, align: "top" },
        arrows: "to",
        color: { color: "#64748b" },
      }))
    );

    const data = { nodes, edges };
    const options = {
      physics: { enabled: true, solver: "forceAtlas2Based" },
      interaction: { zoomView: true, dragNodes: true, hover: true },
    };

    fullscreenNetworkInstance = new vis.Network(container, data, options);
  } catch (err) {
    console.error("Lỗi khi mở Graph Modal:", err);
  }
}

function closeGraphModal() {
  const modal = document.getElementById("graphModal");
  if (modal) modal.classList.add("hidden");
  if (fullscreenNetworkInstance) {
    fullscreenNetworkInstance.destroy();
    fullscreenNetworkInstance = null;
  }
}

// Quick Prompt Buttons
function usePrompt(text) {
  const userQuery = document.getElementById("userQuery");
  if (userQuery) {
    userQuery.value = text;
    userQuery.focus();
  }
}

// Keydown handler
function handleKeyDown(event) {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    document.getElementById("chatForm").dispatchEvent(new Event("submit"));
  }
}

// Clear chat history
function clearChatMessages() {
  const chatMessages = document.getElementById("chatMessages");
  if (chatMessages) {
    chatMessages.innerHTML = `
      <div class="flex items-start gap-3 max-w-[85%]">
        <div class="w-8 h-8 rounded-lg bg-purple-600/20 border border-purple-500/30 text-purple-400 flex items-center justify-center shrink-0">
          <i class="fa-solid fa-robot text-sm"></i>
        </div>
        <div class="bg-slate-900/90 border border-slate-800 rounded-2xl rounded-tl-none p-4 text-xs text-slate-200 leading-relaxed shadow-md">
          <p class="font-semibold text-purple-400 mb-1">Hội thoại đã được xóa! 👋</p>
          <p>Đặt câu hỏi bất kỳ liên quan đến các tài liệu PDF của bạn.</p>
        </div>
      </div>
    `;
  }
}

// Reset document
async function resetDocument() {
  if (confirm("Bạn có chắc chắn muốn xóa tất cả tài liệu hiện tại không?")) {
    try {
      const res = await fetch("/api/reset", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        pdfDocCacheMap.clear();
        window.location.reload();
      }
    } catch (e) {
      console.error(e);
    }
  }
}
