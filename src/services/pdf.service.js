import { PDFLoader } from '@langchain/community/document_loaders/fs/pdf';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';

export class PdfService {
  /**
   * Trích xuất văn bản từ file PDF và chia thành các Chunks
   * @param {string} filePath - Đường dẫn tới file PDF
   * @param {number} chunkSize - Kích thước tối đa của mỗi chunk
   * @param {number} chunkOverlap - Kích thước gối đầu giữa 2 chunk
   */
  static async parseAndSplitPdf(filePath, chunkSize = 800, chunkOverlap = 150) {
    try {
      console.log(`[PdfService] Đang đọc file PDF: ${filePath}`);
      const loader = new PDFLoader(filePath);
      const rawDocs = await loader.load();

      console.log(`[PdfService] Đã đọc ${rawDocs.length} trang. Tiến hành Chunking...`);
      const textSplitter = new RecursiveCharacterTextSplitter({
        chunkSize,
        chunkOverlap,
      });

      const docs = await textSplitter.splitDocuments(rawDocs);
      console.log(`[PdfService] Đã tạo thành công ${docs.length} chunks văn bản.`);
      
      return docs;
    } catch (error) {
      console.error('[PdfService Error]', error);
      throw new Error(`Lỗi khi xử lý file PDF: ${error.message}`);
    }
  }
}
