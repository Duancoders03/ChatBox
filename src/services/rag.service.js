import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { PromptTemplate } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { RunnableSequence } from "@langchain/core/runnables";
import { config } from "../config/env.config.js";
import { VectorService } from "./vector.service.js";

export class RagService {
  /**
   * Truy vấn câu hỏi dựa trên tài liệu PDF sử dụng Gemini 3.5 Flash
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

      console.log("[RagService] Đang gọi Gemini 3.5 Flash với RAG Chain...");

      const llm = new ChatGoogleGenerativeAI({
        model: "gemini-3.5-flash",
        apiKey: config.geminiApiKey,
        temperature: 0.2,
      });

      const prompt = PromptTemplate.fromTemplate(`
Bạn là một trợ lý AI chuyên nghiệp hỗ trợ trả lời câu hỏi dựa trên tài liệu PDF được cung cấp.
Hãy trả lời câu hỏi một cách chính xác, ngắn gọn và trung thực dựa trên Context dưới đây.

Lưu ý:
- Nếu thông tin có trong Context, hãy tổng hợp thông tin và trình bày bằng tiếng Việt rõ ràng.
- Nếu thông tin KHÔNG có trong Context, hãy lịch sự trả lời: "Tôi không tìm thấy thông tin này trong tài liệu được cung cấp."

Context:
{context}

Câu hỏi:
{question}

Trả lời:
`);

      // Lấy các tài liệu liên quan từ vector store
      const relevantDocs = await retriever.invoke(question);
      const contextText = relevantDocs
        .map((doc) => doc.pageContent)
        .join("\n\n---\n\n");

      const ragChain = RunnableSequence.from([
        prompt,
        llm,
        new StringOutputParser(),
      ]);

      const answer = await ragChain.invoke({
        context: contextText,
        question: question,
      });

      // Kiểm tra xem AI có trả lời "không tìm thấy" hay không
      const isNotFound =
        answer.includes("Tôi không tìm thấy thông tin") ||
        answer.includes("không có trong tài liệu");

      // Nếu không tìm thấy thông tin, ẩn nguồn trích dẫn để tránh hiển thị nguồn trùng lặp/lung tung
      let sources = [];
      if (!isNotFound) {
        const uniquePagesMap = new Map();
        for (const doc of relevantDocs) {
          const page = doc.metadata?.loc?.pageNumber || doc.metadata?.page || 1;
          if (!uniquePagesMap.has(page)) {
            uniquePagesMap.set(page, {
              page,
              snippet: doc.pageContent.slice(0, 150) + "...",
            });
          }
        }
        sources = Array.from(uniquePagesMap.values());
      }

      return {
        answer,
        sources,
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
