# Tài liệu Kỹ thuật Specification: RAG Chatbot đọc tài liệu PDF với Node.js & Google Gemini

## 1. Tổng quan dự án (Project Overview)

Dự án xây dựng một hệ thống **RAG (Retrieval-Augmented Generation) Chatbot** bằng **Node.js**, kết hợp trực tiếp với mô hình **Google Gemini 3.5 Flash** (`gemini-3.5-flash`) và mô hình nhúng vector **Google Embeddings** (`gemini-embedding-001`). Hệ thống tuân thủ kiến trúc **Layered Architecture** (Route - Controller - Service) với chuẩn đặt tên file `.route.js`, `.controller.js`, `.service.js`.

### RAG là gì trong ngữ cảnh dự án này?

1. **Retrieval (Truy vấn kép Multi-PDF)**:
   - **Vector Search**: Trích xuất các đoạn văn bản trong các file PDF có độ tương đồng cao nhất (Vector Similarity Search với Top-K = 4).
   - **Graph Search**: Duyệt các nút mối quan hệ thực thể `(Subject - Predicate - Object)` trên Đồ thị Tri thức In-Memory.
2. **Augmented (Bổ sung)**: Ghép ngữ cảnh Văn bản và ngữ cảnh Triplets Đồ thị thành Ngữ cảnh Lai (Hybrid Context).
3. **Generation (Tạo câu trả lời)**: Mô hình **Google Gemini 3.5 Flash** tiếp nhận Hybrid Prompt chứa thông tin từ nhiều file PDF và tạo câu trả lời tự nhiên, chính xác, không bị "bịa đặt" (Hallucination).

---

## 2. Cấu trúc dự án theo Layered Architecture

```
demo-rag/
├── docs/                            # Thư mục chứa tài liệu hướng dẫn & Spec dự án
│   └── RAG_PDF_Chatbot_Spec.md      # Tài liệu đặc tả kỹ thuật chi tiết
├── uploads/                         # Thư mục lưu trữ PDF người dùng tải lên
├── public/                          # Static assets (CSS, Frontend JS)
│   ├── css/
│   │   └── style.css                # Glassmorphism & Custom styles
│   └── js/
│       └── main.js                  # Frontend AJAX & Dynamic UI Chat Logic & Health check
├── views/
│   └── index.ejs                    # Giao diện chính (Tailwind CSS + FontAwesome)
├── src/
│   ├── config/
│   │   └── env.config.js            # Cấu hình biến môi trường PORT và GEMINI_API_KEY
│   ├── services/
│   │   ├── pdf.service.js           # Xử lý Parse PDF & Text Splitter (Chunking)
│   │   ├── vector.service.js        # Tạo Embeddings (gemini-embedding-001) & MemoryVectorStore
│   │   └── rag.service.js           # Gọi Gemini 3.5 Flash & LangChain RAG Sequence & Health Check
│   ├── controllers/
│   │   ├── view.controller.js       # Controller render giao diện EJS
│   │   ├── upload.controller.js     # Controller xử lý Upload PDF & Reset
│   │   └── chat.controller.js       # Controller xử lý câu hỏi RAG Chat & Health Check
│   ├── routes/
│   │   ├── view.route.js            # Router cho trang chủ "/"
│   │   ├── upload.route.js          # Router POST "/api/upload" & "/api/reset"
│   │   └── chat.route.js            # Router POST "/api/chat" & GET "/api/health"
│   └── app.js                       # Cấu hình Express App & Middlewares
├── server.js                        # Entry point khởi chạy HTTP Server
├── .env.example
├── .env
├── package.json                     # Đã cấu hình "dev": "nodemon server.js"
└── nodemon.json                     # (Tùy chọn) Cấu hình nodemon watch
```

---

## 3. Chi tiết Mô hình & Quản lý Token

### 3.1. Các Mô hình AI sử dụng

- **LLM Engine**: `gemini-3.5-flash` (Tốc độ phản hồi cực nhanh, tối ưu suy luận ngữ cảnh).
- **Embedding Engine**: `gemini-embedding-001` (Tạo ra vector 3072 chiều tương thích hoàn toàn với Google Generative AI API v1beta).

### 3.2. Hạn mức miễn phí (Free Tier Limits)

Google AI Studio cung cấp hạn mức miễn phí cho các nhà phát triển:

- **Rate Limit**: 15 lượt gọi / phút (15 RPM).
- **Token Limit**: 1,000,000 Tokens / phút (1 TPM).
- **Daily Limit**: 1,500 lượt gọi / ngày (1,500 RPD).

### 3.3. Tối ưu Token nhờ RAG

Nhờ áp dụng cơ chế Chunking (`chunkSize: 800`, `chunkOverlap: 150`), khi người dùng đặt câu hỏi, hệ thống chỉ lấy ra **4 chunks liên quan nhất (~1,500 - 3,000 tokens)** thay vì gửi cả tài liệu PDF hàng ngàn trang. Kỹ thuật này giúp **tiết kiệm từ 95% - 98% Token** cho mỗi lần truy vấn.

---

## 4. Cơ chế Kiểm tra Kết nối (Health Check & API Key Verification)

Hệ thống tích hợp logic tự động kiểm tra kết nối với Google Gemini API:

1. **Server Startup Check (`server.js`)**:
   Khi server khởi chạy, hàm `RagService.verifyConnection()` được gọi để gửi thử yêu cầu nhẹ tới Gemini. Kết quả sẽ báo `🟢 [SUCCESS]` hoặc `🔴 [WARNING]` trực tiếp ở Terminal.
2. **Real-time Live Status Badge (`GET /api/health`)**:
   Giao diện web (`main.js`) tự động gọi endpoint `/api/health` khi tải trang và cập nhật trạng thái kết nối lên thanh Header (Màu xanh: API Connected, Màu đỏ: API Key Error).

---

## 5. Hướng dẫn Khởi chạy Dự án

1. Cài đặt các gói phụ thuộc:

   ```bash
   npm install --legacy-peer-deps
   ```
2. Cấu hình file `.env`:

   ```env
   PORT=3000
   GEMINI_API_KEY=
   ```
   *(Lưu ý: API Key lấy tại https://aistudio.google.com/app/apikey)*
3. Khởi chạy ở môi trường Development với Nodemon:

   ```bash
   npm run dev
   ```
   Truy cập giao diện tại: **http://localhost:3000**
