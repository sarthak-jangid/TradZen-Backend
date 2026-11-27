const express = require("express");
const router = express.Router();
const verifyUser = require("../Middlewares/verifyUser");
const {
  getUserFunds,
  withdrawFunds,
} = require("../Controllers/FundsController");
const cors = require("cors");
const corsOrigins = require("../util/corsOrigins");

router.use(
  cors({
    origin: corsOrigins,
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  })
);

router.get("/my-funds", verifyUser, getUserFunds);
router.post("/withdraw", verifyUser, withdrawFunds);

module.exports = router;
