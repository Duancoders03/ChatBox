# Tài liệu Đặc Tả Kỹ Thuật: Hybrid GraphRAG (Vector Search + Knowledge Graph RAG)

Tài liệu này hướng dẫn chi tiết quy trình, kiến trúc và phương pháp triển khai hệ thống **Hybrid GraphRAG** bằng cách kết hợp **Vector RAG (Tìm kiếm độ tương đồng)** và **GraphRAG (Đồ thị tri thức Knowledge Graph)** sử dụng Node.js và Google Gemini 3.5 Flash.

---

## 1. Tổng Quan Kiến Trúc Hybrid GraphRAG

Mô hình **Hybrid GraphRAG** giải quyết triệt để hạn chế của Vector RAG truyền thống bằng cách kết hợp 2 luồng truy vấn song song:
1. **Vector RAG**: Truy vấn các đoạn văn bản có **độ tương đồng ngữ nghĩa cao** (chuyên trả lời câu hỏi chi tiết, số liệu, tra cứu ngắn).
2. **Graph RAG**: Truy vấn **mối quan hệ giữa các thực thể** (chuyên trả lời câu hỏi liên quan, kết nối đa chiều, tóm tắt tổng thể).

```text
                               ┌───> [1. Vector Search] ──> Text Chunks ──┐
[User Query] ──> [Query Engine]┤                                          ├──> [Prompt Fusion] ──> [Gemini 3.5 Flash] ──> [Response]
                               └───> [2. Graph Query]  ──> Graph Triplets ┘
```

---

## 2. Quy Trình Vận Hành Chi Tiết (Processing Pipeline)

Hệ thống vận hành theo 2 pha chính:

### PHA 1: Nạp Dữ Liệu & Xây Dựng Đồ Thị (Indexing & Graph Construction)

1. **Phân tích PDF & Chunking**:
   - Đọc file PDF và cắt thành các đoạn văn bản (Chunks ~ 800 - 1000 ký tự).
2. **Tạo Vector Embeddings (Vector Store)**:
   - Chuyển từng Chunk thành Vector bằng `gemini-embedding-001` và lưu vào Vector Store.
3. **Trích xuất Thực thể & Mối quan hệ (Entity & Relationship Extraction)**:
   - Dùng **Gemini 3.5 Flash** phân tích từng Chunk để trích xuất các bộ ba Triplet dạng:
     `{ Subject (Thực thể A), Predicate (Mối quan hệ), Object (Thực thể B) }`
   - *Ví dụ*:
     - `("Nguyễn Văn A", "LÀ_GIÁM_ĐỐC", "Công ty X")`
     - `("Công ty X", "PHÁT_TRIỂN", "Dự án AI RAG")`
     - `("Dự án AI RAG", "SỬ_DỤNG", "Node.js")`
4. **Lưu vào Graph Database (Neo4j / Memgraph)**:
   - Tạo các **Nodes** đại diện cho Thực thể (`Nguyễn Văn A`, `Công ty X`, `Dự án AI RAG`).
   - Tạo các **Edges** đại diện cho Mối quan hệ (`LÀ_GIÁM_ĐỐC`, `PHÁT_TRIỂN`, `SỬ_DỤNG`).

---

### PHA 2: Truy Vấn Hybrid & Tạo Câu Trả Lời (Hybrid Retrieval & Generation)

1. **Tiếp nhận câu hỏi**: Người dùng nhập câu hỏi (Ví dụ: *"Dự án AI RAG do ai quản lý và sử dụng công nghệ gì?"*).
2. **Song song thực hiện 2 luồng truy vấn**:
   - **Luồng 1 (Vector Search)**: Tìm 3 - 4 Chunks văn bản có vector gần nhất với câu hỏi.
   - **Luồng 2 (Graph Search)**:
     - Dùng AI nhận diện các thực thể có trong câu hỏi (`Dự án AI RAG`).
     - Truy vấn Đồ thị (Cypher Query) lấy ra tất cả các Node & Edge liên kết quanh thực thể này trong bán kính 1 - 2 bước (Hop distance).
3. **Tổng hợp Ngữ cảnh (Prompt Fusion)**:
   Ghép cả 2 nguồn dữ liệu vào Prompt:
   ```text
   Context từ Vector:
   - [Đoạn 1 trang 5]: "Dự án AI RAG bắt đầu từ tháng 3..."
   
   Context từ Đồ thị Tri thức (Graph):
   - [Nguyễn Văn A] -> (LÀ_GIÁM_ĐỐC) -> [Công ty X]
   - [Công ty X] -> (PHÁT_TRIỂN) -> [Dự án AI RAG]
   - [Dự án AI RAG] -> (SỬ_DỤNG) -> [Node.js, Gemini API]
   
   Câu hỏi người dùng: Dự án AI RAG do ai quản lý và sử dụng công nghệ gì?
   ```
4. **Sinh câu trả lời với Gemini 3.5 Flash**: AI đọc toàn bộ ngữ cảnh lai (Hybrid Context) và tạo câu trả lời hoàn chỉnh, chính xác và có cái nhìn sâu sắc.

---

## 3. Cấu Trúc Thư Mục Mở Rộng Dự Án (Proposed Directory Structure)

```text
demo-rag/
├── src/
│   ├── config/
│   │   ├── env.config.js
│   │   └── neo4j.config.js          # Kết nối CSDL Đồ thị Neo4j
│   ├── services/
│   │   ├── pdf.service.js           # PDF Parsing & Chunking
│   │   ├── vector.service.js        # Vector Search Service
│   │   ├── graph.service.js         # Trích xuất Triplet & Truy vấn Neo4j Cypher
│   │   └── rag_hybrid.service.js    # Tổng hợp Hybrid Prompt & Gọi Gemini LLM
│   ├── controllers/
│   │   └── chat.controller.js
│   └── routes/
│       └── chat.route.js
├── docs/
│   ├── RAG_PDF_Chatbot_Spec.md      # Spec RAG truyền thống
│   └── GraphRAG_Hybrid_Spec.md      # Spec Hybrid GraphRAG
```

---

## 4. Công Nghệ Đề Xuất Cho GraphRAG

1. **Graph Database**: **Neo4j** (Hệ quản trị CSDL Đồ thị phổ biến nhất, hỗ trợ Cypher query) hoặc **Memgraph**.
2. **Graph Library (Node.js)**: `neo4j-driver` hoặc `@langchain/community/graphs/neo4j_graph`.
3. **Triplet Extractor**: **Gemini 3.5 Flash** (Prompt định dạng JSON để trích xuất Entities/Relationships).
4. **Graph Visualization UI**: Integration viện `vis-network` hoặc `cytoscape.js` trên giao diện EJS để vẽ mạng lưới đồ thị trực quan cho người dùng xem.

---

## 5. Bảng So Sánh Hiệu Năng

| Đặc điểm | Standard Vector RAG | Hybrid GraphRAG |
| :--- | :--- | :--- |
| **Độ chính xác tra cứu chi tiết** | Cao | Cực cao |
| **Độ hiểu mối quan hệ liên trang** | Thấp | Cực cao |
| **Khả năng tóm tắt toàn bộ tài liệu** | Vừa phải | Xuất sắc |
| **Tốc độ Indexing ban đầu** | Nhanh | Chậm hơn (do cần trích xuất Graph) |
| **Trực quan hóa dữ liệu** | Chỉ có ảnh xem trước trang | Có cả Đồ thị mạng lưới quan hệ |
