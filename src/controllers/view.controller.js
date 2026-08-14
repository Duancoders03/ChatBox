import { config } from "../config/env.config.js";
import { VectorService } from "../services/vector.service.js";

export class ViewController {
  static renderHome(req, res) {
    const activeDocuments = VectorService.getAllActiveDocuments();
    const activeDocument = VectorService.getActiveDocument();
    res.render("index", {
      activeDocuments,
      activeDocument,
      hasApiKey: config.hasApiKey,
    });
  }
}
