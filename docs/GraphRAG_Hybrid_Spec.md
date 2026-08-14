# Tài liệu Đặc Tả Kỹ Thuật: Multi-File Hybrid GraphRAG (Vector Search + Knowledge Graph RAG)

Tài liệu này hướng dẫn chi tiết quy trình, kiến trúc và phương pháp triển khai hệ thống **Multi-File Hybrid GraphRAG** bằng cách kết hợp **Vector RAG (Tìm kiếm độ tương đồng)** và **GraphRAG (Đồ thị tri thức Knowledge Graph In-Memory)** sử dụng Node.js và Google Gemini 3.5 Flash.

---

## 1. Tổng Quan Kiến Trúc Hybrid GraphRAG (Strategy 1: Graph-Guided Vector Retrieval)

Mô hình **Graph-Guided Hybrid GraphRAG** giải quyết triệt để hạn chế của Vector RAG truyền thống và Dual-Path RAG bằng cách kết hợp luồng truy vấn theo trình tự có định hướng:
1. **Vector RAG**: Truy vấn các đoạn văn bản có **độ tương đồng ngữ nghĩa cao** (4 Text Chunks).
2. **Graph Expansion**: Sử dụng 4 Text Chunks từ Vector RAG để xác định các Thực thể (Seed Nodes), sau đó **duyệt mối quan hệ lân cận (1-Hop Traversal)** trong Đồ thị tri thức In-Memory.

```text
[User Query] ──> [1. Vector Search] ──> Top 4 Chunks ──> [2. Graph Traversal từ Chunks] ──> Triplets Lân cận ──> [Prompt Fusion] ──> [Gemini 3.5 Flash] ──> [Response]
```

---

## 2. Phân Định Rõ Ràng 2 Pha Gọi AI API (Separation of Concerns)

Hệ thống được thiết kế để tách biệt 2 lần gọi Gemini API ở 2 Service riêng biệt nhằm tối ưu hóa hiệu năng và tốc độ phản hồi:

### 📍 PHA 1: Nạp Dữ Liệu & Xây Dựng Đồ Thị (`GraphService` - Chạy 1 lần duy nhất lúc Upload PDF)
- **Mục đích**: **Rút trích tri thức (Information Extraction)**.
- **Nhiệm vụ**:
  1. Đọc từng Chunk văn bản từ danh sách các file PDF tải lên (`Multer` hỗ trợ nhiều file, chuẩn UTF-8).
  2. Gọi Gemini 3.5 Flash để trích xuất các bộ ba Triplet: `(Subject --Predicate--> Object)`.
  3. Xây dựng **Mạng lưới Đồ thị tri thức tổng (Knowledge Graph)** và lưu cố định vào bộ nhớ In-Memory `Map`.
- **Tại sao chạy ở đây?**: Nếu để tới lúc người dùng đặt câu hỏi mới đi trích xuất Đồ thị từ PDF thì sẽ mất 15-30 giây. Làm trước lúc Upload giúp việc hỏi đáp diễn ra gần như tức thì.

### 📍 PHA 2: Truy Vấn Hybrid & Tạo Câu Trả Lời (`RagService` - Chạy mỗi khi Người dùng Chat)
- **Mục đích**: **Đọc hiểu & Tạo câu trả lời (Generative Synthesis)**.
- **Nhiệm vụ**:
  1. **Vector Path**: Chạy `VectorService.getRetriever().invoke(question)` để lấy 4 Chunks văn bản liên quan nhất.
  2. **Graph Expansion Path**: Chạy `GraphService.searchGraphContext(relevantDocs)` truyền 4 Chunks từ Vector vào để định vị Seed Nodes và mở rộng các Triplet lân cận liên quan trực tiếp (chạy in-memory JS, < 5ms).
  3. **Hybrid Context Fusion**: Ghép ngữ cảnh Văn bản và Ngữ cảnh Đồ thị tinh gọn thành 1 Prompt duy nhất.
  4. **Gọi Gemini 3.5 Flash**: LLM tiếp nhận Prompt tổng hợp và sinh câu trả lời tiếng Việt hoàn chỉnh cho người dùng.

---

## 3. Sơ Đồ Quy Trình Tổng Quan (Overview Workflow Diagram)

