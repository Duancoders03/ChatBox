# 🤖 RAG PDF Text Chatbot (Node.js + Google Gemini 3.5 Flash)

## 📌 Mô Tả Tổng Quan Dự Án (Project Overview)

**RAG PDF Text Chatbot** là giải pháp hỏi đáp thông minh thời gian thực trên các tài liệu PDF (hỗ trợ đọc đồng thời nhiều file Multi-PDF).

* **Phạm vi xử lý tài liệu**: Hệ thống tập trung đọc, bóc tách và phân tích dữ liệu trên lớp **VĂN BẢN (Text Layer)** của các file PDF được nạp lên.
* **Mô hình xử lý RAG tối ưu (Strategy 1)**: Kết hợp giữa **Vector Search** (Google Embeddings `gemini-embedding-001`) để định vị đoạn văn bản gốc và **Knowledge Graph** (Gemini 3.5 Flash In-Memory) để mở rộng các mối quan hệ lân cận tinh gọn, giúp cắt giảm 60% độ trễ và tiết kiệm tối đa Token.
* **Công nghệ & Giao diện**: Xây dựng trên nền tảng **Node.js (Express)** theo mô hình Clean Layered Architecture (`Route - Controller - Service`), giao diện **Tailwind CSS (Dark Mode Glassmorphism)** tích hợp sơ đồ Đồ thị tương tác **Vis.js Network**.

---

## 🌟 Tính Năng Nổi Bật (Features)

- **Hỗ Trợ Multi-PDF (Upload & Hỏi Đáp Nhiều File Cùng Lúc)**:
  - Cho phép người dùng chọn và tải lên nhiều file PDF đồng thời.
  - Quản lý danh sách tài liệu linh hoạt trong sidebar.
  - Tìm kiếm RAG tổng hợp thông tin từ nhiều file PDF khác nhau trong một câu hỏi.
- **Kiến Trúc Phân Lớp (Clean Layered Architecture)**: Đạt chuẩn tổ chức dự án chuyên nghiệp theo mô hình **Route - Controller - Service** (định danh `.route.js`, `.controller.js`, `.service.js`).
- **Graph-Guided Hybrid GraphRAG (Strategy 1: Vector-First ➔ Graph Expansion)**:
  - **Tối ưu tốc độ & Ngữ cảnh**: Chạy **Vector Search (Google Embeddings `gemini-embedding-001`)** để lọc ra Top 4 Chunks văn bản chính xác nhất trước, sau đó lấy các Thực thể từ 4 Chunks này để mở rộng **Đồ thị tri thức In-Memory (1-Hop Traversal)**.
  - Hiển thị sơ đồ **Đồ Thị Tri Thức Mạng Lưới (Interactive Vis.js Network Canvas)** trực tiếp dưới phản hồi AI.
  - **Xử lý tài liệu hiện tại**: Đọc và bóc tách dữ liệu lớp **văn bản (Text Layer)** từ các file PDF.
- **Tích Hợp Google Gemini API**:
  - Mô hình **LLM**: `gemini-3.5-flash` cho phản hồi tự nhiên, chính xác và tốc độ cực nhanh.
  - Mô hình **Embedding**: `gemini-embedding-001` sinh vector 3072 chiều.
- **Bộ Nhớ Vector (In-Memory Vector Store)**: Sử dụng `MemoryVectorStore` để lưu trữ và truy vấn nhanh kết quả tương đồng bằng độ đo Cosine Similarity (Top-K = 4).
- **Trích Xuất Nguồn PDF & Hỗ Trợ Engine PDF.js**: Tích hợp thư viện **PDF.js** sẵn sàng phục vụ render và hiển thị trích dẫn trang tài liệu PDF.
- **Kiểm Tra Kết Nối API Thời Gian Thực (Health Check)**:
  - Tự động kiểm tra kết nối với Google Gemini API khi khởi chạy Server (`server.js`).
  - Đèn báo trạng thái kết nối Live Status Badge trên Header ứng dụng (`GET /api/health`).
- **Giao Diện AJAX Hiện Đại**: Trải nghiệm Chat mượt mà không reload trang, hiệu ứng gõ phím (typing indicator), gợi ý câu hỏi nhanh.
- **Tự Động Làm Mới (Hot Reload)**: Đã cấu hình sẵn `nodemon` cho quy trình phát triển tiện lợi.

---

## 📚 Tài Liệu Kỹ Thuật & Kiến Trúc (Documentation & Specs)

Dự án cung cấp hệ thống tài liệu kỹ thuật chuyên sâu nằm trong thư mục [`docs/`](./docs/):

1. 📄 **[GraphRAG_Hybrid_Spec.md](./docs/GraphRAG_Hybrid_Spec.md)**:
   - Đặc tả kiến trúc **Multi-File Hybrid GraphRAG (Strategy 1)** chi tiết.
   - Sơ đồ quy trình tổng quan (Overview Workflow Diagram) phân định rõ 2 pha: **Pha 1 Indexing** (`GraphService` lúc Upload PDF - gọi AI trích Triplet) và **Pha 2 Query** (`RagService` lúc Chat - Vector tìm Chunks ➔ Graph lọc Triplets ➔ Gọi AI 1 lần duy nhất).
   - Hướng dẫn cơ chế phóng to Đồ thị Tri thức toàn màn hình (Fullscreen Network Modal).
