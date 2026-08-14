import { PdfService } from "../services/pdf.service.js";
import { VectorService } from "../services/vector.service.js";
import { GraphService } from "../services/graph.service.js";

export class UploadController {
  static async handleUpload(req, res) {
    try {
      const files = req.files || (req.file ? [req.file] : []);

      if (!files || files.length === 0) {
        return res
          .status(400)
          .json({ success: false, message: "Vui lòng chọn ít nhất 1 file PDF!" });
      }

      const uploadedResults = [];

      for (const file of files) {
        const docId = Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
        const originalName = Buffer.from(file.originalname, "latin1").toString("utf8");
        const fileMetadata = {
          id: docId,
          filename: originalName,
          savedPath: file.path,
          size: (file.size / (1024 * 1024)).toFixed(2) + " MB",
          uploadedAt: new Date().toLocaleTimeString("vi-VN"),
          status: "Ready",
        };

        console.log(`[UploadController] Đang xử lý file: ${fileMetadata.filename}`);

        // 1. Phân tích PDF và Chunking
        const docs = await PdfService.parseAndSplitPdf(file.path);

        // 2. Thêm vào Vector Store (Vector Path)
        await VectorService.addDocumentsToStore(docs, fileMetadata);

        // 3. Bổ sung vào Đồ thị Tri thức (Graph Path)
        GraphService.buildGraphFromDocs(docs).catch((err) =>
          console.error("[UploadController Graph Build Error]", err)
        );

        uploadedResults.push(fileMetadata);
      }

      res.json({
        success: true,
        message: `Đã nạp thành công ${uploadedResults.length} file PDF vào bộ nhớ RAG!`,
        documents: VectorService.getAllActiveDocuments(),
      });
    } catch (error) {
      console.error("[UploadController Error]", error);
      res.status(500).json({
        success: false,
        message: error.message || "Lỗi hệ thống khi tải và phân tích file PDF.",
      });
    }
  }

  static async handleReset(req, res) {
    try {
      VectorService.clearStore();
      GraphService.clearGraph();
      res.json({
        success: true,
        message: "Đã xóa toàn bộ tài liệu khỏi bộ nhớ RAG.",
      });
    } catch (error) {
      res.status(500).json({ success: false, message: "Lỗi khi reset bộ nhớ." });
    }
  }

  static async handleDeleteDocument(req, res) {
    try {
      const docId = req.params.id;
      VectorService.removeDocument(docId);
      res.json({
        success: true,
        message: "Đã xóa tài liệu khỏi danh sách.",
        documents: VectorService.getAllActiveDocuments(),
      });
    } catch (error) {
      res.status(500).json({ success: false, message: "Lỗi khi xóa tài liệu." });
    }
  }

  static getPdf(req, res) {
    const { filename, docId } = req.query;
    let doc = null;

    if (filename) {
      doc = VectorService.getDocumentByFilename(filename);
    } else if (docId) {
      doc = VectorService.getActiveDocument(docId);
    } else {
      doc = VectorService.getActiveDocument();
    }

    if (doc && doc.savedPath) {
      res.sendFile(doc.savedPath);
    } else {
      res.status(404).json({ message: "Không tìm thấy file PDF yêu cầu." });
    }
  }
}
