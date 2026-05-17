import { Router } from 'express';
import multer from 'multer';
import { initializeCanvas } from 'ag-psd';
import { createCanvas } from 'canvas';
import { psdBufferToLayout } from '../services/psdToLayout.js';
import { validateLayout } from '../utils/jsonValidator.js';

initializeCanvas(createCanvas);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 },
});

const router = Router();

router.post('/parse', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Upload a .psd file (field name: file)' });
    }

    if (!req.file.originalname.toLowerCase().endsWith('.psd')) {
      return res.status(400).json({ error: 'Only .psd files are supported' });
    }

    const { layout, meta } = psdBufferToLayout(req.file.buffer);
    validateLayout(layout);

    return res.json({
      layout,
      meta: {
        ...meta,
        fileName: req.file.originalname,
      },
    });
  } catch (err) {
    console.error('[POST /api/psd/parse]', err.message);
    return res.status(400).json({ error: err.message || 'Failed to parse PSD' });
  }
});

export default router;
