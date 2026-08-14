import dotenv from "dotenv";

dotenv.config();

export const config = {
  port: process.env.PORT || 3000,
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  hasApiKey: Boolean(
    process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== "",
  ),
};
