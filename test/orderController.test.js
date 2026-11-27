const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const { FundsModel } = require("../model/FundsModel");
const { HoldingsModel } = require("../model/HoldingsModel");
const { OrdersModel } = require("../model/OrdersModel");
const User = require("../model/userModel");
const { placeOrder } = require("../Controllers/orderController");

const userId = "507f1f77bcf86cd799439011";

const createResponse = () => ({
  statusCode: 200,
  body: undefined,
  status(code) {
    this.statusCode = code;
    return this;
  },
  send(body) {
    this.body = body;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

const mockOrderModels = (t, { funds, holding }) => {
  const originals = {
    verify: jwt.verify,
    fundsFindOne: FundsModel.findOne,
    holdingsFindOne: HoldingsModel.findOne,
    holdingsDeleteOne: HoldingsModel.deleteOne,
    userFindByIdAndUpdate: User.findByIdAndUpdate,
    orderSave: OrdersModel.prototype.save,
    holdingSave: HoldingsModel.prototype.save,
  };
  const savedOrders = [];
  const savedHoldings = [];

  jwt.verify = () => ({ id: userId });
  FundsModel.findOne = async () => funds;
  HoldingsModel.findOne = async () => holding;
  HoldingsModel.deleteOne = async () => ({ deletedCount: 1 });
  User.findByIdAndUpdate = async () => ({ _id: userId });
  OrdersModel.prototype.save = async function () {
    savedOrders.push(this);
    return this;
  };
  HoldingsModel.prototype.save = async function () {
    savedHoldings.push(this);
    return this;
  };

  t.after(() => {
    jwt.verify = originals.verify;
    FundsModel.findOne = originals.fundsFindOne;
    HoldingsModel.findOne = originals.holdingsFindOne;
    HoldingsModel.deleteOne = originals.holdingsDeleteOne;
    User.findByIdAndUpdate = originals.userFindByIdAndUpdate;
    OrdersModel.prototype.save = originals.orderSave;
    HoldingsModel.prototype.save = originals.holdingSave;
  });

  return { savedOrders, savedHoldings };
};

test("buy uses the server quote instead of submitted prices", async (t) => {
  const funds = {
    availableCash: 2000,
    usedMargin: 0,
    save: async () => {},
  };
  const { savedOrders, savedHoldings } = mockOrderModels(t, {
    funds,
    holding: null,
  });
  const response = createResponse();

  await placeOrder(
    {
      cookies: { token: "test-token" },
      body: {
        name: " infy ",
        qty: 1,
        mode: "BUY",
        price: 0.01,
        stock: { price: 0.01, percent: "+999.99%" },
      },
    },
    response
  );

  assert.equal(response.statusCode, 200);
  assert.equal(savedOrders[0].price, 1555.45);
  assert.equal(savedHoldings[0].price, 1555.45);
  assert.equal(savedHoldings[0].day, "-1.60%");
  assert.ok(Math.abs(funds.availableCash - 444.55) < 0.000001);
  assert.equal(funds.usedMargin, 1555.45);
});

test("sell uses the server quote instead of submitted prices", async (t) => {
  const funds = {
    availableCash: 0,
    usedMargin: 2000,
    save: async () => {},
  };
  const holding = {
    _id: "holding-id",
    qty: 1,
    avg: 1000,
    save: async () => {},
  };
  const { savedOrders } = mockOrderModels(t, { funds, holding });
  const response = createResponse();

  await placeOrder(
    {
      cookies: { token: "test-token" },
      body: {
        name: "INFY",
        qty: 1,
        mode: "SELL",
        price: 1000000000,
      },
    },
    response
  );

  assert.equal(response.statusCode, 200);
  assert.equal(savedOrders[0].price, 1555.45);
  assert.equal(funds.availableCash, 1555.45);
  assert.ok(Math.abs(funds.usedMargin - 444.55) < 0.000001);
});

test("rejects unsupported symbols and invalid quantities", async (t) => {
  let balanceLookupCount = 0;
  const funds = {
    availableCash: 1000,
    usedMargin: 0,
    save: async () => {},
  };
  const { savedOrders } = mockOrderModels(t, {
    funds,
    holding: null,
  });
  FundsModel.findOne = async () => {
    balanceLookupCount += 1;
    return funds;
  };

  const unsupportedResponse = createResponse();
  await placeOrder(
    {
      cookies: { token: "test-token" },
      body: { name: "toString", qty: 1, mode: "BUY" },
    },
    unsupportedResponse
  );

  const invalidQuantityResponse = createResponse();
  await placeOrder(
    {
      cookies: { token: "test-token" },
      body: { name: "INFY", qty: -1, mode: "BUY" },
    },
    invalidQuantityResponse
  );

  assert.equal(unsupportedResponse.statusCode, 400);
  assert.equal(invalidQuantityResponse.statusCode, 400);
  assert.equal(balanceLookupCount, 0);
  assert.equal(savedOrders.length, 0);
});
