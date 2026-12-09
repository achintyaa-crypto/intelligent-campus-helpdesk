import axios from 'axios';
import env from '../config/env.js';
import logger from '../utils/logger.js';

/**
 * AI Auto-Classification Service
 * Leverages Hugging Face Zero-Shot Classification with robust Heuristic Fallback
 */

const CATEGORIES = ['Billing', 'Technical', 'General', 'Account', 'Hardware', 'Other'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

// Heuristic keyword definitions for fallback classification
const CATEGORY_KEYWORDS = {
  Billing: [
    'invoice', 'bill', 'charge', 'refund', 'payment', 'subscription', 'credit card',
    'receipt', 'pricing', 'transaction', 'declined', 'overcharge', 'renewal', 'plan',
    'bank', 'checkout', 'vat', 'tax'
  ],
  Technical: [
    'bug', 'error', 'crash', 'code', 'exception', 'stack trace', 'api', 'server',
    'database', 'slow', 'performance', 'latency', 'integration', 'deployment', 'endpoint',
    'timeout', '500', '404', '403', 'failure', 'syntax', 'function', 'log'
  ],
  Account: [
    'login', 'password', 'auth', '2fa', 'mfa', 'permission', 'role', 'access',
    'profile', 'sso', 'signup', 'register', 'verification', 'locked out', 'reset password',
    'email verification', 'credentials', 'security'
  ],
  Hardware: [
    'mouse', 'keyboard', 'monitor', 'screen', 'laptop', 'cable', 'printer',
    'headset', 'device', 'usb', 'power', 'battery', 'overheating', 'ram', 'disk',
    'camera', 'dock', 'display'
  ],
  General: [
    'question', 'help', 'inquiry', 'feature request', 'feedback', 'how to',
    'documentation', 'guide', 'tutorial', 'suggestion', 'information'
  ]
};

const PRIORITY_KEYWORDS = {
  Critical: [
    'outage', 'system down', 'emergency', 'production down', 'data loss', 'security breach',
    'critical', 'blocker', 'urgent', 'disaster', 'catastrophic', 'immediately', 'downtime',
    'all users affected', 'compromised'
  ],
  High: [
    'broken', 'cannot login', 'failing', 'high priority', 'important', 'major bug',
    'payment failing', 'revenue impacting', 'unable to work', 'deadline', 'asap'
  ],
  Medium: [
    'issue', 'problem', 'glitch', 'unexpected', 'incorrect', 'slow', 'intermittent',
    'trouble', 'warning', 'difficulty'
  ],
  Low: [
    'minor', 'typo', 'cosmetic', 'small question', 'nice to have', 'suggestion',
    'feature request', 'low priority', 'when possible', 'trivial'
  ]
};

/**
 * Heuristic rule-based fallback classification
 */
function classifyHeuristically(text) {
  const lowerText = text.toLowerCase();

  // Category Scoring
  const categoryScores = {};
  CATEGORIES.forEach((cat) => {
    categoryScores[cat] = 0.05; // Base probability
  });

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    let matches = 0;
    keywords.forEach((keyword) => {
      const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
      const match = lowerText.match(regex);
      if (match) {
        matches += match.length;
      }
    });
    if (matches > 0) {
      categoryScores[category] += matches * 0.35;
    }
  }

  // Normalize category scores to probabilities
  const totalCatScore = Object.values(categoryScores).reduce((a, b) => a + b, 0);
  let bestCategory = 'General';
  let bestCatScore = 0;

  for (const [cat, score] of Object.entries(categoryScores)) {
    const normalized = score / totalCatScore;
    categoryScores[cat] = parseFloat(normalized.toFixed(3));
    if (categoryScores[cat] > bestCatScore) {
      bestCatScore = categoryScores[cat];
      bestCategory = cat;
    }
  }

  // Priority Scoring
  const priorityScores = {};
  PRIORITIES.forEach((pri) => {
    priorityScores[pri] = 0.1;
  });

  for (const [priority, keywords] of Object.entries(PRIORITY_KEYWORDS)) {
    let matches = 0;
    keywords.forEach((keyword) => {
      const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
      const match = lowerText.match(regex);
      if (match) {
        matches += match.length;
      }
    });
    if (matches > 0) {
      const multiplier = priority === 'Critical' ? 0.7 : priority === 'High' ? 0.5 : 0.3;
      priorityScores[priority] += matches * multiplier;
    }
  }

  const totalPriScore = Object.values(priorityScores).reduce((a, b) => a + b, 0);
  let bestPriority = 'Medium';
  let bestPriScore = 0;

  for (const [pri, score] of Object.entries(priorityScores)) {
    const normalized = score / totalPriScore;
    priorityScores[pri] = parseFloat(normalized.toFixed(3));
    if (priorityScores[pri] > bestPriScore) {
      bestPriScore = priorityScores[pri];
      bestPriority = pri;
    }
  }

  const confidence = parseFloat(Math.min(0.98, Math.max(0.65, (bestCatScore + bestPriScore) / 1.6)).toFixed(2));

  return {
    inferredCategory: bestCategory,
    inferredPriority: bestPriority,
    confidenceScore: confidence,
    categoryScores,
    priorityScores,
    isAiClassified: true,
    reasoning: `Matched intent for [${bestCategory}] with urgency factor rated as [${bestPriority}].`,
    classifiedAt: new Date(),
  };
}

