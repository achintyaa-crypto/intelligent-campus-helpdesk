import nodemailer from 'nodemailer';
import env from '../config/env.js';
import logger from '../utils/logger.js';

/**
 * Transporter Initialization
 */
let transporter = null;

try {
  if (env.SMTP_HOST && env.SMTP_HOST.includes('gmail')) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS?.replace(/\s+/g, ''),
      },
    });
  } else if (env.SMTP_HOST) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }
} catch (err) {
  logger.warn(`[EmailService] SMTP transporter initialization skipped: ${err.message}`);
}

/**
 * Send generic transactional email
 */
export const sendEmail = async ({ to, subject, html, text }) => {
  if (!to) {
    logger.warn('[EmailService] Attempted to send email without recipient.');
    return { success: false, reason: 'No recipient provided' };
  }

  const mailOptions = {
    from: env.EMAIL_FROM,
    to,
    subject,
    text: text || '',
    html: html || `<p>${text || subject}</p>`,
  };

  try {
    if (transporter && env.SMTP_USER && env.SMTP_USER !== 'demo_support@smartsupport.com') {
      const info = await transporter.sendMail(mailOptions);
      logger.info(`[EmailService] Email sent to ${to}: ${info.messageId}`);
      return { success: true, messageId: info.messageId };
    } else {
      // In development / demo environment without active SMTP credentials, log preview
      logger.info(`[EmailService - DEV SIMULATION] To: ${to} | Subject: "${subject}"`);
      return { success: true, simulated: true };
    }
  } catch (error) {
    logger.error(`[EmailService] Error sending email to ${to}: ${error.message}`);
    return { success: false, error: error.message };
  }
};

/**
 * Template: Welcome / User Registered Email
 */
export const sendUserRegisteredEmail = async (user) => {
  const subject = `Welcome to Smart Support - Your Account is Activated!`;
  const roleDisplay =
    user.role === 'admin'
      ? 'Administrator'
      : user.role === 'agent'
      ? 'Support Agent'
      : 'Customer';

  const html = `
    <div style="font-family: Arial, sans-serif; padding: 24px; color: #1e293b; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
      <div style="text-align: center; margin-bottom: 20px;">
        <h2 style="color: #0284c7; margin: 0; font-size: 22px;">⚡ Smart Support Management System</h2>
      </div>
      
      <p style="font-size: 16px;">Hello <strong>${user.name || 'User'}</strong>,</p>
      <p style="color: #475569; line-height: 1.5;">
        Welcome! Your account has been successfully created and registered on the Smart Support platform.
      </p>

      <div style="background-color: #f8fafc; padding: 16px; border-radius: 8px; margin: 20px 0; border: 1px solid #e2e8f0;">
        <h4 style="margin: 0 0 10px 0; color: #0f172a; font-size: 14px; text-transform: uppercase; letter-spacing: 0.05em;">Account Information</h4>
        <p style="margin: 6px 0; font-size: 14px;"><strong>Full Name:</strong> ${user.name}</p>
        <p style="margin: 6px 0; font-size: 14px;"><strong>Email Address:</strong> ${user.email}</p>
        <p style="margin: 6px 0; font-size: 14px;"><strong>Role:</strong> <span style="background: #e0f2fe; color: #0369a1; padding: 2px 8px; border-radius: 4px; font-weight: 600;">${roleDisplay}</span></p>
        ${user.department ? `<p style="margin: 6px 0; font-size: 14px;"><strong>Department:</strong> ${user.department}</p>` : ''}
      </div>

      <p style="color: #475569; font-size: 14px; line-height: 1.5;">
        You can now log in to the portal to submit support requests, track SLA deadlines in real-time, and get AI-assisted ticket triage.
      </p>

      <div style="text-align: center; margin: 25px 0;">
        <a href="${env.CLIENT_URL || 'http://localhost:5173'}/login" 
           style="background: linear-gradient(135deg, #0284c7 0%, #6366f1 100%); color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; display: inline-block; font-size: 14px;">
          Go to Support Portal
        </a>
      </div>

      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
      <p style="font-size: 12px; color: #94a3b8; text-align: center; margin: 0;">
        This is an automated confirmation email from Smart Support Ticket Management System.
      </p>
    </div>
  `;

  return await sendEmail({
    to: user.email,
    subject,
    html,
    text: `Welcome ${user.name}! Your account has been registered on Smart Support with role: ${roleDisplay}.`,
  });
};

