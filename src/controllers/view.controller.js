import { config } from '../config/env.config.js';
import { VectorService } from '../services/vector.service.js';

export class ViewController {
  static renderHome(req, res) {
    const activeDocument = VectorService.getActiveDocument();
    res.render('index', {
      activeDocument,
      hasApiKey: config.hasApiKey,
    });
  }
}
