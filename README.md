# 🤖 RAG PDF Chatbot (Node.js + Google Gemini 3.5 Flash)

Ứng dụng **RAG (Retrieval-Augmented Generation) Chatbot** đọc và trả lời câu hỏi dựa trên tài liệu PDF sử dụng **Node.js**, **Express**, **LangChain**, mô hình **Google Gemini 3.5 Flash** (`gemini-3.5-flash`) và mô hình nhúng vector **Google Embeddings** (`gemini-embedding-001`).

Giao diện được thiết kế hiện đại với **Tailwind CSS (Dark Mode Glassmorphism)**, hỗ trợ hiển thị **hình ảnh trang PDF trích dẫn** dạng Thumbnail và xem phóng to chi tiết với **Lightbox Modal**.

---

## 🌟 Tính Năng Nổi Bật (Features)

- **Kiến Trúc Phân Lớp (Clean Layered Architecture)**: Đạt chuẩn tổ chức dự án chuyên nghiệp theo mô hình **Route - Controller - Service** (định danh `.route.js`, `.controller.js`, `.service.js`).
- **Trích Xuất & Phân Tích PDF**: Sử dụng `@langchain/community` kết hợp `RecursiveCharacterTextSplitter` cắt nhỏ file PDF thành các đoạn văn bản (Chunks ~ 800 ký tự) tối ưu cho việc tìm kiếm.
- **Tích Hợp Google Gemini API**: 
  - Mô hình **LLM**: `gemini-3.5-flash` cho phản hồi tự nhiên, chính xác và tốc độ cực nhanh.
  - Mô hình **Embedding**: `gemini-embedding-001` sinh vector 3072 chiều.
- **Bộ Nhớ Vector (In-Memory Vector Store)**: Sử dụng `MemoryVectorStore` để lưu trữ và truy vấn nhanh kết quả tương đồng bằng độ đo Cosine Similarity (Top-K = 4).
- **Trích Xuất & Render Ảnh Trang PDF**: Tích hợp engine **PDF.js** render hình ảnh chất lượng cao các trang PDF được trích dẫn ngay dưới phản hồi của AI. Click vào ảnh để xem chi tiết dạng Lightbox Modal.
- **Kiểm Tra Kết Nối API Thời Gian Thực (Health Check)**: 
  - Tự động kiểm tra kết nối với Google Gemini API khi khởi chạy Server (`server.js`).
  - Đèn báo trạng thái kết nối Live Status Badge trên Header ứng dụng (`GET /api/health`).
- **Giao Diện AJAX Hiện Đại**: Trải nghiệm Chat mượt mà không reload trang, hiệu ứng gõ phím (typing indicator), gợi ý câu hỏi nhanh.
- **Tự Động Làm Mới (Hot Reload)**: Đã cấu hình sẵn `nodemon` cho quy trình phát triển tiện lợi.

---

## 📁 Cấu Trúc Thư Mục (Directory Structure)

```text
Demo RAG/
├── docs/                            # Tài liệu đặc tả kỹ thuật dự án (.md)
│   └── RAG_PDF_Chatbot_Spec.md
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

Dự án được phát hành dưới giấy phép **MIT License**. Bạn có thể tự do chỉnh sửa và phát triển thêm!
