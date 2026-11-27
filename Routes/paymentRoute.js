// routes/paymentRoutes.js
require("dotenv").config();
const express = require("express");
const {
  createOrder,
  getRazorpayKey,
  updateFunds,
} = require("../Controllers/paymentController");
const router = express.Router();
const cors = require("cors");
const verifyUser = require("../Middlewares/verifyUser");
const corsOrigins = require("../util/corsOrigins");

router.use(
  cors({
    origin: corsOrigins,
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  })
);

router.post("/create-order", createOrder);
router.get("/get-razorpay-key", verifyUser, getRazorpayKey);

router.post("/update-funds", verifyUser, updateFunds);

module.exports = router;
