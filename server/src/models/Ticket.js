import mongoose from 'mongoose';

/**
 * Ticket Schema Architecture
 * Supports Status Lifecycle, AI Inference Tagging, SLA Tracking, Attachments, and Notes
 */
const ticketSchema = new mongoose.Schema(
  {
    ticketNumber: {
      type: String,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Please provide a ticket title'],
      trim: true,
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Please provide a ticket description'],
      trim: true,
    },
    category: {
      type: String,
      enum: ['Billing', 'Technical', 'General', 'Account', 'Hardware', 'Other'],
      default: 'General',
      index: true,
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium',
      index: true,
    },
    status: {
      type: String,
      enum: ['Open', 'In Progress', 'Pending Customer', 'Resolved', 'Closed'],
      default: 'Open',
      index: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    assignedAgent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    aiClassification: {
      inferredCategory: { type: String, default: 'General' },
      inferredPriority: { type: String, default: 'Medium' },
      confidenceScore: { type: Number, default: 0 },
      isAiClassified: { type: Boolean, default: false },
      classifiedAt: { type: Date, default: null },
      categoryScores: { type: Map, of: Number, default: {} },
      priorityScores: { type: Map, of: Number, default: {} },
      reasoning: { type: String, default: '' },
    },
    sla: {
      policyId: { type: mongoose.Schema.Types.ObjectId, ref: 'SLA' },
      policyName: { type: String, default: 'Standard' },
      firstResponseDeadline: { type: Date },
      resolutionDeadline: { type: Date },
      firstResponseBreached: { type: Boolean, default: false },
      resolutionBreached: { type: Boolean, default: false },
      firstResponseAt: { type: Date, default: null },
      resolvedAt: { type: Date, default: null },
      closedAt: { type: Date, default: null },
      warningNotified: { type: Boolean, default: false },
    },
    attachments: [
      {
        filename: String,
        originalName: String,
        mimeType: String,
        size: Number,
        path: String,
        publicId: { type: String, default: null },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    notes: [
      {
        author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        message: { type: String, required: true },
        isInternal: { type: Boolean, default: false },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Pre-save hook to generate ticketNumber if not provided
ticketSchema.pre('save', function (next) {
  if (!this.ticketNumber) {
    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    this.ticketNumber = `TCK-${randomSuffix}`;
  }
  next();
});

export const Ticket = mongoose.models.Ticket || mongoose.model('Ticket', ticketSchema);
export default Ticket;
