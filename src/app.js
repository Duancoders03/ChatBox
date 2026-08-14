import express from "express";
import path from "path";
import { fileURLToPath } from "url";

import viewRoutes from "./routes/view.route.js";
import uploadRoutes from "./routes/upload.route.js";
import chatRoutes from "./routes/chat.route.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.join(__dirname, "..");

const app = express();

// View Engine & Static Setup
app.set("view engine", "ejs");
app.set("views", path.join(rootDir, "views"));
app.use(express.static(path.join(rootDir, "public")));

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Register Routes
app.use("/", viewRoutes);
app.use("/api", uploadRoutes);
app.use("/api", chatRoutes);

export default app;
