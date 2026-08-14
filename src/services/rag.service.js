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
      if (!config.hasApiKey) {
        throw new Error("Thiếu GEMINI_API_KEY. Vui lòng cấu hình file .env");
      }

      const retriever = VectorService.getRetriever(4);

      console.log(
        "[RagService] Đang gọi Gemini 3.5 Flash với Hybrid GraphRAG Chain...",
      );

      const llm = new ChatGoogleGenerativeAI({
        model: "gemini-3.5-flash",
        apiKey: config.geminiApiKey,
        temperature: 0.2,
      });

      const prompt = PromptTemplate.fromTemplate(`
Bạn là trợ lý AI thông minh chuyên hỗ trợ giải đáp dựa trên các tài liệu PDF được cung cấp.

Quy tắc ứng xử và trả lời:
1. GIAO TIẾP VÀ CHÀO HỎI:
   - Nếu người dùng chào hỏi (ví dụ: "xin chào", "chào bạn", "bạn là ai", "hi", "hello"), hãy đáp lại lịch sự, thân thiện và tự giới thiệu mình là Trợ lý RAG PDF Chatbot sẵn sàng hỗ trợ giải đáp thông tin từ các tài liệu PDF.
2. TRẢ LỜI THEO PHẠM VI TÀI LIỆU & SUY LUẬN BỔ SUNG:
   - Hãy trả lời chính xác, mạch lạc dựa trên Ngữ cảnh (Context) bên dưới.
   - NẾU NỘI DUNG TÀI LIỆU CÓ THIẾU SÓT HOẶC CHƯA HOÀN CHỈNH: Bạn hãy dựa vào các dữ kiện và thông tin có sẵn trong Ngữ cảnh để suy luận logic, phân tích và bổ sung đầy đủ, hợp lý cho câu trả lời.
   - Nếu câu hỏi hoàn toàn KHÔNG LIÊN QUAN hoặc nằm ngoài phạm vi tài liệu, hãy lịch sự từ chối: "Xin lỗi, thông tin này nằm ngoài phạm vi tài liệu PDF được cung cấp."
3. TRƯỜNG HỢP CHƯA CÓ FILE PDF:
   - Nếu Ngữ cảnh thông báo chưa có file PDF và người dùng hỏi thông tin tra cứu, hãy lịch sự nhắc người dùng: "Vui lòng tải file PDF lên từ danh mục bên trái để tôi có thể hỗ trợ tra cứu giúp bạn!"

Context:
{context}

Câu hỏi:
{question}

Trả lời:
`);

      // 1. Luồng Vector Search
      let relevantDocs = [];
      let vectorContextText = "Chưa có tài liệu PDF nào được tải lên.";

      if (retriever) {
        relevantDocs = await retriever.invoke(question);
        if (relevantDocs.length > 0) {
          vectorContextText = relevantDocs
            .map((doc) => doc.pageContent)
            .join("\n\n---\n\n");
        }
      }

      // 2. Luồng Graph Expansion (Graph-Guided Vector Retrieval - Strategy 1)
      // Mở rộng đồ thị dựa trên các thực thể xuất hiện trong các chunks của Vector Search
      const { textContext: graphContextText, graphData } =
        GraphService.searchGraphContext(relevantDocs);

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

      // Kiểm tra xem AI có từ chối hoặc trả lời "không tìm thấy" hay không
      const isNotFound =
        answer.includes("Tôi không tìm thấy thông tin") ||
        answer.includes("không có trong tài liệu") ||
        answer.includes("nằm ngoài phạm vi") ||
        answer.includes("Vui lòng tải file PDF");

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
      if (
        error.message?.includes("429") ||
        error.message?.includes("quota") ||
        error.message?.includes("RESOURCE_EXHAUSTED")
      ) {
        throw new Error(
          "Hạn mức Gemini API Free Tier đã tạm thời vượt ngưỡng (15 requests/phút). Vui lòng đợi 20-30 giây rồi thử lại!",
        );
      }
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
