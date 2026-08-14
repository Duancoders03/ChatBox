import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { PromptTemplate } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { RunnableSequence } from "@langchain/core/runnables";
import { config } from "../config/env.config.js";
import { VectorService } from "./vector.service.js";
import { GraphService } from "./graph.service.js";

export class RagService {
  /**
   * Truy vấn câu hỏi dựa trên tài liệu PDF sử dụng Hybrid GraphRAG (Vector + Knowledge Graph)
   * @param {string} question - Câu hỏi của người dùng
   */
  static async query(question) {
    try {
      const retriever = VectorService.getRetriever(4);
      if (!retriever) {
        throw new Error("Chưa có tài liệu PDF nào được nạp vào Vector Store.");
      }

      if (!config.hasApiKey) {
        throw new Error("Thiếu GEMINI_API_KEY. Vui lòng cấu hình file .env");
      }

      console.log(
        "[RagService] Đang gọi Gemini 3.5 Flash với Hybrid GraphRAG Chain...",
      );

      const llm = new ChatGoogleGenerativeAI({
        model: "gemini-3.5-flash",
        apiKey: config.geminiApiKey,
        temperature: 0.2,
      });

      const prompt = PromptTemplate.fromTemplate(`
Bạn là một trợ lý AI chuyên nghiệp hỗ trợ trả lời câu hỏi dựa trên tài liệu PDF được cung cấp.
Hãy trả lời câu hỏi một cách chính xác, ngắn gọn và trung thực dựa trên Ngữ cảnh Lai (Hybrid Context) dưới đây.

Lưu ý:
- Tổng hợp thông tin từ cả Văn bản (Vector) và Đồ thị Tri thức (Knowledge Graph Triplets) nếu có.
- Trình bày bằng tiếng Việt rõ ràng, mạch lạc.
- Nếu thông tin KHÔNG có trong Ngữ cảnh, hãy lịch sự trả lời: "Tôi không tìm thấy thông tin này trong tài liệu được cung cấp."

Context:
{context}

Câu hỏi:
{question}

Trả lời:
`);

      // 1. Luồng Vector Search
      const relevantDocs = await retriever.invoke(question);
      const vectorContextText = relevantDocs
        .map((doc) => doc.pageContent)
        .join("\n\n---\n\n");

      // 2. Luồng Graph Search (Knowledge Graph Traversal)
      const { textContext: graphContextText, graphData } =
        GraphService.searchGraphContext(question);

      // 3. Ghép Hybrid Context (Vector + Graph)
      let combinedContext = `--- [NGỮ CẢNH VĂN BẢN (VECTOR SEARCH)] ---\n${vectorContextText}`;
      if (graphContextText) {
        combinedContext += `\n\n--- [NGỮ CẢNH ĐỒ THỊ TRI THỨC (KNOWLEDGE GRAPH TRIPLETS)] ---\n${graphContextText}`;
      }

      const ragChain = RunnableSequence.from([
        prompt,
        llm,
        new StringOutputParser(),
      ]);

      const answer = await ragChain.invoke({
        context: combinedContext,
        question: question,
      });

      // Kiểm tra xem AI có trả lời "không tìm thấy" hay không
      const isNotFound =
        answer.includes("Tôi không tìm thấy thông tin") ||
        answer.includes("không có trong tài liệu");

      let sources = [];
      if (!isNotFound) {
        const uniqueSourcesMap = new Map();
        for (const doc of relevantDocs) {
          const page = doc.metadata?.loc?.pageNumber || doc.metadata?.page || 1;
          const filename = doc.metadata?.filename || "Tài liệu PDF";
          const key = `${filename}-p${page}`;
          if (!uniqueSourcesMap.has(key)) {
            uniqueSourcesMap.set(key, {
              filename,
              page,
              snippet: doc.pageContent.slice(0, 150) + "...",
            });
          }
        }
        sources = Array.from(uniqueSourcesMap.values());
      }

      return {
        answer,
        sources,
        graphData: isNotFound ? { nodes: [], edges: [] } : graphData,
      };
    } catch (error) {
      console.error("[RagService Error]", error);
      throw error;
    }
  }

  /**
   * Kiểm tra kết nối tới Google Gemini API xem API Key có hoạt động không
   */
  static async verifyConnection() {
    if (!config.hasApiKey) {
      return {
        success: false,
        message: "Chưa cấu hình GEMINI_API_KEY trong file .env",
      };
    }

    try {
      const llm = new ChatGoogleGenerativeAI({
        model: "gemini-3.5-flash",
        apiKey: config.geminiApiKey,
        temperature: 0,
      });

      await llm.invoke("ping");
      return {
        success: true,
        message: "Kết nối thành công tới Gemini 3.5 Flash API!",
      };
    } catch (error) {
      return {
        success: false,
        message: `Lỗi kết nối Gemini API: ${error.message || "API Key không hợp lệ"}`,
      };
    }
  }
}
