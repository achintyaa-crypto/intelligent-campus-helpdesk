import cron from 'node-cron';
import SLA from '../models/SLA.js';
import Ticket from '../models/Ticket.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { sendSLABreachEmail } from './emailService.js';
import logger from '../utils/logger.js';

/**
 * Default SLA parameters (in minutes) fallback
 */
const DEFAULT_SLA_TARGETS = {
  Critical: { responseTargetMinutes: 30, resolutionTargetMinutes: 120 },
  High: { responseTargetMinutes: 120, resolutionTargetMinutes: 480 },
  Medium: { responseTargetMinutes: 480, resolutionTargetMinutes: 1440 },
  Low: { responseTargetMinutes: 1440, resolutionTargetMinutes: 4320 },
};

/**
 * Calculate SLA deadlines for a newly created ticket
 * @param {string} priority 
 * @returns {Promise<object>}
 */
export const calculateDeadlines = async (priority = 'Medium') => {
  const now = new Date();
  let policy = await SLA.findOne({ priority, isActive: true });

  const targets = policy || DEFAULT_SLA_TARGETS[priority] || DEFAULT_SLA_TARGETS.Medium;

  const firstResponseDeadline = new Date(now.getTime() + targets.responseTargetMinutes * 60 * 1000);
  const resolutionDeadline = new Date(now.getTime() + targets.resolutionTargetMinutes * 60 * 1000);

  return {
    policyId: policy ? policy._id : null,
    policyName: policy ? policy.name : `${priority} Priority Standard`,
    firstResponseDeadline,
    resolutionDeadline,
    firstResponseBreached: false,
    resolutionBreached: false,
    firstResponseAt: null,
    resolvedAt: null,
    closedAt: null,
    warningNotified: false,
  };
};

/**
 * Run comprehensive SLA check across active tickets
 */
export const runSLACheck = async () => {
  try {
    const now = new Date();
    const activeTickets = await Ticket.find({
      status: { $nin: ['Resolved', 'Closed'] },
    }).populate('assignedAgent customer');

    let breachedCount = 0;
    let warningCount = 0;

    for (const ticket of activeTickets) {
      let isUpdated = false;

      // 1. Check First Response SLA
      if (
        !ticket.sla.firstResponseAt &&
        ticket.sla.firstResponseDeadline &&
        now > ticket.sla.firstResponseDeadline &&
        !ticket.sla.firstResponseBreached
      ) {
        ticket.sla.firstResponseBreached = true;
        isUpdated = true;
        breachedCount++;

        // Notify Assigned Agent and Admin
        const recipients = [];
        if (ticket.assignedAgent) recipients.push(ticket.assignedAgent._id);
        
        // Find Admins
        const admins = await User.find({ role: 'admin', isActive: true });
        admins.forEach((admin) => recipients.push(admin._id));

        for (const recipientId of recipients) {
          await Notification.create({
            recipient: recipientId,
            ticket: ticket._id,
            type: 'SLA_BREACHED',
            title: `SLA Response Breached: ${ticket.ticketNumber}`,
            message: `Ticket "${ticket.title}" missed its first response target deadline.`,
          });
        }

        // Send Escalation Email
        await sendSLABreachEmail(ticket, null, 'First Response Deadline');
      }

      // 2. Check Resolution SLA
      if (
        ticket.sla.resolutionDeadline &&
        now > ticket.sla.resolutionDeadline &&
        !ticket.sla.resolutionBreached
      ) {
        ticket.sla.resolutionBreached = true;
        isUpdated = true;
        breachedCount++;

        const recipients = [];
        if (ticket.assignedAgent) recipients.push(ticket.assignedAgent._id);
        const admins = await User.find({ role: 'admin', isActive: true });
        admins.forEach((admin) => recipients.push(admin._id));

        for (const recipientId of recipients) {
          await Notification.create({
            recipient: recipientId,
            ticket: ticket._id,
            type: 'SLA_BREACHED',
            title: `SLA Resolution Breached: ${ticket.ticketNumber}`,
            message: `Ticket "${ticket.title}" missed its resolution target deadline.`,
          });
        }

        await sendSLABreachEmail(ticket, null, 'Resolution Target Deadline');
      }

      // 3. Check SLA Warning (75% of resolution time elapsed without resolution)
      if (
        !ticket.sla.warningNotified &&
        ticket.createdAt &&
        ticket.sla.resolutionDeadline
      ) {
        const totalDuration = ticket.sla.resolutionDeadline.getTime() - ticket.createdAt.getTime();
        const elapsed = now.getTime() - ticket.createdAt.getTime();
        if (elapsed / totalDuration >= 0.75 && now < ticket.sla.resolutionDeadline) {
          ticket.sla.warningNotified = true;
          isUpdated = true;
          warningCount++;

          if (ticket.assignedAgent) {
            await Notification.create({
              recipient: ticket.assignedAgent._id,
              ticket: ticket._id,
              type: 'SLA_WARNING',
              title: `SLA Warning (75% Elapsed): ${ticket.ticketNumber}`,
              message: `Ticket "${ticket.title}" is nearing its resolution deadline. Action required.`,
            });
          }
        }
      }

      if (isUpdated) {
        await ticket.save();
      }
    }

    if (breachedCount > 0 || warningCount > 0) {
      logger.info(`[SLA Engine] Periodic check: ${breachedCount} breaches recorded, ${warningCount} warnings sent.`);
    }
  } catch (error) {
    logger.error(`[SLA Engine] Error in periodic check: ${error.message}`);
  }
};

