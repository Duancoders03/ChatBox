let cachedPdfDoc = null;

document.addEventListener("DOMContentLoaded", () => {
  const uploadForm = document.getElementById("uploadForm");
  const pdfInput = document.getElementById("pdfInput");
  const uploadBtn = document.getElementById("uploadBtn");
  const chatForm = document.getElementById("chatForm");
  const userQuery = document.getElementById("userQuery");
  const chatMessages = document.getElementById("chatMessages");
  const typingIndicator = document.getElementById("typingIndicator");

  // Pre-load PDF document if available
  loadPdfDocument();

  // 1. PDF File Upload Handler
  if (uploadForm) {
    uploadForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const file = pdfInput.files[0];

      if (!file) {
        alert("Vui lòng chọn 1 file PDF để tải lên!");
        return;
      }

      const formData = new FormData();
      formData.append("pdfFile", file);

      uploadBtn.disabled = true;
      uploadBtn.innerHTML = `<i class="fa-solid fa-spinner animate-spin"></i> <span>Đang xử lý PDF...</span>`;

      try {
        const response = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        const data = await response.json();

        if (data.success) {
          showNotification("Tải file PDF thành công!", "success");
          window.location.reload();
        } else {
          showNotification(data.message || "Lỗi tải file", "error");
        }
      } catch (err) {
        console.error(err);
        showNotification("Lỗi kết nối tới server.", "error");
      } finally {
        uploadBtn.disabled = false;
        uploadBtn.innerHTML = `<i class="fa-solid fa-upload"></i> <span>Bắt đầu Upload & Phân Tích</span>`;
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
        await appendMessage("bot", data.answer, data.sources);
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
  async function appendMessage(sender, text, sources = null) {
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

      if (sources && sources.length > 0) {
        sourcesHtml = `
          <div class="mt-3 pt-3 border-t border-slate-800/80 text-[11px] text-slate-400">
            <p class="font-medium text-purple-400 flex items-center gap-1 mb-1.5">
              <i class="fa-solid fa-quote-left text-[10px]"></i> Nguồn trích dẫn (Vector Top-K):
            </p>
            <div class="flex flex-wrap gap-1.5 mb-2">
              ${[...new Set(sources.map((s) => s.page))]
                .map(
                  (p) =>
                    `<span class="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 text-[10px]">Trang ${p}</span>`,
                )
                .join("")}
            </div>
            
            <p class="font-medium text-indigo-300 flex items-center gap-1 mt-2 mb-2">
              <i class="fa-solid fa-image text-[11px]"></i> Hình ảnh trang PDF trích dẫn:
            </p>
            <div id="${previewContainerId}" class="flex flex-wrap gap-2 mt-1 min-h-[40px]">
              <div class="text-[11px] text-slate-500 italic flex items-center gap-1">
                <i class="fa-solid fa-spinner animate-spin text-[10px]"></i> Đang render ảnh trang PDF...
              </div>
            </div>
          </div>
        `;
      }

      msgDiv.innerHTML = `
        <div class="w-8 h-8 rounded-lg bg-purple-600/20 border border-purple-500/30 text-purple-400 flex items-center justify-center shrink-0">
          <i class="fa-solid fa-robot text-sm"></i>
        </div>
        <div class="bg-slate-900/90 border border-slate-800 rounded-2xl rounded-tl-none p-4 text-xs text-slate-200 leading-relaxed shadow-md">
          <div class="whitespace-pre-line">${escapeHtml(text)}</div>
          ${sourcesHtml}
        </div>
      `;

      // Async render PDF page thumbnails
      if (sources && sources.length > 0) {
        setTimeout(async () => {
          const container = document.getElementById(previewContainerId);
          if (!container) return;

          const uniquePages = [
            ...new Set(sources.map((s) => s.page).filter(Boolean)),
          ];
          container.innerHTML = "";

          for (const pageNum of uniquePages) {
            const dataUrl = await renderPdfPageToDataUrl(pageNum);
            if (dataUrl) {
              const imgCard = document.createElement("div");
              imgCard.className =
                "group relative rounded-lg overflow-hidden border border-slate-700/80 bg-slate-950 cursor-pointer shadow-md hover:border-indigo-500 transition duration-200 shrink-0";
              imgCard.onclick = () => openImageModal(dataUrl, pageNum);
              imgCard.innerHTML = `
                <img src="${dataUrl}" alt="Trang ${pageNum}" class="w-24 h-32 object-cover opacity-90 group-hover:opacity-100 group-hover:scale-105 transition duration-200" />
                <div class="absolute bottom-0 inset-x-0 bg-slate-900/90 backdrop-blur-sm px-1.5 py-0.5 text-[10px] text-slate-200 font-medium flex items-center justify-between">
                  <span>Trang ${pageNum}</span>
                  <i class="fa-solid fa-up-right-and-down-left-from-center text-[8px] text-indigo-400"></i>
                </div>
              `;
              container.appendChild(imgCard);
            }
          }

          if (container.children.length === 0) {
            container.innerHTML = `<span class="text-[11px] text-slate-500 italic">Không thể xem trước trang PDF</span>`;
          }
          scrollToBottom();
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
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  // 0. API Connection Health Check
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

// Helper PDF rendering using PDF.js
async function loadPdfDocument() {
  if (cachedPdfDoc) return cachedPdfDoc;
  if (typeof window.pdfjsLib === "undefined") return null;

  window.pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

  try {
    const pdf = await window.pdfjsLib.getDocument("/api/pdf").promise;
    cachedPdfDoc = pdf;
    return pdf;
  } catch (e) {
    console.warn(
      "[PDF.js] Chưa có file PDF để xem trước hoặc lỗi nạp file:",
      e,
    );
    return null;
  }
}

async function renderPdfPageToDataUrl(pageNum, scale = 1.3) {
  try {
    const pdf = await loadPdfDocument();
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
    console.error(`Lỗi render trang ${pageNum}:`, err);
    return null;
  }
}

// Lightbox Modal Functions
function openImageModal(imgUrl, pageNum) {
  const modal = document.getElementById("imageModal");
  const img = document.getElementById("imageModalImg");
  const title = document.getElementById("imageModalTitle");
  if (modal && img) {
    img.src = imgUrl;
    if (title)
      title.innerHTML = `<i class="fa-solid fa-file-image text-sm"></i> Xem Ảnh Chi Tiết Trang ${pageNum}`;
    modal.classList.remove("hidden");
  }
}

function closeImageModal() {
  const modal = document.getElementById("imageModal");
  if (modal) modal.classList.add("hidden");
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
          <p>Đặt câu hỏi bất kỳ liên quan đến tài liệu PDF của bạn.</p>
        </div>
      </div>
    `;
  }
}

// Reset document
async function resetDocument() {
  if (confirm("Bạn có chắc chắn muốn xóa/thay đổi tài liệu hiện tại không?")) {
    try {
      const res = await fetch("/api/reset", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        cachedPdfDoc = null;
        window.location.reload();
      }
    } catch (e) {
      console.error(e);
    }
  }
}
