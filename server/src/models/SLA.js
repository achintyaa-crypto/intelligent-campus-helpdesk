import mongoose from 'mongoose';

/**
 * SLA Policy Schema Architecture
 * Defines response time and resolution time targets based on ticket priority
 */
const slaPolicySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      required: true,
      unique: true,
    },
    responseTargetMinutes: {
      type: Number,
      required: true,
      min: 5,
    },
    resolutionTargetMinutes: {
      type: Number,
      required: true,
      min: 15,
    },
    escalationEmail: {
      type: String,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

export const SLA = mongoose.models.SLA || mongoose.model('SLA', slaPolicySchema);
export default SLA;
