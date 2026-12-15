const { describe, it, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("fs");
const express = require("express");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const Case = require("../models/Case");
const workflowModule = require("../ai/orchestrator/langGraphWorkflow");

function startTestServer(apiRoutes) {
  const app = express();
  app.use(express.json());
  app.use("/api", apiRoutes);
  const server = http.createServer(app);
  return new Promise((resolve) => {
    server.listen(0, () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

describe("apiRoutes validation, approval guards & active-domain safety", () => {
  const userId = "507f1f77bcf86cd799439011";
  const caseId = "507f1f77bcf86cd799439022";
  const origJwtSecret = process.env.JWT_SECRET;
  const origNodeEnv = process.env.NODE_ENV;

  let apiRoutes;
  let token;

  beforeEach((t) => {
    process.env.JWT_SECRET = "api-test-secret";
    process.env.NODE_ENV = "test";
    token = jwt.sign({ id: userId }, process.env.JWT_SECRET);

    t.mock.method(User, "findById", () => ({
      select: async () => ({ _id: userId, name: "Tester", email: "tester@example.com" })
    }));

    apiRoutes = require("../routes/apiRoutes");
    apiRoutes._helpers.resetDomainOverride();
  });

  afterEach((t) => {
    t.mock.restoreAll();
    if (origJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = origJwtSecret;

    if (origNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = origNodeEnv;
  });

  it("validates POST /api/cases input sources and accepts valid payloads", async (t) => {
    t.mock.method(workflowModule, "runWorkflow", async () => ({
      recommendation: { primaryRecommendation: "Offer renewal", confidence: 88 },
      agentLogs: []
    }));

    const createdDocs = [];
    t.mock.method(Case, "create", async (doc) => {
      const saved = {
        ...doc,
        _id: caseId,
        async save() {
          return this;
        }
      };
      createdDocs.push(saved);
      return saved;
    });

    const { server, baseUrl } = await startTestServer(apiRoutes);
    try {
      const badRes = await fetch(`${baseUrl}/api/cases`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Empty", inputs: { meetingTranscript: "   " } })
      });
      assert.equal(badRes.status, 400);

      const okRes = await fetch(`${baseUrl}/api/cases`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Renewal Case",
          customerId: "CUST-1",
          inputs: { meetingTranscript: "Customer requested 10% discount." }
        })
      });
      assert.equal(okRes.status, 201);
      assert.equal(createdDocs.length, 1);
      await new Promise((resolve) => setImmediate(resolve));
      assert.equal(createdDocs[0].status, "Requires Approval");
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it("guards /api/approvals/:caseId/{approve,reject,modify} against invalid IDs and invalid states", async (t) => {
    let currentCase = {
      _id: caseId,
      userId,
      status: "Processing",
      recommendation: { primaryRecommendation: "Old", status: "Pending Approval" },
      async save() {
        return this;
      }
    };
    t.mock.method(Case, "findOne", async () => currentCase);

    const { server, baseUrl } = await startTestServer(apiRoutes);
    try {
      const invalidIdRes = await fetch(`${baseUrl}/api/approvals/not-an-id/approve`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      assert.equal(invalidIdRes.status, 400);

      // Cannot approve a case still in Processing
      const wrongStateRes = await fetch(`${baseUrl}/api/approvals/${caseId}/approve`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      assert.equal(wrongStateRes.status, 409);

      // Move case to Requires Approval -> modify requires non-empty text
      currentCase.status = "Requires Approval";
      const emptyModifyRes = await fetch(`${baseUrl}/api/approvals/${caseId}/modify`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ primaryRecommendation: "  " })
      });
      assert.equal(emptyModifyRes.status, 400);

      // Valid modify transitions to Completed
      const validModifyRes = await fetch(`${baseUrl}/api/approvals/${caseId}/modify`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ primaryRecommendation: "Approve 10% renewal credit" })
      });
      assert.equal(validModifyRes.status, 200);
      const body = await validModifyRes.json();
      assert.equal(body.status, "Completed");
      assert.equal(body.recommendation.status, "Modified");
      assert.equal(body.recommendation.primaryRecommendation, "Approve 10% renewal credit");
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it("validates domainId on POST /api/settings/active-domain and handles read-only FS gracefully", async (t) => {
    const { server, baseUrl } = await startTestServer(apiRoutes);
    try {
      const unknownRes = await fetch(`${baseUrl}/api/settings/active-domain`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ domainId: "nonexistent_domain" })
      });
      assert.equal(unknownRes.status, 400);

      t.mock.method(fs, "writeFileSync", () => {
        const err = new Error("Read-only file system");
        err.code = "EROFS";
        throw err;
      });

      const erofsRes = await fetch(`${baseUrl}/api/settings/active-domain`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ domainId: "it_triage" })
      });
      assert.equal(erofsRes.status, 200);
      const updated = await erofsRes.json();
      assert.equal(updated.activeDomain.id, "it_triage");
      assert.equal(updated.persisted, false);

      // GET reflects in-memory override without reading failed disk write
      const getRes = await fetch(`${baseUrl}/api/settings/active-domain`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      assert.equal(getRes.status, 200);
      const active = await getRes.json();
      assert.equal(active.id, "it_triage");
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
