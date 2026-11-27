const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const jwt = require("jsonwebtoken");
const { PositionsModel } = require("../model/PositionsModel");
const positionsRoute = require("../Routes/positionsRoute");

const startTestServer = async (t) => {
  const app = express();
  app.use(require("cookie-parser")());
  app.use(positionsRoute);

  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));

  return `http://127.0.0.1:${server.address().port}`;
};

test("positions route rejects requests without authentication", async (t) => {
  const originalFind = PositionsModel.find;
  let findCalled = false;
  PositionsModel.find = async () => {
    findCalled = true;
    return [];
  };
  t.after(() => {
    PositionsModel.find = originalFind;
  });

  const baseUrl = await startTestServer(t);
  const response = await fetch(`${baseUrl}/allPositions`);

  assert.equal(response.status, 401);
  assert.equal(findCalled, false);
});

test("positions route queries only the authenticated user's positions", async (t) => {
  const userId = "507f1f77bcf86cd799439011";
  const tokenKey = "positions-route-test-key";
  const previousTokenKey = process.env.TOKEN_KEY;
  const originalFind = PositionsModel.find;
  let query;
  const positions = [{ user: userId, name: "TCS", qty: 1 }];

  process.env.TOKEN_KEY = tokenKey;
  PositionsModel.find = async (filter) => {
    query = filter;
    return positions;
  };

  t.after(() => {
    if (previousTokenKey === undefined) {
      delete process.env.TOKEN_KEY;
    } else {
      process.env.TOKEN_KEY = previousTokenKey;
    }
    PositionsModel.find = originalFind;
  });

  const baseUrl = await startTestServer(t);
  const token = jwt.sign({ id: userId }, tokenKey);
  const response = await fetch(`${baseUrl}/allPositions`, {
    headers: { Cookie: `token=${token}` },
  });

  assert.equal(response.status, 200);
  assert.deepEqual(query, { user: userId });
  assert.deepEqual(await response.json(), positions);
});
