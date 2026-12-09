import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import Ticket from '../models/Ticket.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { classifyTicket } from '../services/aiService.js';
import { calculateDeadlines } from '../services/slaService.js';
import { processUpload, deleteAttachmentFile } from '../services/storageService.js';
import {
  sendTicketCreatedEmail,
  sendTicketAssignedEmail,
  sendEmail,
} from '../services/emailService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { AppError } from '../utils/appError.js';
import logger from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDir = path.resolve(__dirname, '../../uploads');

/**
 * @desc    Preview AI ticket classification for real-time suggestions in UI
 * @route   POST /api/tickets/preview-ai
 * @access  Private
 */
export const previewAI = async (req, res, next) => {
  try {
    const { title, description } = req.body;
    const aiResult = await classifyTicket(title || '', description || '');
    return sendSuccess(res, 200, 'AI Classification Preview Generated', aiResult);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new support ticket
 * @route   POST /api/tickets
 * @access  Private
 */
export const createTicket = async (req, res, next) => {
  try {
    const { title, description, category, priority } = req.body;

    if (!title || !description) {
      return next(new AppError('Please provide both ticket title and description.', 400));
    }

    // 1. Run AI Auto-Classification if category or priority are not provided
    const aiResult = await classifyTicket(title, description);

    // If category or priority not manually chosen, use AI inferred values
    const finalCategory = category || aiResult.inferredCategory || 'General';
    const finalPriority = priority || aiResult.inferredPriority || 'Medium';

    // 2. Compute SLA targets based on final priority
    const slaData = await calculateDeadlines(finalPriority);

    // 3. Process uploaded attachments via Cloudinary or local storage
    const attachments = [];
    if (req.files && Array.isArray(req.files)) {
      for (const file of req.files) {
        const uploaded = await processUpload(file);
        if (uploaded) {
          attachments.push(uploaded);
        }
      }
    }

    // 4. Create Ticket Document
    const ticket = await Ticket.create({
      title,
      description,
      category: finalCategory,
      priority: finalPriority,
      status: 'Open',
      customer: req.user._id,
      aiClassification: aiResult,
      sla: slaData,
      attachments,
    });

    // Populate customer details
    await ticket.populate('customer', 'name email avatar department');

    // 5. Dispatch in-app notifications to Admins
    try {
      const admins = await User.find({ role: 'admin', isActive: true });
      for (const admin of admins) {
        await Notification.create({
          recipient: admin._id,
          ticket: ticket._id,
          type: 'TICKET_CREATED',
          title: `New Ticket: ${ticket.ticketNumber}`,
          message: `${req.user.name} opened ticket "${ticket.title}" [${ticket.priority}]`,
        });
      }
    } catch (notifErr) {
      logger.warn(`Failed to create admin notification: ${notifErr.message}`);
    }

    // 6. Send confirmation email to customer
    sendTicketCreatedEmail(ticket, req.user).catch((err) =>
      logger.warn(`Email delivery note: ${err.message}`)
    );

    return sendSuccess(res, 201, 'Ticket created successfully', { ticket });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get tickets list with search, filters, pagination, and RBAC visibility
 * @route   GET /api/tickets
 * @access  Private
 */
export const getTickets = async (req, res, next) => {
  try {
    const {
      status,
      priority,
      category,
      assignedAgent,
      breached,
      search,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    const query = {};

    // RBAC: Customer sees only their own tickets
    if (req.user.role === 'customer') {
      query.customer = req.user._id;
    } else if (assignedAgent) {
      if (assignedAgent === 'unassigned') {
        query.assignedAgent = null;
      } else if (assignedAgent === 'me') {
        query.assignedAgent = req.user._id;
      } else {
        query.assignedAgent = assignedAgent;
      }
    }

    // Filters
    if (status && status !== 'all') {
      query.status = status;
    }
    if (priority && priority !== 'all') {
      query.priority = priority;
    }
    if (category && category !== 'all') {
      query.category = category;
    }
    if (breached === 'true') {
      query.$or = [
        { 'sla.firstResponseBreached': true },
        { 'sla.resolutionBreached': true },
      ];
    }

    // Search query across title, description, and ticketNumber
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      query.$or = [
        { title: searchRegex },
        { description: searchRegex },
        { ticketNumber: searchRegex },
      ];
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const sortOption = {};
    sortOption[sortBy] = sortOrder === 'asc' ? 1 : -1;

    const [tickets, total] = await Promise.all([
      Ticket.find(query)
        .populate('customer', 'name email avatar department')
        .populate('assignedAgent', 'name email avatar department')
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum),
      Ticket.countDocuments(query),
    ]);

    // For customers, strip internal notes count or details
    const sanitizedTickets = tickets.map((t) => {
      const ticketObj = t.toObject();
      if (req.user.role === 'customer') {
        ticketObj.notes = ticketObj.notes.filter((n) => !n.isInternal);
      }
      return ticketObj;
    });

    return sendSuccess(res, 200, 'Tickets retrieved successfully', {
      tickets: sanitizedTickets,
      meta: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get ticket by ID with populated notes, SLA, and attachments
 * @route   GET /api/tickets/:id
 * @access  Private
 */
export const getTicketById = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id)
      .populate('customer', 'name email avatar department')
      .populate('assignedAgent', 'name email avatar department')
      .populate('notes.author', 'name email avatar role department')
      .populate('sla.policyId');

    if (!ticket) {
      return next(new AppError('Ticket not found', 404));
    }

    // RBAC: Customer can only view their own ticket
    if (
      req.user.role === 'customer' &&
      ticket.customer._id.toString() !== req.user._id.toString()
    ) {
      return next(new AppError('You do not have permission to view this ticket.', 403));
    }

    const ticketObj = ticket.toObject();

    // Mask internal notes for customers
    if (req.user.role === 'customer') {
      ticketObj.notes = ticketObj.notes.filter((n) => !n.isInternal);
    }

    return sendSuccess(res, 200, 'Ticket details retrieved', { ticket: ticketObj });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update ticket properties (status, priority, category, title, description)
 * @route   PATCH /api/tickets/:id
 * @access  Private (Agent/Admin/Owner)
 */
export const updateTicket = async (req, res, next) => {
  try {
    const { status, priority, category, title, description } = req.body;
    const ticket = await Ticket.findById(req.params.id).populate('customer assignedAgent');

    if (!ticket) {
      return next(new AppError('Ticket not found', 404));
    }

    // Permissions check
    if (req.user.role === 'customer') {
      if (ticket.customer._id.toString() !== req.user._id.toString()) {
        return next(new AppError('Access denied.', 403));
      }
      if (status && !['Closed', 'Resolved'].includes(status)) {
        return next(new AppError('Customers can only close or mark tickets resolved.', 403));
      }
    }

    const oldStatus = ticket.status;

    // Allow updating title & description
    if (title && title.trim()) ticket.title = title.trim();
    if (description && description.trim()) ticket.description = description.trim();

    if (category) ticket.category = category;

    // If priority changed and ticket is still open, recalculate SLA deadlines
    if (priority && priority !== ticket.priority) {
      ticket.priority = priority;
      if (!['Resolved', 'Closed'].includes(ticket.status)) {
        const newSla = await calculateDeadlines(priority);
        ticket.sla.firstResponseDeadline = newSla.firstResponseDeadline;
        ticket.sla.resolutionDeadline = newSla.resolutionDeadline;
        ticket.sla.policyName = newSla.policyName;
      }
    }

    if (status && status !== ticket.status) {
      ticket.status = status;

      // Handle status timestamp tracking
      if (status === 'Resolved') {
        ticket.sla.resolvedAt = new Date();
        // Check if resolution was breached
        if (ticket.sla.resolutionDeadline && ticket.sla.resolvedAt > ticket.sla.resolutionDeadline) {
          ticket.sla.resolutionBreached = true;
        }
      } else if (status === 'Closed') {
        ticket.sla.closedAt = new Date();
      }

      // Notify customer of status change
      if (ticket.customer && req.user._id.toString() !== ticket.customer._id.toString()) {
        await Notification.create({
          recipient: ticket.customer._id,
          ticket: ticket._id,
          type: 'TICKET_STATUS_CHANGED',
          title: `Ticket Status Updated: ${ticket.ticketNumber}`,
          message: `Status changed from "${oldStatus}" to "${status}" by ${req.user.name}.`,
        });
      }
    }

    await ticket.save();

    return sendSuccess(res, 200, 'Ticket updated successfully', { ticket });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Assign ticket to support agent
 * @route   PATCH /api/tickets/:id/assign
 * @access  Private (Agent/Admin)
 */
export const assignTicket = async (req, res, next) => {
  try {
    const { agentId } = req.body;
    const ticket = await Ticket.findById(req.params.id).populate('customer');

    if (!ticket) {
      return next(new AppError('Ticket not found', 404));
    }

    let agent = null;
    if (agentId) {
      agent = await User.findById(agentId);
      if (!agent || !['agent', 'admin'].includes(agent.role)) {
        return next(new AppError('Specified user is not an active support agent.', 400));
      }
      ticket.assignedAgent = agent._id;
      if (ticket.status === 'Open') {
        ticket.status = 'In Progress';
      }

      // Notify Assigned Agent
      await Notification.create({
        recipient: agent._id,
        ticket: ticket._id,
        type: 'TICKET_ASSIGNED',
        title: `Assigned Ticket: ${ticket.ticketNumber}`,
        message: `You were assigned ticket "${ticket.title}" by ${req.user.name}.`,
      });

      sendTicketAssignedEmail(ticket, agent).catch((err) =>
        logger.warn(`Email notification note: ${err.message}`)
      );
    } else {
      ticket.assignedAgent = null;
    }

    await ticket.save();
    await ticket.populate('assignedAgent', 'name email avatar department');

    return sendSuccess(res, 200, 'Agent assigned successfully', { ticket });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add a message/note to ticket conversation thread
 * @route   POST /api/tickets/:id/notes
 * @access  Private
 */
export const addNote = async (req, res, next) => {
  try {
    const { message, isInternal } = req.body;

    if (!message || !message.trim()) {
      return next(new AppError('Please provide note content.', 400));
    }

    const ticket = await Ticket.findById(req.params.id)
      .populate('customer')
      .populate('assignedAgent');

    if (!ticket) {
      return next(new AppError('Ticket not found', 404));
    }

    // RBAC: Customer can only add notes to their own tickets and CANNOT make internal notes
    const isCustomer = req.user.role === 'customer';
    if (isCustomer) {
      if (ticket.customer._id.toString() !== req.user._id.toString()) {
        return next(new AppError('You do not have permission to comment on this ticket.', 403));
      }
    }

    const internalFlag = isCustomer ? false : Boolean(isInternal);

    // If agent/admin replies publicly for the first time, record firstResponseAt
    if (!isCustomer && !internalFlag && !ticket.sla.firstResponseAt) {
      ticket.sla.firstResponseAt = new Date();
      if (ticket.sla.firstResponseDeadline && ticket.sla.firstResponseAt > ticket.sla.firstResponseDeadline) {
        ticket.sla.firstResponseBreached = true;
      }
    }

    const newNote = {
      author: req.user._id,
      message: message.trim(),
      isInternal: internalFlag,
      createdAt: new Date(),
    };

    ticket.notes.push(newNote);

    // If ticket was in "Pending Customer" and customer replied, switch to "In Progress"
    if (isCustomer && ticket.status === 'Pending Customer') {
      ticket.status = 'In Progress';
    }

    await ticket.save();
    await ticket.populate('notes.author', 'name email avatar role department');

    // Notify recipients
    if (!internalFlag) {
      if (isCustomer && ticket.assignedAgent) {
        // Customer replied -> notify assigned agent
        await Notification.create({
          recipient: ticket.assignedAgent._id,
          ticket: ticket._id,
          type: 'TICKET_NOTE_ADDED',
          title: `Customer Response: ${ticket.ticketNumber}`,
          message: `${req.user.name} replied on ticket "${ticket.title}".`,
        });
      } else if (!isCustomer && ticket.customer) {
        // Agent replied -> notify customer
        await Notification.create({
          recipient: ticket.customer._id,
          ticket: ticket._id,
          type: 'TICKET_NOTE_ADDED',
          title: `New Reply on ${ticket.ticketNumber}`,
          message: `${req.user.name} added a reply to your ticket.`,
        });
      }
    }

    const savedNote = ticket.notes[ticket.notes.length - 1];

    return sendSuccess(res, 201, 'Note added successfully', { note: savedNote, ticket });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Upload attachments to existing ticket
 * @route   POST /api/tickets/:id/attachments
 * @access  Private
 */
export const uploadAttachment = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return next(new AppError('Ticket not found', 404));
    }

    if (req.user.role === 'customer' && ticket.customer.toString() !== req.user._id.toString()) {
      return next(new AppError('Access denied.', 403));
    }

    if (!req.files || req.files.length === 0) {
      return next(new AppError('Please select at least one file to upload.', 400));
    }

    const addedAttachments = [];
    for (const file of req.files) {
      const uploaded = await processUpload(file);
      if (uploaded) {
        addedAttachments.push(uploaded);
      }
    }

    ticket.attachments.push(...addedAttachments);
    await ticket.save();

    return sendSuccess(res, 200, 'Attachments uploaded successfully', {
      attachments: ticket.attachments,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete/remove attachment from ticket
 * @route   DELETE /api/tickets/:id/attachments/:attachmentId
 * @access  Private (Owner/Agent/Admin)
 */
export const deleteAttachment = async (req, res, next) => {
  try {
    const { id, attachmentId } = req.params;
    const ticket = await Ticket.findById(id);

    if (!ticket) {
      return next(new AppError('Ticket not found', 404));
    }

    // Permissions check: Customer must own ticket
    if (req.user.role === 'customer' && ticket.customer.toString() !== req.user._id.toString()) {
      return next(new AppError('Access denied.', 403));
    }

    const attachment = ticket.attachments.id(attachmentId);
    if (!attachment) {
      return next(new AppError('Attachment not found', 404));
    }

    // Delete attachment from Cloudinary or local disk
    await deleteAttachmentFile(attachment);

    // Remove from array
    ticket.attachments.pull(attachmentId);
    await ticket.save();

    return sendSuccess(res, 200, 'Attachment removed successfully', {
      attachments: ticket.attachments,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete ticket (Admin Only)
 * @route   DELETE /api/tickets/:id
 * @access  Private (Admin)
 */
export const deleteTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findByIdAndDelete(req.params.id);
    if (!ticket) {
      return next(new AppError('Ticket not found', 404));
    }

    await Notification.deleteMany({ ticket: ticket._id });

    return sendSuccess(res, 200, 'Ticket deleted successfully');
  } catch (error) {
    next(error);
  }
};

export default {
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
};
