import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { config } from "../config/env.config.js";

export class GraphService {
  static nodes = new Map(); // id -> { id, label, type }
  static edges = []; // [{ source, target, relationship }]
  static isBuilding = false;

  static clearGraph() {
    this.nodes.clear();
    this.edges = [];
    console.log("[GraphService] Đã làm sạch bộ nhớ Đồ thị (Knowledge Graph).");
  }

  /**
   * Trích xuất các thực thể và mối quan hệ (Triplets) từ văn bản PDF bằng Gemini 3.5 Flash
   * @param {Array} docs - Danh sách các Document chunks từ PDF
   */
  static async buildGraphFromDocs(docs) {
    if (!config.hasApiKey || !docs || docs.length === 0) return;
    this.isBuilding = true;

    console.log(
      `[GraphService] Đang xây dựng Đồ thị Tri thức từ ${docs.length} chunks...`,
    );

    const llm = new ChatGoogleGenerativeAI({
      model: "gemini-3.5-flash",
      apiKey: config.geminiApiKey,
      temperature: 0.1,
    });

    // Chỉ trích xuất từ top chunks đại diện hoặc gom nhóm để tối ưu thời gian/token
    const selectedDocs = docs.slice(0, 10); // Lấy tối đa 10 chunks tiêu biểu đầu tiên

    for (let i = 0; i < selectedDocs.length; i++) {
      const doc = selectedDocs[i];
      const pageNum = doc.metadata?.loc?.pageNumber || doc.metadata?.page || 1;

      try {
        const prompt = `
Hãy phân tích đoạn văn bản dưới đây và trích xuất danh sách các Thực thể (Entities) và Mối quan hệ giữa chúng (Relationships).
Trả về KẾT QUẢ DUY NHẤT DẠNG MẢNG JSON thuần túy (không kèm Markdown block \`\`\`json):
[
  {"subject": "Tên Thực thể A", "predicate": "Mối quan hệ", "object": "Tên Thực thể B"}
]

Ví dụ:
[
  {"subject": "Nguyễn Văn A", "predicate": "LÀ_GIÁM_ĐỐC", "object": "Công ty X"},
  {"subject": "Công ty X", "predicate": "PHÁT_TRIỂN", "object": "Dự án RAG"}
]

Văn bản (Trang ${pageNum}):
${doc.pageContent.slice(0, 1000)}
`;

        const res = await llm.invoke(prompt);
        let rawText = typeof res === "string" ? res : res.content;
        rawText = rawText
          .replace(/```json/g, "")
          .replace(/```/g, "")
          .trim();

        const triplets = JSON.parse(rawText);
        if (Array.isArray(triplets)) {
          triplets.forEach((t) => {
            if (t.subject && t.predicate && t.object) {
              this.addTriplet(
                t.subject.trim(),
                t.predicate.trim(),
                t.object.trim(),
                pageNum,
              );
            }
          });
        }
      } catch (err) {
        console.warn(
          `[GraphService Warning] Lỗi trích xuất Triplet chunk ${i + 1}:`,
          err.message,
        );
      }
    }

    this.isBuilding = false;
    console.log(
      `[GraphService] Đã tạo thành công Đồ thị Tri thức với ${this.nodes.size} Nodes và ${this.edges.length} Edges.`,
    );
  }