/**
 * Classify ticket with Hugging Face Zero-Shot or Fallback Heuristic
 * @param {string} title 
 * @param {string} description 
 * @returns {Promise<object>}
 */
export const classifyTicket = async (title = '', description = '') => {
  const combinedText = `${title}\n\n${description}`.trim();
  if (!combinedText) {
    return {
      inferredCategory: 'General',
      inferredPriority: 'Medium',
      confidenceScore: 0.5,
      categoryScores: {},
      priorityScores: {},
      isAiClassified: false,
      reasoning: 'Insufficient text for classification.',
      classifiedAt: new Date(),
    };
  }

  // If HF API Key is provided, query Hugging Face Zero-Shot Inference API
  if (env.HUGGINGFACE_API_KEY && env.HUGGINGFACE_MODEL_URL) {
    try {
      logger.info(`[AIService] Querying Hugging Face API for ticket: "${title.slice(0, 40)}..."`);
      
      const responseCat = await axios.post(
        env.HUGGINGFACE_MODEL_URL,
        {
          inputs: combinedText,
          parameters: { candidate_labels: CATEGORIES },
        },
        {
          headers: {
            Authorization: `Bearer ${env.HUGGINGFACE_API_KEY}`,
            'Content-Type': 'application/json',
          },
          timeout: 4000,
        }
      );

      const responsePri = await axios.post(
        env.HUGGINGFACE_MODEL_URL,
        {
          inputs: combinedText,
          parameters: { candidate_labels: ['Critical issue', 'High urgency', 'Medium normal priority', 'Low trivial'] },
        },
        {
          headers: {
            Authorization: `Bearer ${env.HUGGINGFACE_API_KEY}`,
            'Content-Type': 'application/json',
          },
          timeout: 4000,
        }
      );

      // Extract labels and scores from either Object or Array format
      let catLabels = [];
      let catScores = [];
      if (Array.isArray(responseCat.data)) {
        catLabels = responseCat.data.map((item) => item.label);
        catScores = responseCat.data.map((item) => item.score);
      } else if (responseCat.data?.labels) {
        catLabels = responseCat.data.labels;
        catScores = responseCat.data.scores;
      }

      let priLabels = [];
      if (Array.isArray(responsePri.data)) {
        priLabels = responsePri.data.map((item) => item.label);
      } else if (responsePri.data?.labels) {
        priLabels = responsePri.data.labels;
      }

      if (catLabels.length > 0 && catScores.length > 0) {
        const topCat = catLabels[0];
        const catConfidence = catScores[0];

        const priMap = {
          'Critical issue': 'Critical',
          'High urgency': 'High',
          'Medium normal priority': 'Medium',
          'Low trivial': 'Low',
        };

        const topPriLabel = priLabels[0] || 'Medium normal priority';
        const topPri = priMap[topPriLabel] || 'Medium';

        return {
          inferredCategory: topCat,
          inferredPriority: topPri,
          confidenceScore: parseFloat(catConfidence.toFixed(2)),
          categoryScores: Object.fromEntries(
            catLabels.map((l, i) => [l, parseFloat(catScores[i].toFixed(2))])
          ),
          priorityScores: {},
          isAiClassified: true,
          reasoning: `Zero-shot transformer inference matched category ${topCat} with ${(catConfidence * 100).toFixed(1)}% confidence.`,
          classifiedAt: new Date(),
        };
      }
    } catch (apiError) {
      logger.warn(`[AIService] HF API call failed or timed out (${apiError.message}). Falling back to NLP heuristic engine.`);
    }
  }

  // Run offline heuristic NLP engine
  return classifyHeuristically(combinedText);
};

export default {
  classifyTicket,
};
