const { Signup, Login, Logout } = require("../Controllers/AuthController");
const cors = require("cors");
const { userVerification } = require("../Middlewares/AuthMiddleware");
const router = require("express").Router();
const corsOrigins = require("../util/corsOrigins");

router.use(
  cors({
    origin: corsOrigins,
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  })
);


router.post("/signup", Signup);
router.post("/login", Login);
router.get("/userVerification", userVerification);
router.get("/logout", Logout);

module.exports = router;