  static addTriplet(sub, pred, obj, page) {
    const cleanSub = sub.replace(/[\*#_]/g, "").trim();
    const cleanPred = pred.replace(/[\*#_]/g, "").trim();
    const cleanObj = obj.replace(/[\*#_]/g, "").trim();

    if (!cleanSub || !cleanObj) return;

    const subId = cleanSub.toLowerCase();
    const objId = cleanObj.toLowerCase();

    if (!this.nodes.has(subId)) {
      this.nodes.set(subId, { id: subId, label: cleanSub, page });
    }
    if (!this.nodes.has(objId)) {
      this.nodes.set(objId, { id: objId, label: cleanObj, page });
    }

    // Tránh trùng lặp edge
    const exists = this.edges.some(
      (e) =>
        e.source === subId &&
        e.target === objId &&
        e.relationship === cleanPred,
    );
    if (!exists) {
      this.edges.push({
        source: subId,
        target: objId,
        relationship: cleanPred,
        page,
      });
    }
  }

  /**
   * Tìm kiếm ngữ cảnh từ Đồ thị (Graph-Guided Traversal) dựa trên kết quả Vector Search (Strategy 1: Vector-First -> Graph Expansion)
   * @param {Array<Object>|string} input - Danh sách các Document chunks từ Vector Search (hoặc chuỗi câu hỏi fallback)
   */
  static searchGraphContext(input) {
    if (this.nodes.size === 0)
      return { textContext: "", graphData: { nodes: [], edges: [] } };

    const matchedNodeIds = new Set();

    if (Array.isArray(input) && input.length > 0) {
      // Strategy 1: Vector-First -> Graph Expansion
      // 1. Trích xuất toàn bộ text từ các Chunks thu được từ Vector Search
      const combinedVectorText = input
        .map((doc) => doc.pageContent || "")
        .join(" ")
        .toLowerCase();

      // 2. Tìm các Node trong Graph có xuất hiện trong các Vector Chunks này (Seed Nodes)
      for (const [id, node] of this.nodes.entries()) {
        const labelLower = node.label ? node.label.toLowerCase() : id;
        if (
          combinedVectorText.includes(id) ||
          combinedVectorText.includes(labelLower) ||
          id.split(" ").some((word) => word.length > 2 && combinedVectorText.includes(word))
        ) {
          matchedNodeIds.add(id);
        }
      }
    } else if (typeof input === "string") {
      // Fallback: Tìm theo từ khóa câu hỏi nếu input là string
      const lowerQuery = input.toLowerCase();
      for (const [id, node] of this.nodes.entries()) {
        const labelLower = node.label ? node.label.toLowerCase() : id;
        if (
          lowerQuery.includes(id) ||
          lowerQuery.includes(labelLower) ||
          id.split(" ").some((word) => word.length > 2 && lowerQuery.includes(word))
        ) {
          matchedNodeIds.add(id);
        }
      }
    }

    // Nếu không khớp node nào từ vector chunks, lấy top 5 nút liên quan đầu tiên trong đồ thị làm fallback
    if (matchedNodeIds.size === 0 && this.nodes.size > 0) {
      Array.from(this.nodes.keys())
        .slice(0, 5)
        .forEach((id) => matchedNodeIds.add(id));
    }

    // 3. Mở rộng (Traverse 1-Hop) lấy các cạnh và nút lân cận của Seed Nodes
    const relevantEdges = [];
    const resultNodeIds = new Set(matchedNodeIds);

    this.edges.forEach((edge) => {
      if (matchedNodeIds.has(edge.source) || matchedNodeIds.has(edge.target)) {
        relevantEdges.push(edge);
        resultNodeIds.add(edge.source);
        resultNodeIds.add(edge.target);
      }
    });

    // 4. Định dạng Text Context cho Gemini LLM
    const tripletsText = relevantEdges
      .map(
        (e) =>
          `- [${this.nodes.get(e.source)?.label}] --(${e.relationship})--> [${this.nodes.get(e.target)?.label}]`,
      )
      .join("\n");

    // 5. Định dạng dữ liệu Đồ thị trực quan cho Vis.js Frontend (Vẽ biểu đồ)
    const graphNodes = Array.from(resultNodeIds).map((id) => ({
      id,
      label: this.nodes.get(id)?.label || id,
    }));

    const graphEdges = relevantEdges.map((e) => ({
      from: e.source,
      to: e.target,
      label: e.relationship,
    }));

    return {
      textContext: tripletsText
        ? `Mạng lưới Đồ thị Tri thức Lân cận (Graph-Guided Triplets):\n${tripletsText}`
        : "",
      graphData: { nodes: graphNodes, edges: graphEdges },
    };
  }
}
