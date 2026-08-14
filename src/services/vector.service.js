import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { MemoryVectorStore } from "langchain/vectorstores/memory";
import { config } from "../config/env.config.js";

export class VectorService {
  static currentVectorStore = null;
  static currentDocumentMetadata = null;

  /**
   * Khởi tạo Vector Store từ danh sách Document Chunks
   * @param {Array} docs - Danh sách các Document chunks từ LangChain
   * @param {Object} metadata - Thông tin về file PDF (filename, size, uploadedAt)
   */
  static async createVectorStore(docs, metadata) {
    try {
      if (!config.hasApiKey) {
        throw new Error("Chưa cấu hình GEMINI_API_KEY trong file .env");
      }

      console.log(
        "[VectorService] Đang nhúng Embeddings với Google gemini-embedding-001...",
      );
      const embeddings = new GoogleGenerativeAIEmbeddings({
        model: "gemini-embedding-001",
        apiKey: config.geminiApiKey,
      });

      this.currentVectorStore = await MemoryVectorStore.fromDocuments(
        docs,
        embeddings,
      );
      this.currentDocumentMetadata = metadata;

      console.log("[VectorService] Đã khởi tạo Vector Store thành công.");
      return this.currentVectorStore;
    } catch (error) {
      console.error("[VectorService Error]", error);
      throw error;
    }
  }

  /**
   * Lấy Retriever để truy vấn vector liên quan
   * @param {number} k - Số lượng chunks tương đồng cần lấy (Top-K)
   */
  static getRetriever(k = 4) {
    if (!this.currentVectorStore) {
      return null;
    }
    return this.currentVectorStore.asRetriever({ k });
  }

  /**
   * Lấy thông tin tài liệu hiện tại đang có trong bộ nhớ Vector
   */
  static getActiveDocument() {
    return this.currentDocumentMetadata;
  }

  /**
   * Xóa tài liệu khỏi bộ nhớ Vector Store
   */
  static clearStore() {
    this.currentVectorStore = null;
    this.currentDocumentMetadata = null;
    console.log("[VectorService] Đã giải phóng bộ nhớ Vector Store.");
  }
}