/**
 * Template: Ticket Created Notification
 */
export const sendTicketCreatedEmail = async (ticket, customer) => {
  const subject = `[${ticket.ticketNumber}] Ticket Received: ${ticket.title}`;
  const html = `
    <div style="font-family: Arial, sans-serif; padding: 20px; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px;">
      <h2 style="color: #2563eb;">Smart Support Ticket Confirmation</h2>
      <p>Hello <strong>${customer?.name || 'Customer'}</strong>,</p>
      <p>Your support ticket has been received and logged into our system.</p>
      <div style="background-color: #f8fafc; padding: 15px; border-radius: 6px; margin: 15px 0;">
        <p style="margin: 4px 0;"><strong>Ticket ID:</strong> ${ticket.ticketNumber}</p>
        <p style="margin: 4px 0;"><strong>Title:</strong> ${ticket.title}</p>
        <p style="margin: 4px 0;"><strong>Category:</strong> ${ticket.category}</p>
        <p style="margin: 4px 0;"><strong>Priority:</strong> ${ticket.priority}</p>
        <p style="margin: 4px 0;"><strong>Status:</strong> ${ticket.status}</p>
      </div>
      <p>Our team is currently reviewing your request. You will receive an update as soon as an agent is assigned.</p>
      <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
      <p style="font-size: 12px; color: #888;">Smart Support Ticket Management System</p>
    </div>
  `;
  return await sendEmail({ to: customer?.email, subject, html, text: `Ticket ${ticket.ticketNumber} created.` });
};

/**
 * Template: Ticket Assigned Notification
 */
export const sendTicketAssignedEmail = async (ticket, agent) => {
  const subject = `[${ticket.ticketNumber}] Assigned to Ticket: ${ticket.title}`;
  const html = `
    <div style="font-family: Arial, sans-serif; padding: 20px; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px;">
      <h2 style="color: #2563eb;">New Ticket Assigned</h2>
      <p>Hello <strong>${agent?.name || 'Agent'}</strong>,</p>
      <p>You have been assigned to support ticket <strong>${ticket.ticketNumber}</strong>.</p>
      <div style="background-color: #f8fafc; padding: 15px; border-radius: 6px; margin: 15px 0;">
        <p style="margin: 4px 0;"><strong>Title:</strong> ${ticket.title}</p>
        <p style="margin: 4px 0;"><strong>Priority:</strong> ${ticket.priority}</p>
        <p style="margin: 4px 0;"><strong>First Response Target:</strong> ${ticket.sla?.firstResponseDeadline ? new Date(ticket.sla.firstResponseDeadline).toLocaleString() : 'N/A'}</p>
      </div>
      <p>Please review and respond within SLA targets.</p>
    </div>
  `;
  return await sendEmail({ to: agent?.email, subject, html });
};

/**
 * Template: SLA Breach Notification
 */
export const sendSLABreachEmail = async (ticket, escalationEmail, breachType) => {
  const subject = `[URGENT SLA BREACH] ${ticket.ticketNumber} - ${ticket.title}`;
  const html = `
    <div style="font-family: Arial, sans-serif; padding: 20px; color: #333; max-width: 600px; margin: 0 auto; border: 2px solid #ef4444; border-radius: 8px;">
      <h2 style="color: #ef4444;">⚠️ SLA Breach Alert</h2>
      <p>This is an automated escalation alert. The following ticket has breached its ${breachType} target.</p>
      <div style="background-color: #fef2f2; padding: 15px; border-radius: 6px; margin: 15px 0; border-left: 4px solid #ef4444;">
        <p style="margin: 4px 0;"><strong>Ticket Number:</strong> ${ticket.ticketNumber}</p>
        <p style="margin: 4px 0;"><strong>Priority:</strong> ${ticket.priority}</p>
        <p style="margin: 4px 0;"><strong>Status:</strong> ${ticket.status}</p>
        <p style="margin: 4px 0;"><strong>Breach Type:</strong> ${breachType}</p>
      </div>
      <p>Immediate administrative or agent intervention is required.</p>
    </div>
  `;
  const recipient = escalationEmail || env.SMTP_USER || 'admin@smartsupport.com';
  return await sendEmail({ to: recipient, subject, html });
};

export default {
  sendEmail,
  sendUserRegisteredEmail,
  sendTicketCreatedEmail,
  sendTicketAssignedEmail,
  sendSLABreachEmail,
};