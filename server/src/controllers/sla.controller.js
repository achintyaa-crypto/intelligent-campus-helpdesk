import SLA from '../models/SLA.js';
import { getSLAMetrics, runSLACheck } from '../services/slaService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { AppError } from '../utils/appError.js';

/**
 * @desc    Get all SLA policies
 * @route   GET /api/sla
 * @access  Private
 */
export const getSLAPolicies = async (req, res, next) => {
  try {
    const policies = await SLA.find().sort({ responseTargetMinutes: 1 });
    return sendSuccess(res, 200, 'SLA policies retrieved', { policies });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new SLA Policy
 * @route   POST /api/sla
 * @access  Private (Admin)
 */
export const createSLAPolicy = async (req, res, next) => {
  try {
    const { name, description, priority, responseTargetMinutes, resolutionTargetMinutes, escalationEmail } = req.body;

    if (!name || !priority || !responseTargetMinutes || !resolutionTargetMinutes) {
      return next(new AppError('Please provide name, priority, response target, and resolution target.', 400));
    }

    const existing = await SLA.findOne({ priority });
    if (existing) {
      return next(new AppError(`An SLA policy for priority "${priority}" already exists.`, 400));
    }

    const policy = await SLA.create({
      name,
      description,
      priority,
      responseTargetMinutes,
      resolutionTargetMinutes,
      escalationEmail,
      isActive: true,
    });

    return sendSuccess(res, 201, 'SLA policy created successfully', { policy });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update SLA policy targets
 * @route   PUT /api/sla/:id
 * @access  Private (Admin)
 */
export const updateSLAPolicy = async (req, res, next) => {
  try {
    const { name, description, responseTargetMinutes, resolutionTargetMinutes, escalationEmail, isActive } = req.body;

    const policy = await SLA.findById(req.params.id);
    if (!policy) {
      return next(new AppError('SLA policy not found', 404));
    }

    if (name) policy.name = name;
    if (description !== undefined) policy.description = description;
    if (responseTargetMinutes) policy.responseTargetMinutes = responseTargetMinutes;
    if (resolutionTargetMinutes) policy.resolutionTargetMinutes = resolutionTargetMinutes;
    if (escalationEmail !== undefined) policy.escalationEmail = escalationEmail;
    if (isActive !== undefined) policy.isActive = isActive;

    await policy.save();

    return sendSuccess(res, 200, 'SLA policy updated successfully', { policy });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get aggregate SLA performance metrics
 * @route   GET /api/sla/metrics
 * @access  Private (Agent/Admin)
 */
export const getSLABreachMetrics = async (req, res, next) => {
  try {
    const metrics = await getSLAMetrics();
    return sendSuccess(res, 200, 'SLA metrics calculated', { metrics });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Trigger manual SLA scan
 * @route   POST /api/sla/check
 * @access  Private (Admin)
 */
export const triggerManualCheck = async (req, res, next) => {
  try {
    await runSLACheck();
    const metrics = await getSLAMetrics();
    return sendSuccess(res, 200, 'Manual SLA check completed', { metrics });
  } catch (error) {
    next(error);
  }
};

export default {
  getSLAPolicies,
  createSLAPolicy,
  updateSLAPolicy,
  getSLABreachMetrics,
  triggerManualCheck,
};
