import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { MemoryVectorStore } from "langchain/vectorstores/memory";
import { config } from "../config/env.config.js";

export class VectorService {
  static currentVectorStore = null;
  static activeDocumentsMap = new Map(); // id -> { id, filename, savedPath, size, uploadedAt }

  /**
   * Thêm các Document Chunks của một hoặc nhiều file PDF vào Vector Store
   * @param {Array} docs - Danh sách các Document chunks từ LangChain
   * @param {Object} metadata - Thông tin về file PDF (id, filename, savedPath, size, uploadedAt)
   */
  static async addDocumentsToStore(docs, metadata) {
    try {
      if (!config.hasApiKey) {
        throw new Error("Chưa cấu hình GEMINI_API_KEY trong file .env");
      }

      console.log(
        `[VectorService] Đang nhúng Embeddings cho file ${metadata.filename} (${docs.length} chunks)...`,
      );

      const embeddings = new GoogleGenerativeAIEmbeddings({
        model: "gemini-embedding-001",
        apiKey: config.geminiApiKey,
      });

      // Gắn thông tin metadata của file vào từng doc chunk
      docs.forEach((doc) => {
        doc.metadata = {
          ...doc.metadata,
          docId: metadata.id,
          filename: metadata.filename,
        };
      });

      if (!this.currentVectorStore) {
        this.currentVectorStore = await MemoryVectorStore.fromDocuments(
          docs,
          embeddings,
        );
      } else {
        await this.currentVectorStore.addDocuments(docs);
      }

      this.activeDocumentsMap.set(metadata.id, metadata);

      console.log(
        `[VectorService] Đã nạp thành công file ${metadata.filename}. Tổng số tài liệu: ${this.activeDocumentsMap.size}`,
      );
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
    if (!this.currentVectorStore || this.activeDocumentsMap.size === 0) {
      return null;
    }
    return this.currentVectorStore.asRetriever({ k });
  }

  /**
   * Lấy danh sách tất cả các tài liệu hiện tại đang có trong bộ nhớ
   */
  static getAllActiveDocuments() {
    return Array.from(this.activeDocumentsMap.values());
  }

  /**
   * Lấy thông tin 1 tài liệu theo ID hoặc lấy tài liệu mới nhất
   */
  static getActiveDocument(docId = null) {
    if (docId && this.activeDocumentsMap.has(docId)) {
      return this.activeDocumentsMap.get(docId);
    }
    const all = this.getAllActiveDocuments();
    return all.length > 0 ? all[all.length - 1] : null;
  }

  /**
   * Tìm tài liệu theo tên file
   */
  static getDocumentByFilename(filename) {
    for (const doc of this.activeDocumentsMap.values()) {
      if (doc.filename === filename) return doc;
    }
    return null;
  }

  /**
   * Xóa 1 tài liệu hoặc xóa toàn bộ bộ nhớ
   */
  static removeDocument(docId) {
    if (docId) {
      this.activeDocumentsMap.delete(docId);
      if (this.activeDocumentsMap.size === 0) {
        this.currentVectorStore = null;
      }
    } else {
      this.clearStore();
    }
  }

  /**
   * Xóa toàn bộ bộ nhớ Vector Store
   */
  static clearStore() {
    this.currentVectorStore = null;
    this.activeDocumentsMap.clear();
    console.log("[VectorService] Đã giải phóng bộ nhớ Vector Store.");
  }
}
