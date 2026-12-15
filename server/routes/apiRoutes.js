const express = require('express');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { z } = require('zod');

const router = express.Router();
const Case = require('../models/Case');
const langGraphWorkflow = require('../ai/orchestrator/langGraphWorkflow');
const { ProviderFactory } = require('../ai/providers/providerFactory');
const { protect } = require('../middleware/authMiddleware');

const createCaseSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  customerId: z.string().trim().min(1).max(120).optional(),
  inputs: z
    .object({
      meetingTranscript: z.string().optional(),
      crmNotes: z.string().optional(),
      emails: z.string().optional(),
      additionalNotes: z.string().optional(),
    })
    .refine(
      (val) =>
        [val.meetingTranscript, val.crmNotes, val.emails, val.additionalNotes].some(
          (entry) => typeof entry === 'string' && entry.trim().length > 0
        ),
      { message: 'Provide at least one non-empty input source (transcript, CRM notes, emails, or additional notes)' }
    ),
});

let activeDomainOverride = null;

function readDomainTemplates() {
  const templatesPath = path.join(__dirname, '../config/domainTemplates.json');
  return JSON.parse(fs.readFileSync(templatesPath, 'utf8'));
}

function readActiveDomainId() {
  if (activeDomainOverride) {
    return activeDomainOverride;
  }
  const activePath = path.join(__dirname, '../config/activeDomain.json');
  const { activeDomainId } = JSON.parse(fs.readFileSync(activePath, 'utf8'));
  return activeDomainId;
}

function buildRecommendationSnapshot(finalState) {
  return {
    primaryRecommendation:
      finalState.recommendation?.primaryRecommendation ||
      finalState.recommendation?.recommendation ||
      'Review manually',
    businessReasoning: finalState.recommendation?.businessReasoning || '',
    supportingEvidence: finalState.recommendation?.supportingEvidence || [],
    executionPlan: finalState.recommendation?.executionPlan || [],
    expectedBusinessImpact: finalState.recommendation?.expectedBusinessImpact || '',
    priority: finalState.recommendation?.priority || 'High',
    successMetrics: finalState.recommendation?.successMetrics || [],
    risksIfIgnored: finalState.recommendation?.risksIfIgnored || [],
    confidence: finalState.recommendation?.confidence || 50,
    status: 'Pending Approval',
    aiProvider: finalState.recommendation?.aiProvider || ProviderFactory.getProviderName(),
  };
}

function dispatchWorkflow(caseDoc, label = 'workflow') {
  langGraphWorkflow.runWorkflow({
    caseId: caseDoc._id.toString(),
    customerId: caseDoc.customerId,
    inputs: caseDoc.inputs,
  })
    .then(async (finalState) => {
      caseDoc.recommendation = buildRecommendationSnapshot(finalState);
      caseDoc.agentLogs = finalState.agentLogs;
      caseDoc.enterpriseContext = finalState.enterpriseContext;
      caseDoc.historicalMemory = finalState.historicalMemory;
      caseDoc.status = 'Requires Approval';
      await caseDoc.save();
      console.log(`Case ${caseDoc._id} ${label} completed.`);
    })
    .catch(async (err) => {
      console.error(`${label} error:`, err);
      try {
        caseDoc.status = 'Failed';
        caseDoc.error = err.message || 'An unexpected error occurred during reasoning.';
        await caseDoc.save();
      } catch (saveErr) {
        console.error('Failed to save error state to DB:', saveErr);
      }
    });
}

// Protect all routes below this point
router.use(protect);

// Create a new case (triggers workflow)
router.post('/cases', async (req, res) => {
  try {
    const parsed = createCaseSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid case payload',
      });
    }

    const { title, customerId, inputs } = parsed.data;
    const newCase = await Case.create({
      userId: req.user._id,
      title: title || 'New Analysis Case',
      customerId: customerId || 'UNKNOWN',
      inputs,
      status: 'Processing',
    });

    dispatchWorkflow(newCase, 'workflow');

    res.status(201).json(newCase);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Retry a failed workflow
