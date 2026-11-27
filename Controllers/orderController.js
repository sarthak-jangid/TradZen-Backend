const { OrdersModel } = require("../model/OrdersModel");
const jwt = require("jsonwebtoken");
const { HoldingsModel } = require("../model/HoldingsModel");
const { FundsModel } = require("../model/FundsModel");
const User = require("../model/userModel");
const { getMarketQuote } = require("../util/marketQuotes");

const formatPercent = (value) => `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;

// GET /api/orders/:userId
module.exports.getOrdersByUser = async (req, res) => {
  try {
    // console.log("work b")
    const token = req.cookies.token; // or req.cookies.userToken, etc.
    if (!token) return res.status(401).json({ message: "Not authenticated" });

    const decoded = jwt.verify(token, process.env.TOKEN_KEY);
    const userId = decoded.id;

    const orders = await OrdersModel.find({ user: userId }).sort({ date: -1 });

    res.status(200).json(orders);
  } catch (err) {
    res.status(500).json({ error: "Internal Server Error" });
  }
};

module.exports.placeOrder = async (req, res) => {
  try {
    const token = req.cookies.token;

    if (!token) return res.status(401).send("Unauthorized: No token");

    const decoded = jwt.verify(token, process.env.TOKEN_KEY);
    const userId = decoded.id; // You signed token with user._id

    const { name: requestedName, qty: requestedQty, mode } = req.body || {};
    const name =
      typeof requestedName === "string" ? requestedName.trim().toUpperCase() : "";
    const qty = Number(requestedQty);

    if (!Number.isInteger(qty) || qty < 1 || qty > 100) {
      return res.status(400).send("Quantity must be a whole number between 1 and 100");
    }

    if (mode !== "BUY" && mode !== "SELL") {
      return res.status(400).send("Invalid order mode");
    }

    const quote = getMarketQuote(name);
    if (!quote) {
      return res.status(400).send("Unsupported stock symbol");
    }

    const price = quote.price;
    const newOrder = new OrdersModel({
      user: userId,
      name: name,
      qty: qty,
      price: price,
      mode: mode,
      date: new Date(),
    });

    if (mode === "BUY") {
      const totalBuyCost = qty * price;

      const fund = await FundsModel.findOne({ user: userId });

      if (!fund || fund.availableCash < totalBuyCost) {
        return res
          .status(400)
          .send("Insufficient funds to complete this order");
      }

      const holding = await HoldingsModel.findOne({ user: userId, name });

      if (holding) {
        const totalQty = holding.qty + qty;
        holding.avg =
          (holding.avg * holding.qty + price * qty) / totalQty;
        holding.qty = totalQty;
        holding.price = price;
        holding.net = formatPercent(((price - holding.avg) / holding.avg) * 100);
        holding.day = quote.day;
        await holding.save();
      } else {
        const newHolding = new HoldingsModel({
          user: userId,
          name: name,
          qty: qty,
          avg: price,
          price: price,
          net: formatPercent(0),
          day: quote.day,
        });
        await newHolding.save();

        await User.findByIdAndUpdate(userId, {
          $push: { holdings: newHolding._id },
        });
      }

      fund.availableCash -= totalBuyCost;
      fund.usedMargin += totalBuyCost;

      await fund.save();
      await newOrder.save();
      return res.send("order placed and holding added");
    }

    const existing = await HoldingsModel.findOne({ user: userId, name });

    if (!existing) {
      return res.status(400).send("Cannot sell stock that you don't hold");
    }

    if (existing.qty < qty) {
      return res
        .status(400)
        .send("Cannot sell more than the quantity you hold");
    }

    const fund = await FundsModel.findOne({ user: userId });
    if (!fund) {
      return res.status(404).send("Funds not found for user");
    }

    const totalSellValue = qty * price;

    existing.qty -= qty;
    existing.price = price;
    existing.day = quote.day;
    existing.net = formatPercent(((price - existing.avg) / existing.avg) * 100);

    fund.availableCash += totalSellValue;
    fund.usedMargin -= totalSellValue;
    if (fund.usedMargin < 0) fund.usedMargin = 0;

    await fund.save();

    if (existing.qty === 0) {
      await HoldingsModel.deleteOne({ _id: existing._id });

      await User.findByIdAndUpdate(userId, {
        $pull: { holdings: existing._id },
      });
    } else {
      await existing.save();
    }

    await newOrder.save();
    return res.send("Sell order placed and holding updated");
  } catch (err) {
    res
      .status(500)
      .send(err.message || "Error placing order or adding holding");
  }
};