2. 📄 **[RAG_PDF_Chatbot_Spec.md](./docs/RAG_PDF_Chatbot_Spec.md)**:
   - Đặc tả tổng quan hệ thống RAG PDF Chatbot với kiến trúc phân lớp Clean Layered Architecture (`.route.js`, `.controller.js`, `.service.js`).
   - Cơ chế kiểm tra kết nối thời gian thực (Health Check & Live Status Badge).
3. 📄 **[GraphRAG_Strategies.md](./docs/GraphRAG_Strategies.md)**:
   - Bảng phân tích và so sánh các chiến lược triển khai GraphRAG tiên tiến (Khẳng định Strategy 1 là chiến lược tối ưu nhất cho dự án).

---

## 📁 Cấu Trúc Thư Mục (Directory Structure)

```text
Demo RAG/
├── docs/                            # Tài liệu đặc tả kỹ thuật dự án (.md)
│   ├── GraphRAG_Hybrid_Spec.md      # Đặc tả Multi-File Hybrid GraphRAG & Workflow
│   ├── GraphRAG_Strategies.md       # So sánh chiến lược GraphRAG
│   └── RAG_PDF_Chatbot_Spec.md      # Đặc tả hệ thống RAG PDF Chatbot
├── public/                          # Static assets
│   ├── css/
│   │   └── style.css                # Glassmorphic Custom Styles
│   └── js/
│       └── main.js                  # Frontend Logic & PDF.js Rendering & Health check
├── src/
│   ├── config/
│   │   └── env.config.js            # Nạp & quản lý biến môi trường
│   ├── controllers/                 # Controller xử lý Request/Response
│   │   ├── chat.controller.js
│   │   ├── upload.controller.js
│   │   └── view.controller.js
│   ├── routes/                      # Route định tuyến API & View
│   │   ├── chat.route.js
│   │   ├── upload.route.js
│   │   └── view.route.js
│   ├── services/                    # Service chứa Business Logic chính
│   │   ├── pdf.service.js           # PDF Parsing & Text Chunking
│   │   ├── rag.service.js           # LangChain RAG Chain & Gemini LLM Query
│   │   └── vector.service.js        # Google Embeddings & Vector Store Management
│   └── app.js                       # Express App Initialization
├── uploads/                         # Lưu tạm các file PDF người dùng upload
├── views/
│   └── index.ejs                    # Giao diện chính (Tailwind CSS + FontAwesome)
├── .env.example                     # File mẫu biến môi trường
├── .env                             # File cấu hình biến môi trường chính
├── .gitignore                       # File loại trừ git
├── package.json                     # Thông tin package & scripts
├── README.md                        # Hướng dẫn dự án
└── server.js                        # HTTP Server Entry point
```

---

## 🛠️ Yêu Cầu Hệ Thống & Cài Đặt (Prerequisites & Installation)

### 1. Yêu cầu:

- **Node.js**: v18.0.0 trở lên.
- **Google Gemini API Key**: Lấy API Key miễn phí tại [Google AI Studio](https://aistudio.google.com/app/apikey).

### 2. Các bước cài đặt:

```bash
# 1. Clone dự án hoặc truy cập thư mục dự án
cd "Demo RAG"

# 2. Cài đặt các gói phụ thuộc (Dependencies)
npm install --legacy-peer-deps
```

### 3. Cấu hình Biến Môi Trường (`.env`):

Tạo file `.env` tại thư mục gốc của dự án (hoặc sao chép từ `.env.example`) và điền các giá trị sau:

```env
PORT=3000
GEMINI_API_KEY=AIzaSy... (Điền API Key của bạn từ Google AI Studio vào đây)
```

---

## 🚀 Chạy Ứng Dụng (Running the App)

### Khởi chạy môi trường Phát triển (Development với Nodemon):

```bash
npm run dev
```

Sau khi chạy lệnh trên:

1. Terminal sẽ kiểm tra kết nối tới Google Gemini API và thông báo `🟢 [SUCCESS] Kết nối thành công tới Gemini 3.5 Flash API!`.
2. Mở trình duyệt và truy cập: **`http://localhost:3000`**

---

## 💡 Hướng Dẫn Sử Dụng (How to Use)

1. **Kiểm tra kết nối**: Quan sát góc trên bên phải header xem đèn báo trạng thái **`Gemini API Connected`** màu xanh.
2. **Tải lên PDF**: Nhấp vào khu vực Dropzone ở cột bên trái để chọn 1 file `.pdf` và nhấn **Bắt đầu Upload & Phân Tích**.
3. **Đặt câu hỏi**:
   - Nhập bất kỳ câu hỏi nào liên quan đến nội dung PDF vào khung chat.
   - Nhấn **Enter** để gửi câu hỏi.
4. **Xem phản hồi & Xem trước ảnh**:
   - AI sẽ phản hồi câu trả lời chính xác trích xuất từ PDF.
   - Bên dưới câu trả lời sẽ xuất hiện các thẻ hình ảnh xem trước của trang PDF trích dẫn.
   - Nhấp vào ảnh để xem phóng to chi tiết (Lightbox).

---

## 📜 Giấy Phép (License)

Dự án được phát hành bởi Duẩn.
