import User from '../models/User.js';
import SLA from '../models/SLA.js';
import Ticket from '../models/Ticket.js';
import Notification from '../models/Notification.js';
import logger from './logger.js';

export const seedDatabase = async () => {
  try {
    const userCount = await User.countDocuments();
    if (userCount > 0) {
      logger.info('📦 Database already populated. Skipping initial seed.');
      return;
    }

    logger.info('🌱 Seeding initial database records...');

    // 1. Seed SLA Policies
    const slaPolicies = await SLA.create([
      {
        name: 'Critical Urgency SLA',
        description: 'Immediate turnaround for production outages and severe blockers.',
        priority: 'Critical',
        responseTargetMinutes: 30, // 30 minutes
        resolutionTargetMinutes: 120, // 2 hours
        escalationEmail: 'escalations@smartsupport.com',
        isActive: true,
      },
      {
        name: 'High Priority SLA',
        description: 'Expedited resolution for major functionality issues affecting operations.',
        priority: 'High',
        responseTargetMinutes: 120, // 2 hours
        resolutionTargetMinutes: 480, // 8 hours
        escalationEmail: 'escalations@smartsupport.com',
        isActive: true,
      },
      {
        name: 'Standard Medium SLA',
        description: 'Standard turnaround for non-blocking bugs and service requests.',
        priority: 'Medium',
        responseTargetMinutes: 480, // 8 hours
        resolutionTargetMinutes: 1440, // 24 hours
        escalationEmail: 'escalations@smartsupport.com',
        isActive: true,
      },
      {
        name: 'Low Priority SLA',
        description: 'Best-effort response for minor questions, cosmetic issues, and feedback.',
        priority: 'Low',
        responseTargetMinutes: 1440, // 24 hours
        resolutionTargetMinutes: 4320, // 72 hours
        escalationEmail: 'escalations@smartsupport.com',
        isActive: true,
      },
    ]);

    // 2. Seed Users
    // Password for all demo accounts: Password123!
    const admin = await User.create({
      name: 'Elena Vance (System Admin)',
      email: 'admin@smartsupport.com',
      password: 'Password123!',
      role: 'admin',
      department: 'IT Operations',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    });

    const agent1 = await User.create({
      name: 'Marcus Bell (Senior Tech)',
      email: 'agent1@smartsupport.com',
      password: 'Password123!',
      role: 'agent',
      department: 'Technical Support',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    });

    const agent2 = await User.create({
      name: 'Sarah Chen (Billing Lead)',
      email: 'agent2@smartsupport.com',
      password: 'Password123!',
      role: 'agent',
      department: 'Billing & Accounts',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    });

    const customer1 = await User.create({
      name: 'David Miller (Acme Corp)',
      email: 'customer1@smartsupport.com',
      password: 'Password123!',
      role: 'customer',
      department: 'Acme Enterprise',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    });

    const customer2 = await User.create({
      name: 'Sophia Patel (Nova Apps)',
      email: 'customer2@smartsupport.com',
      password: 'Password123!',
      role: 'customer',
      department: 'Nova Applications',
      avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
    });

    // 3. Seed Realistic Sample Tickets
    const now = new Date();

    const ticket1 = await Ticket.create({
      ticketNumber: 'TCK-104829',
      title: 'Production Payment Gateway Returning 500 Server Error on Checkout',
      description: 'Our customer checkout flow is completely stalled. Credit card transactions fail with a 500 error code on the /api/checkout endpoint. Over 40 customers reported transaction drops.',
      category: 'Billing',
      priority: 'Critical',
      status: 'In Progress',
      customer: customer1._id,
      assignedAgent: agent2._id,
      aiClassification: {
        inferredCategory: 'Billing',
        inferredPriority: 'Critical',
        confidenceScore: 0.94,
        isAiClassified: true,
        classifiedAt: new Date(now.getTime() - 45 * 60 * 1000),
        reasoning: 'Detected high urgency keywords "production", "failing", and billing keywords "checkout", "transaction", "payment".',
      },
      sla: {
        policyId: slaPolicies[0]._id,
        policyName: 'Critical Urgency SLA',
        firstResponseDeadline: new Date(now.getTime() - 15 * 60 * 1000),
        resolutionDeadline: new Date(now.getTime() + 75 * 60 * 1000),
        firstResponseBreached: false,
        resolutionBreached: false,
        firstResponseAt: new Date(now.getTime() - 25 * 60 * 1000),
      },
      notes: [
        {
          author: customer1._id,
          message: 'Please expedite this, our sales are completely stopped.',
          isInternal: false,
          createdAt: new Date(now.getTime() - 40 * 60 * 1000),
        },
        {
          author: agent2._id,
          message: 'Triaging with the Stripe integration logs right now. Found a webhook signature mismatch.',
          isInternal: true,
          createdAt: new Date(now.getTime() - 25 * 60 * 1000),
        },
        {
          author: agent2._id,
          message: 'Hello David, we have isolated the gateway issue and our engineers are deploying a fix.',
          isInternal: false,
          createdAt: new Date(now.getTime() - 20 * 60 * 1000),
        },
      ],
    });

    const ticket2 = await Ticket.create({
      ticketNumber: 'TCK-209412',
      title: 'SSO Login Failure for Engineering Team with Okta SAML',
      description: 'Since 9 AM today, none of our developers can authenticate via Okta SAML SSO. We receive "Invalid SAML Assertion" error.',
      category: 'Account',
      priority: 'High',
      status: 'Open',
      customer: customer2._id,
      assignedAgent: agent1._id,
      aiClassification: {
        inferredCategory: 'Account',
        inferredPriority: 'High',
        confidenceScore: 0.91,
        isAiClassified: true,
        classifiedAt: new Date(now.getTime() - 70 * 60 * 1000),
        reasoning: 'Detected authentication/access keywords "SAML", "SSO", "authenticate", "Okta".',
      },
      sla: {
        policyId: slaPolicies[1]._id,
        policyName: 'High Priority SLA',
        firstResponseDeadline: new Date(now.getTime() + 50 * 60 * 1000),
        resolutionDeadline: new Date(now.getTime() + 410 * 60 * 1000),
        firstResponseBreached: false,
        resolutionBreached: false,
      },
      notes: [
        {
          author: customer2._id,
          message: 'Certificates were recently renewed on our Okta tenant. Might be related to the x509 cert update.',
          isInternal: false,
          createdAt: new Date(now.getTime() - 65 * 60 * 1000),
        },
      ],
    });

    const ticket3 = await Ticket.create({
      ticketNumber: 'TCK-385921',
      title: 'Database Query Latency Spikes on Analytics Reports',
      description: 'The monthly analytics export endpoint takes over 45 seconds to generate CSVs, occasionally timing out on large tenant datasets.',
      category: 'Technical',
      priority: 'Medium',
      status: 'Open',
      customer: customer1._id,
      assignedAgent: null,
      aiClassification: {
        inferredCategory: 'Technical',
        inferredPriority: 'Medium',
        confidenceScore: 0.88,
        isAiClassified: true,
        classifiedAt: new Date(now.getTime() - 120 * 60 * 1000),
        reasoning: 'Detected performance/database keywords "latency", "query", "database", "timeout".',
      },
      sla: {
        policyId: slaPolicies[2]._id,
        policyName: 'Standard Medium SLA',
        firstResponseDeadline: new Date(now.getTime() + 360 * 60 * 1000),
        resolutionDeadline: new Date(now.getTime() + 1320 * 60 * 1000),
        firstResponseBreached: false,
        resolutionBreached: false,
      },
      notes: [],
    });

    const ticket4 = await Ticket.create({
      ticketNumber: 'TCK-492015',
      title: 'Dark Mode UI Contrast and Tooltip Typo in Settings Page',
      description: 'On the user profile preferences tab, the tooltip for notification frequency says "Recieve" instead of "Receive", and text contrast is slightly low in dark mode.',
      category: 'General',
      priority: 'Low',
      status: 'Resolved',
      customer: customer2._id,
      assignedAgent: agent1._id,
      aiClassification: {
        inferredCategory: 'General',
        inferredPriority: 'Low',
        confidenceScore: 0.82,
        isAiClassified: true,
        classifiedAt: new Date(now.getTime() - 24 * 60 * 60 * 1000),
        reasoning: 'Detected cosmetic/low urgency keywords "typo", "contrast", "tooltip".',
      },
      sla: {
        policyId: slaPolicies[3]._id,
        policyName: 'Low Priority SLA',
        firstResponseDeadline: new Date(now.getTime() - 20 * 60 * 60 * 1000),
        resolutionDeadline: new Date(now.getTime() - 10 * 60 * 60 * 1000),
        firstResponseBreached: false,
        resolutionBreached: false,
        firstResponseAt: new Date(now.getTime() - 22 * 60 * 60 * 1000),
        resolvedAt: new Date(now.getTime() - 12 * 60 * 60 * 1000),
      },
      notes: [
        {
          author: agent1._id,
          message: 'Fixed the typo in PR #402 and updated CSS color tokens for improved WCAG AA contrast ratio.',
          isInternal: false,
          createdAt: new Date(now.getTime() - 12 * 60 * 60 * 1000),
        },
      ],
    });

    // 4. Seed Notifications
    await Notification.create([
      {
        recipient: admin._id,
        ticket: ticket1._id,
        type: 'TICKET_CREATED',
        title: 'New Critical Ticket Created: TCK-104829',
        message: 'Payment Gateway 500 error reported by Acme Corp.',
        isRead: false,
      },
      {
        recipient: agent2._id,
        ticket: ticket1._id,
        type: 'TICKET_ASSIGNED',
        title: 'Assigned to Ticket TCK-104829',
        message: 'You have been assigned to handle payment gateway outage.',
        isRead: true,
      },
      {
        recipient: customer1._id,
        ticket: ticket1._id,
        type: 'TICKET_STATUS_CHANGED',
        title: 'Status Updated: TCK-104829',
        message: 'Ticket status changed from Open to In Progress.',
        isRead: false,
      },
    ]);

    logger.info('✅ Initial database seed completed successfully with SLA policies, Demo Users, and Tickets.');
  } catch (error) {
    logger.error(`❌ Seeding error: ${error.message}`);
  }
};

export default seedDatabase;