/**
 * Initialize background cron job for SLA tracking
 */
export const initSLACron = () => {
  // Run every 1 minute
  cron.schedule('*/1 * * * *', async () => {
    await runSLACheck();
  });
  logger.info('⏱️ SLA Engine background cron worker initialized (checks every minute).');
};

/**
 * Compute aggregate SLA compliance metrics
 */
export const getSLAMetrics = async () => {
  const totalTickets = await Ticket.countDocuments();
  const resolvedTickets = await Ticket.countDocuments({ status: { $in: ['Resolved', 'Closed'] } });
  const openTickets = await Ticket.countDocuments({ status: { $in: ['Open', 'In Progress', 'Pending Customer'] } });
  
  const responseBreached = await Ticket.countDocuments({ 'sla.firstResponseBreached': true });
  const resolutionBreached = await Ticket.countDocuments({ 'sla.resolutionBreached': true });
  const totalBreached = await Ticket.countDocuments({
    $or: [{ 'sla.firstResponseBreached': true }, { 'sla.resolutionBreached': true }],
  });

  const complianceRate = totalTickets === 0 
    ? 100 
    : parseFloat((((totalTickets - totalBreached) / totalTickets) * 100).toFixed(1));

  // Compute average resolution duration in minutes for resolved tickets
  const resolvedList = await Ticket.find({
    status: { $in: ['Resolved', 'Closed'] },
    'sla.resolvedAt': { $ne: null },
  }).select('createdAt sla.resolvedAt');

  let totalResolutionMinutes = 0;
  resolvedList.forEach((t) => {
    if (t.sla?.resolvedAt && t.createdAt) {
      const diff = (t.sla.resolvedAt.getTime() - t.createdAt.getTime()) / (1000 * 60);
      totalResolutionMinutes += diff;
    }
  });

  const avgResolutionMinutes = resolvedList.length > 0
    ? Math.round(totalResolutionMinutes / resolvedList.length)
    : 0;

  return {
    totalTickets,
    openTickets,
    resolvedTickets,
    totalBreached,
    responseBreached,
    resolutionBreached,
    complianceRate,
    avgResolutionMinutes,
  };
};

export default {
  calculateDeadlines,
  runSLACheck,
  initSLACron,
  getSLAMetrics,
};