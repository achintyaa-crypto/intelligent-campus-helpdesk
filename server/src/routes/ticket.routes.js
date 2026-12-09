import { Router } from 'express';
import {
  previewAI,
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  assignTicket,
  addNote,
  uploadAttachment,
  deleteAttachment,
  deleteTicket,
} from '../controllers/ticket.controller.js';
import { protect, restrictTo } from '../middleware/authMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';

const router = Router();

// Protect all ticket routes
router.use(protect);

router.post('/preview-ai', previewAI);
router.post('/', upload.array('attachments', 5), createTicket);
router.get('/', getTickets);
router.get('/:id', getTicketById);
router.patch('/:id', updateTicket);
router.patch('/:id/assign', restrictTo('agent', 'admin'), assignTicket);
router.post('/:id/notes', addNote);
router.post('/:id/attachments', upload.array('attachments', 5), uploadAttachment);
router.delete('/:id/attachments/:attachmentId', deleteAttachment);
router.delete('/:id', restrictTo('admin'), deleteTicket);

export default router;
