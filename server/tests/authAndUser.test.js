const { describe, it, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

const { getJwtSecret } = require("../config/jwt");
const { protect } = require("../middleware/authMiddleware");
const User = require("../models/User");

function createMockRes() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    }
  };
}

describe("JWT config, auth middleware & User pre-save hook", () => {
  const origJwtSecret = process.env.JWT_SECRET;
  const origNodeEnv = process.env.NODE_ENV;

  beforeEach(() => {
    process.env.JWT_SECRET = "conclude-unit-secret";
    process.env.NODE_ENV = "test";
  });

  afterEach((t) => {
    t.mock.restoreAll();
    if (origJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = origJwtSecret;

    if (origNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = origNodeEnv;
  });

  it("requires JWT_SECRET outside test mode", () => {
    delete process.env.JWT_SECRET;
    process.env.NODE_ENV = "production";

    assert.throws(() => getJwtSecret(), /JWT_SECRET environment variable is required/);

    process.env.NODE_ENV = "test";
    assert.equal(getJwtSecret(), "conclude-one-test-jwt-secret");
  });

  it("protect middleware rejects missing/bad tokens and attaches user on valid token", async (t) => {
    const resNoToken = createMockRes();
    await protect({ headers: {} }, resNoToken, () => {});
    assert.equal(resNoToken.statusCode, 401);

    const resBadToken = createMockRes();
    await protect({ headers: { authorization: "Bearer bad.jwt" } }, resBadToken, () => {});
    assert.equal(resBadToken.statusCode, 401);

    const fakeUser = { _id: "507f1f77bcf86cd799439011", name: "Alice", email: "alice@example.com" };
    t.mock.method(User, "findById", () => ({
      select: async () => fakeUser
    }));

    const token = jwt.sign({ id: fakeUser._id }, process.env.JWT_SECRET);
    const reqValid = { headers: { authorization: `Bearer ${token}` } };
    const resValid = createMockRes();
    let nextCalled = false;

    await protect(reqValid, resValid, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.deepEqual(reqValid.user, fakeUser);
  });

  it("User pre-save hook hashes modified passwords and skips unmodified passwords without error", async () => {
    const userDoc = new User({
      name: "Alice",
      email: "alice@example.com",
      password: "supersecretpassword"
    });

    await User._hashUserPasswordIfModified.call(userDoc);
    assert.notEqual(userDoc.password, "supersecretpassword");
    assert.match(userDoc.password, /^\$2[aby]\$/);

    const alreadyHashed = userDoc.password;
    userDoc.unmarkModified("password");
    await User._hashUserPasswordIfModified.call(userDoc);
    assert.equal(userDoc.password, alreadyHashed, "Should not re-hash unmodified password");
  });
});
