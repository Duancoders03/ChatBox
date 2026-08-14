import { PdfService } from '../services/pdf.service.js';
import { VectorService } from '../services/vector.service.js';

export class UploadController {
  static async handleUpload(req, res) {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'Vui lòng chọn 1 file PDF!' });
      }

      const fileMetadata = {
        filename: req.file.originalname,
        savedPath: req.file.path,
        size: (req.file.size / (1024 * 1024)).toFixed(2) + ' MB',
        uploadedAt: new Date().toLocaleTimeString('vi-VN'),
        status: 'Ready',
      };

      console.log(`[UploadController] Đã nhận file: ${fileMetadata.filename}`);

      // 1. Phân tích PDF và Chunking
      const docs = await PdfService.parseAndSplitPdf(req.file.path);

      // 2. Lưu vào Vector Store
      await VectorService.createVectorStore(docs, fileMetadata);

      res.json({
        success: true,
        message: 'Tải tài liệu PDF và tạo Vector Embeddings thành công!',
        document: fileMetadata,
      });
    } catch (error) {
      console.error('[UploadController Error]', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Lỗi hệ thống khi tải và phân tích file PDF.',
      });
    }
  }

  static async handleReset(req, res) {
    try {
      VectorService.clearStore();
      res.json({ success: true, message: 'Đã xóa tài liệu khỏi bộ nhớ Vector Store.' });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Lỗi khi reset bộ nhớ.' });
    }
  }

  static getPdf(req, res) {
    const activeDocument = VectorService.getActiveDocument();
    if (activeDocument && activeDocument.savedPath) {
      res.sendFile(activeDocument.savedPath);
    } else {
      res.status(404).json({ message: 'Chưa có file PDF nào.' });
    }
  }
}
