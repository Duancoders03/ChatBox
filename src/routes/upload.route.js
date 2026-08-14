import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { UploadController } from "../controllers/upload.controller.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDir = path.join(__dirname, "../../uploads");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const originalName = Buffer.from(file.originalname, 'latin1').toString('utf8');
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, `${uniqueSuffix}-${originalName}`);
  },
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(new Error("Chỉ hỗ trợ định dạng file PDF!"));
    }
  },
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
});

const router = Router();

router.post("/upload", upload.array("pdfFiles", 10), UploadController.handleUpload);
router.post("/reset", UploadController.handleReset);
router.delete("/document/:id", UploadController.handleDeleteDocument);
router.get("/pdf", UploadController.getPdf);

export default router;
