const express = require("express");

const {
	registerUser,
	loginUser,
	refreshAccessToken,
	logoutUser,
	getMyProfile,
} = require("../controllers/authController");
const { protect } = require("../middlewares/authMiddleware");

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/refresh", refreshAccessToken);
router.post("/logout", logoutUser);
router.get("/me", protect, getMyProfile);

module.exports = router;
