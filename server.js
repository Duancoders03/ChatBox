import app from "./src/app.js";
import { config } from "./src/config/env.config.js";
import { RagService } from "./src/services/rag.service.js";

const PORT = config.port;

app.listen(PORT, async () => {
  console.log(`=======================================================`);
  console.log(`🚀 RAG Chatbot PDF App (Gemini Flash) đang chạy tại:`);
  console.log(`👉 http://localhost:${PORT}`);
  console.log(`=======================================================`);

  // Kiểm tra kết nối tới Google Gemini API
  console.log(`🔍 Đang kiểm tra kết nối Google Gemini API...`);
  const status = await RagService.verifyConnection();
  if (status.success) {
    console.log(`🟢 [SUCCESS] ${status.message}`);
  } else {
    console.log(`🔴 [WARNING] ${status.message}`);
  }
  console.log(`=======================================================`);
});
