import { RagService } from "../services/rag.service.js";

export class ChatController {
  static async handleChat(req, res) {
    try {
      const { message } = req.body;

      if (!message || !message.trim()) {
        return res
          .status(400)
          .json({ success: false, message: "Tin nhắn không được để trống." });
      }

      console.log(`[ChatController] Đang hỏi Gemini 3.5 Flash: "${message}"`);
      const result = await RagService.query(message);

      res.json({
        success: true,
        answer: result.answer,
        sources: result.sources,
        graphData: result.graphData,
      });
    } catch (error) {
      console.error("[ChatController Error]", error);
      res.status(500).json({
        success: false,
        message: error.message || "Đã có lỗi xảy ra khi xử lý phản hồi RAG.",
      });
    }
  }

  static async checkHealth(req, res) {
    const health = await RagService.verifyConnection();
    res.json(health);
  }
}
