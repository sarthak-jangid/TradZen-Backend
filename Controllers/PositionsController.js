const { PositionsModel } = require("../model/PositionsModel");

module.exports.getPositionsByUser = async (req, res) => {
  try {
    const positions = await PositionsModel.find({ user: req.userId });
    return res.status(200).json(positions);
  } catch (error) {
    console.error("Error fetching user positions:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load positions" });
  }
};
