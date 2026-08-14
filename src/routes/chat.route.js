import { Router } from "express";
import { ChatController } from "../controllers/chat.controller.js";

const router = Router();

router.post("/chat", ChatController.handleChat);
router.get("/health", ChatController.checkHealth);

export default router;
