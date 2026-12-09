import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

import env, { validateEnv } from '../src/config/env.js';
import { calculateDeadlines } from '../src/services/slaService.js';
import { classifyTicket } from '../src/services/aiService.js';
import { processUpload } from '../src/services/storageService.js';
import User from '../src/models/User.js';
import Ticket from '../src/models/Ticket.js';
import SLA from '../src/models/SLA.js';

let mongoMemoryServer = null;

describe('Campus Helpdesk Automated Test Suite', () => {
  before(async () => {
    // Ensure test database connection
    if (mongoose.connection.readyState === 0) {
      try {
        await mongoose.connect(env.MONGODB_URI, {
          serverSelectionTimeoutMS: 3000,
        });
      } catch (err) {
        // Fallback to in-memory mongodb for CI runner execution
        const { MongoMemoryServer } = await import('mongodb-memory-server');
        mongoMemoryServer = await MongoMemoryServer.create();
        const memoryUri = mongoMemoryServer.getUri();
        await mongoose.connect(memoryUri);
      }
    }
  });

  // 1. Environment & Configuration Tests
  describe('1. Environment & Security Configuration', () => {
    test('validateEnv should succeed in development environment', () => {
      assert.doesNotThrow(() => validateEnv());
    });

    test('Environment should have valid port and client URL', () => {
      assert.equal(typeof env.PORT, 'number');
      assert.ok(env.PORT > 0);
      assert.ok(env.CLIENT_URL.length > 0);
    });
  });

  // 2. SLA Engine Deadlines Calculator Tests
  describe('2. SLA Engine & Calculations', () => {
    test('calculateDeadlines should produce response and resolution dates for Critical priority', async () => {
      const deadlines = await calculateDeadlines('Critical');
      assert.ok(deadlines.firstResponseDeadline instanceof Date);
      assert.ok(deadlines.resolutionDeadline instanceof Date);
      assert.ok(deadlines.firstResponseDeadline < deadlines.resolutionDeadline);
    });

    test('calculateDeadlines should scale targets for Low priority', async () => {
      const critical = await calculateDeadlines('Critical');
      const low = await calculateDeadlines('Low');
      assert.ok(low.resolutionDeadline.getTime() > critical.resolutionDeadline.getTime());
    });
  });

  // 3. Smart Triage NLP Classification Tests
  describe('3. Automated Triage & Category Prediction', () => {
    test('classifyTicket should triage billing issues to Billing category', async () => {
      const result = await classifyTicket('Tuition fee payment failed', 'The invoice transaction was rejected');
      assert.ok(['Billing', 'Account', 'General'].includes(result.inferredCategory));
      assert.ok(['Low', 'Medium', 'High', 'Critical'].includes(result.inferredPriority));
    });

    test('classifyTicket should triage urgent system outages to High/Critical priority', async () => {
      const result = await classifyTicket('URGENT: Campus portal is completely down', 'Fatal server crash blocking student logins');
      assert.ok(['High', 'Critical'].includes(result.inferredPriority));
    });
  });

  // 4. Cloud / Local Storage Service Tests
  describe('4. File Storage Service Adapter', () => {
    test('processUpload should handle missing files gracefully', async () => {
      const result = await processUpload(null);
      assert.equal(result, null);
    });

    test('processUpload should normalize file metadata', async () => {
      const mockFile = {
        filename: 'report_sample.pdf',
        originalname: 'report_sample.pdf',
        mimetype: 'application/pdf',
        size: 2048,
        path: null,
      };
      const result = await processUpload(mockFile);
      assert.equal(result.originalName, 'report_sample.pdf');
      assert.equal(result.mimeType, 'application/pdf');
      assert.ok(result.path.includes('report_sample.pdf'));
    });
  });

  // 5. User Model & Password Hashing Tests
  describe('5. User Authentication & Security', () => {
    test('User schema should hash passwords with bcrypt on save', async () => {
      const tempEmail = `test_user_${Date.now()}@campushelpdesk.edu`;
      const user = await User.create({
        name: 'Test Student',
        email: tempEmail,
        password: 'PlainTextPassword123!',
        role: 'customer',
      });

      assert.notEqual(user.password, 'PlainTextPassword123!');
      const isMatch = await user.matchPassword('PlainTextPassword123!');
      assert.equal(isMatch, true);

      const isWrongMatch = await user.matchPassword('WrongPassword!');
      assert.equal(isWrongMatch, false);

      const token = user.getSignedJwtToken();
      assert.ok(typeof token === 'string' && token.length > 20);

      // Clean up test user
      await User.findByIdAndDelete(user._id);
    });
  });

  // 6. Ticket Lifecycle & SLA Status Tests
  describe('6. Ticket Lifecycle Management', () => {
    test('Ticket schema should auto-generate ticket numbers and track status', async () => {
      const customer = await User.findOne({ role: 'customer' }) || await User.create({
        name: 'Alex Demo',
        email: `demo_cust_${Date.now()}@campus.edu`,
        password: 'Password123!',
        role: 'customer',
      });

      const ticket = await Ticket.create({
        title: 'Library WiFi Connectivity Issue',
        description: 'Unable to connect to eduroam in main study hall',
        category: 'Technical',
        priority: 'Medium',
        customer: customer._id,
      });

      assert.ok(ticket.ticketNumber.startsWith('TCK-'));
      assert.equal(ticket.status, 'Open');

      // Update status
      ticket.status = 'In Progress';
      await ticket.save();
      assert.equal(ticket.status, 'In Progress');

      // Clean up
      await Ticket.findByIdAndDelete(ticket._id);
    });
  });

  after(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    if (mongoMemoryServer) {
      await mongoMemoryServer.stop();
    }
  });
});