```mermaid
flowchart TD
    A[📄 Người dùng Upload các file PDF] --> B[Phân tích & Cắt văn bản - Chunking]
    
    subgraph Phase1["PHA 1: INDEXING (CHẠY 1 LẦN DỰNG ĐỒ THỊ LÚC UPLOAD)"]
        B -->|Luồng 1: Nhúng Vector| C[(💾 Vector Store)]
        B -->|Luồng 2: Gọi AI trích Triplet| D[🤖 Gemini API Lần 1: Trích xuất Triplet]
        D --> E[(🕸️ Knowledge Graph In-Memory)]
    end
    
    subgraph Phase2["PHA 2: QUERY (HỎI ĐÁP CHAT STRATEGY 1)"]
        F[💬 Người dùng đặt câu hỏi Chat] --> G[🔍 1. Vector Search lấy Top 4 Chunks]
        C --> G
        G --> H[🕸️ 2. Lấy 4 Chunks lọc Triplets lân cận trong Graph - Chạy JS Code thuần]
        E --> H
        H --> I[🤖 3. Gemini API Lần 2: Đọc 1 lần duy nhất Prompt ghép & Sinh câu trả lời]
        I --> J[✨ Trả về Kết quả Chat + Nguồn trích dẫn + Đồ thị phóng to]
    end
```

---

## 4. Quy Trình Vận Hành Multi-PDF RAG (Multi-Document Indexing)

1. **Hỗ trợ Đa file (Multi-PDF Upload)**:
   - Người dùng có thể chọn cùng lúc nhiều file PDF.
   - Xử lý mã hóa tên file chuẩn UTF-8 tiếng Việt: `Buffer.from(file.originalname, 'latin1').toString('utf8')`.
2. **Vector Store Đa Tài Liệu (`VectorService`)**:
   - Quản lý danh sách các tài liệu active bằng `activeDocumentsMap`.
   - Lưu trữ metadata chứa `filename` và `pageNumber` cho từng chunk để trích dẫn chính xác nguồn gốc.
3. **Mở Rộng Đồ Thị Tri Thức Toàn Màn Hình (Interactive Vis.js Network & Fullscreen Modal)**:
   - Giao diện chat tích hợp sơ đồ đồ thị tri thức rút gọn bên dưới câu trả lời của AI.
   - Thêm nút **`⤢ Phóng to`** giúp người dùng mở Modal xem Đồ thị toàn màn hình, tự do kéo thả nút, cuộn chuột Zoom In/Zoom Out để phân tích dữ liệu trực quan.

---

## 5. Cấu Trúc Thư Mục Dự Án (Directory Structure)

```text
Demo RAG/
├── docs/                            # Thư mục tài liệu kỹ thuật & Đặc tả
│   ├── RAG_PDF_Chatbot_Spec.md      # Spec RAG truyền thống
│   └── GraphRAG_Hybrid_Spec.md      # Spec Multi-File Hybrid GraphRAG
├── uploads/                         # Thư mục lưu trữ PDF đã upload
├── public/                          # Static assets (Tailwind, Vis.js Client JS)
│   └── js/
│       └── main.js                  # Dynamic Chat UI, Vis.js Network & Fullscreen Modal
├── views/
│   └── index.ejs                    # Giao diện chính (EJS + Tailwind CSS)
├── src/
│   ├── config/
│   │   └── env.config.js            # Cấu hình PORT & GEMINI_API_KEY
│   ├── services/
│   │   ├── pdf.service.js           # Phân tích PDF & Chunking
│   │   ├── vector.service.js        # Multi-PDF MemoryVectorStore Management
│   │   ├── graph.service.js         # Triplet Extraction & Knowledge Graph Traversal
│   │   └── rag.service.js           # Hybrid Context Fusion & Gemini Generation
│   ├── controllers/
│   │   ├── view.controller.js       # Render EJS Home Page với activeDocuments
│   │   ├── upload.controller.js     # Upload nhiều file PDF, xóa file & phục vụ PDF
│   │   └── chat.controller.js       # Xử lý RAG Chat Query
│   └── routes/
│       ├── view.route.js
│       ├── upload.route.js
│       └── chat.route.js
```

---

## 6. Bảng So Sánh Hiệu Năng

| Đặc điểm | Standard Vector RAG | Multi-File Hybrid GraphRAG (Strategy 1) |
| :--- | :--- | :--- |
| **Độ chính xác tra cứu chi tiết** | Cao | Cực cao |
| **Độ hiểu mối quan hệ đa tài liệu** | Thấp | Cực cao (kết nối giữa nhiều PDF) |
| **Phân định pha gọi API AI** | Chỉ 1 pha khi chat | 2 pha tách biệt (Upload Indexing & Chat Generation) |
| **Quản lý tên file tiếng Việt** | Có thể lỗi UTF-8 | Chuẩn UTF-8 `latin1 -> utf8` |
| **Trực quan hóa dữ liệu** | Chỉ hiển thị văn bản | Đồ thị mạng lưới tương tác + Modal Phóng to toàn màn hình |

