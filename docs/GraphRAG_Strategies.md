# 📚 Phân Tích 2 Chiến Lược Triển Khai GraphRAG Trong Thực Tế

Tài liệu này phân tích chi tiết **2 chiến lược triển khai GraphRAG (Đồ thị tri thức kết hợp RAG)** phổ biến nhất trong các hệ thống AI doanh nghiệp thực tế.

---

## 1. Tổng Quan 2 Chiến Lược

| Tiêu chí | Chiến lược 1: Graph-Guided Vector Retrieval (Vector-First) | Chiến lược 2: Dual-Path Hybrid GraphRAG (Parallel Flow) |
| :--- | :--- | :--- |
| **Cách tiếp cận** | **Vector Search trước** ➔ Mở rộng nút Đồ thị xung quanh | **Chạy 2 luồng song song** (Vector + Graph Communities) |
| **Tốc độ truy vấn** | **Cực nhanh** (< 1 giây) | Vừa phải (1.5 - 3 giây) |
| **Chi phí tính toán** | **Thấp / Tối ưu** | Cao hơn |
| **Trường hợp tối ưu** | Tra cứu nhanh, câu hỏi cụ thể kèm mở rộng ngữ cảnh liên quan | Phân tích tài liệu lớn, báo cáo tổng quan đa chiều |

---

## 2. CHIẾN LƯỢC 1: Graph-Guided Vector Retrieval (Vector-First ➔ Graph Expansion)

Đây là chiến lược phổ biến nhất cho các ứng dụng Chatbot tìm kiếm tốc độ cao.

### 🔄 Luồng Hoạt Động (Workflow):

```text
[User Query] 
     │
     ▼
[1. Vector Search] ──> Tìm ra Top-4 Text Chunks khớp nhất
     │
     ▼
[2. Entity Extraction] ──> Trích xuất các Thực thể (Entities) trong 4 Chunks này
     │
     ▼
[3. Graph Expansion] ──> Nhảy vào Graph DB mở rộng (Traverse) các Node lân cận (1-Hop)
     │
     ▼
[4. Prompt Fusion] ──> Ghép (Text Chunks + Mối quan hệ Node lân cận)
     │
     ▼
[5. Gemini 3.5 Flash] ──> Sinh câu trả lời chính xác
```

### 💎 Ưu điểm & Nhược điểm:
- **Ưu điểm**: 
  - **Tốc độ phản hồi cực nhanh**: Không tốn thời gian quét toàn bộ Đồ thị lớn.
  - **Tiết kiệm Token & Chi phí**: Chỉ lấy đúng ngữ cảnh cần thiết.
- **Nhược điểm**: Nếu Vector Search ở bước 1 tìm sai Chunks thì bước mở rộng Đồ thị sẽ bị thiếu thông tin.

### 🎯 Khi nào nên dùng?
- Chatbot hỗ trợ khách hàng, tra cứu tài liệu kỹ thuật, tra cứu quy định công ty.

---

## 3. CHIẾN LƯỢC 2: Dual-Path Hybrid GraphRAG (Microsoft GraphRAG Style - Parallel Execution)

Chiến lược này được **Microsoft Research** tiên phong phát triển, tách biệt hoàn toàn 2 luồng xử lý và hợp nhập ở bước cuối.

### 🔄 Luồng Hoạt Động (Workflow):

```text
                     ┌──> [Path A: Vector Search] ──> Lấy Chunks chi tiết ────────┐
[User Query] ────────┤                                                            ├──> [Prompt Fusion] ──> [Gemini LLM] ──> [Response]
                     └──> [Path B: Graph Search]  ──> Lấy Cụm Đồ thị (Leiden) ────┘
```

### 💎 Ưu điểm & Nhược điểm:
- **Ưu điểm**:
  - **Bao phủ toàn diện**: Trả lời xuất sắc cả các câu hỏi mang tính tổng quan toàn bộ tài liệu *(VD: "Tóm tắt sự thay đổi nhân sự và các dự án trọng điểm qua từng năm")*.
  - Không lo bị sót thông tin nếu Vector Search bỏ lỡ.
- **Nhược điểm**:
  - Tốn nhiều Token hơn cho mỗi câu hỏi.
  - Cần thuật toán gom cụm đồ thị (Community Detection - Leiden Algorithm) phức tạp ở pha Indexing.

### 🎯 Khi nào nên dùng?
- Phân tích hợp đồng pháp lý phức tạp, tóm tắt báo cáo tài chính hàng nghìn trang, nghiên cứu tài liệu y khoa / khoa học.

---

## 4. Trạng Thái Triển Khai Trong Dự Án

👉 Hệ thống **RAG PDF Chatbot** đã chính thức áp dụng **Chiến lược 1 (Graph-Guided Vector Retrieval)** vì:
1. **Tốc độ phản hồi vượt trội**: Giảm 50-70% thời gian chờ sinh câu trả lời từ Gemini LLM.
2. **Lọc ngữ cảnh tinh gọn**: Đồ thị chỉ mở rộng các Triplet lân cận trực tiếp từ 4 Chunks văn bản thu được bởi Vector Search.
3. **Tiết kiệm chi phí Token**: Cắt giảm tối đa lượng Triplets thừa gửi vào Prompt của LLM.
