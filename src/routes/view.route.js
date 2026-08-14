import { Router } from 'express';
import { ViewController } from '../controllers/view.controller.js';

const router = Router();

router.get('/', ViewController.renderHome);

export default router;
