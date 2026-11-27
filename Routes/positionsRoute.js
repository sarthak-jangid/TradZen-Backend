const express = require("express");
const verifyUser = require("../Middlewares/verifyUser");
const { getPositionsByUser } = require("../Controllers/PositionsController");

const router = express.Router();

router.get("/allPositions", verifyUser, getPositionsByUser);

module.exports = router;