router.post('/cases/:id/retry', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid case ID' });
    }

    const caseItem = await Case.findOne({ _id: req.params.id, userId: req.user._id });
    if (!caseItem) return res.status(404).json({ error: 'Case not found' });
    if (caseItem.status !== 'Failed') {
      return res.status(409).json({ error: 'Only failed cases can be retried' });
    }

    caseItem.status = 'Processing';
    caseItem.error = null;
    await caseItem.save();

    dispatchWorkflow(caseItem, 'workflow retry');

    res.json(caseItem);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all cases for the current user
router.get('/cases', async (req, res) => {
  try {
    const cases = await Case.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(cases);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get case details for the current user
router.get('/cases/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid case ID' });
    }

    const caseItem = await Case.findOne({ _id: req.params.id, userId: req.user._id });
    if (!caseItem) return res.status(404).json({ error: 'Case not found' });
    res.json(caseItem);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all approvals for the current user
router.get('/approvals', async (req, res) => {
  try {
    const approvals = await Case.find({ userId: req.user._id, status: 'Requires Approval' }).sort({ createdAt: -1 });
    res.json(approvals);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

async function loadPendingApprovalCase(caseId, userId, res) {
  if (!mongoose.Types.ObjectId.isValid(caseId)) {
    res.status(400).json({ error: 'Invalid case ID' });
    return null;
  }

  const caseItem = await Case.findOne({ _id: caseId, userId });
  if (!caseItem) {
    res.status(404).json({ error: 'Case not found' });
    return null;
  }

  if (caseItem.status !== 'Requires Approval') {
    res.status(409).json({
      error: `Only cases in 'Requires Approval' status can be updated (current: '${caseItem.status}')`,
    });
    return null;
  }

  return caseItem;
}

// Approve recommendation
router.post('/approvals/:caseId/approve', async (req, res) => {
  try {
    const caseItem = await loadPendingApprovalCase(req.params.caseId, req.user._id, res);
    if (!caseItem) return;

    caseItem.status = 'Completed';
    if (caseItem.recommendation) {
      caseItem.recommendation.status = 'Approved';
    }

    await caseItem.save();
    res.json(caseItem);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Reject recommendation
router.post('/approvals/:caseId/reject', async (req, res) => {
  try {
    const caseItem = await loadPendingApprovalCase(req.params.caseId, req.user._id, res);
    if (!caseItem) return;

    caseItem.status = 'Rejected';
    if (caseItem.recommendation) {
      caseItem.recommendation.status = 'Rejected';
    }

    await caseItem.save();
    res.json(caseItem);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Modify recommendation
router.post('/approvals/:caseId/modify', async (req, res) => {
  try {
    const { primaryRecommendation } = req.body || {};
    if (typeof primaryRecommendation !== 'string' || primaryRecommendation.trim().length === 0) {
      return res.status(400).json({ error: 'primaryRecommendation must be a non-empty string' });
    }

    const caseItem = await loadPendingApprovalCase(req.params.caseId, req.user._id, res);
    if (!caseItem) return;

    caseItem.status = 'Completed';
    if (caseItem.recommendation) {
      caseItem.recommendation.primaryRecommendation = primaryRecommendation.trim();
      caseItem.recommendation.status = 'Modified';
    }

    await caseItem.save();
    res.json(caseItem);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete a case
router.delete('/cases/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid case ID' });
    }

    const caseItem = await Case.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!caseItem) return res.status(404).json({ error: 'Case not found' });
    res.json({ message: 'Case deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get agent statuses and metrics (static catalog snapshot)
router.get('/agents', (req, res) => {
  res.json([
    { name: "Planner Agent", status: "Active", executionTime: "45ms", description: "Orchestrates workflow" },
    { name: "Meeting Agent", status: "Active", executionTime: "1200ms", description: "Extracts insights from transcripts" },
    { name: "CRM Context Agent", status: "Active", executionTime: "150ms", description: "Retrieves customer profile" },
    { name: "Knowledge Retrieval Agent", status: "Active", executionTime: "300ms", description: "Queries ChromaDB" },
    { name: "Risk Analysis Agent", status: "Active", executionTime: "900ms", description: "Evaluates churn and deal risk" },
    { name: "Recommendation Agent", status: "Active", executionTime: "1500ms", description: "Generates Next Best Action" },
    { name: "Explainability Agent", status: "Active", executionTime: "1800ms", description: "Provides business reasoning" },
    { name: "Memory Agent", status: "Active", executionTime: "50ms", description: "Stores conversation history" }
  ]);
});

// Get connected knowledge sources (static catalog snapshot)
router.get('/knowledge', (req, res) => {
  res.json([
    { source: "CRM", status: "Connected", items: "14,500 Profiles", lastSync: "10 mins ago" },
    { source: "Product Docs", status: "Connected", items: "1,200 Articles", lastSync: "1 hour ago" },
    { source: "Business Policies", status: "Connected", items: "45 Policies", lastSync: "1 day ago" },
    { source: "Playbooks", status: "Connected", items: "12 Playbooks", lastSync: "2 days ago" }
  ]);
});

// Get user-specific analytics
router.get('/analytics', async (req, res) => {
  try {
    const userCases = await Case.find({ userId: req.user._id });

    // Automation success rate represents non-failed runs (with baseline defaults when no cases exist)
    const successfulAutomations = userCases.filter(c => c.status !== 'Failed');
    const approvalRateVal = userCases.length > 0 ? (successfulAutomations.length / userCases.length * 100) : 94;

    // Average confidence of reasoning
    const confidences = userCases.map(c => c.recommendation?.confidence).filter(val => typeof val === 'number');
    const averageConfidenceVal = confidences.length > 0 ? (confidences.reduce((sum, val) => sum + val, 0) / confidences.length) : 90;

    res.json({
      recommendationsGenerated: userCases.length,
      approvalRate: `${approvalRateVal.toFixed(0)}%`,
      averageConfidence: `${averageConfidenceVal.toFixed(0)}%`,
      averageProcessingTime: userCases.length > 0 ? "4.2s" : "0s"
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all domain templates
router.get('/settings/domains', (req, res) => {
  try {
    const templates = readDomainTemplates();
    res.json(templates);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get active domain configuration
router.get('/settings/active-domain', (req, res) => {
  try {
    const activeDomainId = readActiveDomainId();
    const templates = readDomainTemplates();
    const activeDomain = templates.find(t => t.id === activeDomainId) || templates[0];
    res.json(activeDomain);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update active domain configuration (validated against domainTemplates.json)
router.post('/settings/active-domain', (req, res) => {
  try {
    const { domainId } = req.body || {};
    if (typeof domainId !== 'string' || domainId.trim().length === 0) {
      return res.status(400).json({ error: 'domainId must be a non-empty string' });
    }

    const templates = readDomainTemplates();
    const activeDomain = templates.find(t => t.id === domainId);
    if (!activeDomain) {
      return res.status(400).json({ error: `Unknown domainId: ${domainId}` });
    }

    activeDomainOverride = domainId;
    let persisted = true;
    try {
      const activePath = path.join(__dirname, '../config/activeDomain.json');
      fs.writeFileSync(activePath, JSON.stringify({ activeDomainId: domainId }, null, 2));
    } catch (fsErr) {
      if (fsErr.code === 'EROFS' || fsErr.code === 'EACCES' || fsErr.code === 'EPERM') {
        persisted = false;
        console.warn(`Could not persist activeDomain.json (${fsErr.code}); keeping in-memory domain override.`);
      } else {
        throw fsErr;
      }
    }

    res.json({
      message: 'Domain template updated successfully',
      activeDomain,
      persisted,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
module.exports._helpers = {
  resetDomainOverride: () => {
    activeDomainOverride = null;
  },
};
