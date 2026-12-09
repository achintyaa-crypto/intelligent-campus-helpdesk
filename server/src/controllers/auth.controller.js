import User from '../models/User.js';
import { sendUserRegisteredEmail } from '../services/emailService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { AppError } from '../utils/appError.js';
import logger from '../utils/logger.js';

/**
 * @desc    Register a new user account
 * @route   POST /api/auth/register
 * @access  Public
 */
export const register = async (req, res, next) => {
  try {
    const { name, email, password, role, department } = req.body;

    if (!name || !email || !password) {
      return next(new AppError('Please provide name, email, and password.', 400));
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return next(new AppError('An account with this email already exists.', 400));
    }

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      role: role || 'customer',
      department: department || 'General',
    });

    const token = user.getSignedJwtToken();

    const userData = {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      avatar: user.avatar,
      createdAt: user.createdAt,
    };

    // Send welcome confirmation email to registered user
    sendUserRegisteredEmail(user).catch((err) =>
      logger.warn(`[Auth] Welcome email notification note: ${err.message}`)
    );

    return sendSuccess(res, 201, 'User registered successfully', {
      user: userData,
      token,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Authenticate user & return JWT token
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return next(new AppError('Please provide an email and password.', 400));
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      return next(new AppError('Invalid credentials.', 401));
    }

    if (!user.isActive) {
      return next(new AppError('This account has been deactivated. Contact an administrator.', 403));
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return next(new AppError('Invalid credentials.', 401));
    }

    const token = user.getSignedJwtToken();

    const userData = {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      avatar: user.avatar,
      createdAt: user.createdAt,
    };

    return sendSuccess(res, 200, 'Login successful', {
      user: userData,
      token,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get currently logged-in user profile
 * @route   GET /api/auth/me
 * @access  Private
 */
export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return next(new AppError('User not found.', 404));
    }

    return sendSuccess(res, 200, 'User profile retrieved', { user });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update current user profile
 * @route   PUT /api/auth/profile
 * @access  Private
 */
export const updateProfile = async (req, res, next) => {
  try {
    const { name, department, avatar } = req.body;

    const fieldsToUpdate = {};
    if (name) fieldsToUpdate.name = name;
    if (department) fieldsToUpdate.department = department;
    if (avatar !== undefined) fieldsToUpdate.avatar = avatar;

    const user = await User.findByIdAndUpdate(req.user.id, fieldsToUpdate, {
      new: true,
      runValidators: true,
    });

    return sendSuccess(res, 200, 'Profile updated successfully', { user });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Change password
 * @route   PUT /api/auth/password
 * @access  Private
 */
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return next(new AppError('Please provide both current and new password.', 400));
    }

    if (newPassword.length < 6) {
      return next(new AppError('New password must be at least 6 characters.', 400));
    }

    const user = await User.findById(req.user.id).select('+password');
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return next(new AppError('Current password does not match.', 400));
    }

    user.password = newPassword;
    await user.save();

    const token = user.getSignedJwtToken();

    return sendSuccess(res, 200, 'Password changed successfully', { token });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get list of available support agents (for assignment dropdown)
 * @route   GET /api/auth/agents
 * @access  Private (Agent/Admin)
 */
export const getAgents = async (req, res, next) => {
  try {
    const agents = await User.find({
      role: { $in: ['agent', 'admin'] },
      isActive: true,
    }).select('name email role department avatar');

    return sendSuccess(res, 200, 'Support agents retrieved', { agents });
  } catch (error) {
    next(error);
  }
};

export default {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  getAgents,
};
