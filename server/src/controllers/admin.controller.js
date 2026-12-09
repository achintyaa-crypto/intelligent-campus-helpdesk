import User from '../models/User.js';
import Ticket from '../models/Ticket.js';
import SLA from '../models/SLA.js';
import { getSLAMetrics } from '../services/slaService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { AppError } from '../utils/appError.js';

/**
 * @desc    Get aggregate Admin Dashboard KPIs, distributions, and agent metrics
 * @route   GET /api/admin/dashboard
 * @access  Private (Admin)
 */
export const getDashboardStats = async (req, res, next) => {
  try {
    const [
      totalTickets,
      openTickets,
      inProgressTickets,
      pendingCustomerTickets,
      resolvedTickets,
      closedTickets,
      criticalTickets,
      highTickets,
      mediumTickets,
      lowTickets,
      slaMetrics,
      totalUsers,
      totalAgents,
      totalCustomers,
      recentTickets,
      categoryDistribution,
    ] = await Promise.all([
      Ticket.countDocuments(),
      Ticket.countDocuments({ status: 'Open' }),
      Ticket.countDocuments({ status: 'In Progress' }),
      Ticket.countDocuments({ status: 'Pending Customer' }),
      Ticket.countDocuments({ status: 'Resolved' }),
      Ticket.countDocuments({ status: 'Closed' }),
      Ticket.countDocuments({ priority: 'Critical' }),
      Ticket.countDocuments({ priority: 'High' }),
      Ticket.countDocuments({ priority: 'Medium' }),
      Ticket.countDocuments({ priority: 'Low' }),
      getSLAMetrics(),
      User.countDocuments(),
      User.countDocuments({ role: 'agent' }),
      User.countDocuments({ role: 'customer' }),
      Ticket.find()
        .populate('customer', 'name email avatar')
        .populate('assignedAgent', 'name email avatar')
        .sort({ createdAt: -1 })
        .limit(6),
      Ticket.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);

    // Compute Agent Workload Statistics
    const agents = await User.find({ role: { $in: ['agent', 'admin'] }, isActive: true }).select(
      'name email avatar role department'
    );

    const agentPerformance = await Promise.all(
      agents.map(async (agent) => {
        const assignedCount = await Ticket.countDocuments({
          assignedAgent: agent._id,
          status: { $nin: ['Resolved', 'Closed'] },
        });
        const resolvedCount = await Ticket.countDocuments({
          assignedAgent: agent._id,
          status: { $in: ['Resolved', 'Closed'] },
        });
        const breachedCount = await Ticket.countDocuments({
          assignedAgent: agent._id,
          $or: [{ 'sla.firstResponseBreached': true }, { 'sla.resolutionBreached': true }],
        });

        return {
          _id: agent._id,
          name: agent.name,
          email: agent.email,
          avatar: agent.avatar,
          department: agent.department,
          role: agent.role,
          activeTickets: assignedCount,
          resolvedTickets: resolvedCount,
          breachedTickets: breachedCount,
        };
      })
    );

    // AI Classification Stats
    const aiClassifiedCount = await Ticket.countDocuments({ 'aiClassification.isAiClassified': true });
    const aiStats = {
      totalClassified: aiClassifiedCount,
      classificationRate: totalTickets > 0 ? Math.round((aiClassifiedCount / totalTickets) * 100) : 0,
    };

    const dashboardData = {
      overview: {
        totalTickets,
        activeTickets: openTickets + inProgressTickets + pendingCustomerTickets,
        openTickets,
        inProgressTickets,
        pendingCustomerTickets,
        resolvedTickets,
        closedTickets,
        totalUsers,
        totalAgents,
        totalCustomers,
      },
      priorityBreakdown: {
        critical: criticalTickets,
        high: highTickets,
        medium: mediumTickets,
        low: lowTickets,
      },
      categoryDistribution: categoryDistribution.map((item) => ({
        category: item._id || 'Other',
        count: item.count,
      })),
      sla: slaMetrics,
      agentPerformance,
      aiStats,
      recentTickets,
    };

    return sendSuccess(res, 200, 'Admin dashboard stats aggregated', dashboardData);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get user list with filters & pagination
 * @route   GET /api/admin/users
 * @access  Private (Admin)
 */
export const getUsers = async (req, res, next) => {
  try {
    const { role, search, page = 1, limit = 20 } = req.query;

    const query = {};
    if (role && role !== 'all') {
      query.role = role;
    }
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      query.$or = [{ name: searchRegex }, { email: searchRegex }, { department: searchRegex }];
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const [users, total] = await Promise.all([
      User.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      User.countDocuments(query),
    ]);

    return sendSuccess(res, 200, 'Users retrieved', {
      users,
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
 * @desc    Update user role, department, or active status
 * @route   PATCH /api/admin/users/:id
 * @access  Private (Admin)
 */
export const updateUser = async (req, res, next) => {
  try {
    const { role, department, isActive, name, email } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) {
      return next(new AppError('User not found', 404));
    }

    // Prevent deactivating own account
    if (req.user._id.toString() === user._id.toString() && isActive === false) {
      return next(new AppError('You cannot deactivate your own admin account.', 400));
    }

    if (role) user.role = role;
    if (department) user.department = department;
    if (isActive !== undefined) user.isActive = isActive;
    if (name) user.name = name;
    if (email) user.email = email.toLowerCase();

    await user.save();

    return sendSuccess(res, 200, 'User updated successfully', { user });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete user
 * @route   DELETE /api/admin/users/:id
 * @access  Private (Admin)
 */
export const deleteUser = async (req, res, next) => {
  try {
    if (req.user._id.toString() === req.params.id) {
      return next(new AppError('You cannot delete your own admin account.', 400));
    }

    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return next(new AppError('User not found', 404));
    }

    return sendSuccess(res, 200, 'User deleted successfully');
  } catch (error) {
    next(error);
  }
};

export default {
  getDashboardStats,
  getUsers,
  updateUser,
  deleteUser,
};