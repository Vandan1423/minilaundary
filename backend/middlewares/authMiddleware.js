const jwt = require("jsonwebtoken");

const User = require("../models/User");

const protect = async (req, res, next) => {
	try {
		const authHeader = req.headers.authorization || "";

		if (!authHeader.startsWith("Bearer ")) {
			return res.status(401).json({ message: "Access token is required" });
		}

		const accessToken = authHeader.split(" ")[1];

		if (!process.env.JWT_ACCESS_SECRET) {
			return res
				.status(500)
				.json({ message: "JWT_ACCESS_SECRET is not configured" });
		}

		const decoded = jwt.verify(accessToken, process.env.JWT_ACCESS_SECRET);

		if (decoded.tokenType !== "access") {
			return res.status(401).json({ message: "Invalid access token" });
		}

		const user = await User.findById(decoded.sub);

		if (!user) {
			return res.status(401).json({ message: "User not found for this token" });
		}

		req.user = {
			id: user._id,
			name: user.name,
			phoneNumber: user.phoneNumber,
			email: user.email,
			role: user.role,
		};

		return next();
	} catch (error) {
		if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
			return res.status(401).json({ message: "Invalid or expired access token" });
		}

		return res.status(500).json({ message: error.message });
	}
};

const authorize = (...allowedRoles) => (req, res, next) => {
	if (!req.user) {
		return res.status(401).json({ message: "Unauthorized" });
	}

	if (!allowedRoles.includes(req.user.role)) {
		return res.status(403).json({ message: "Forbidden" });
	}

	return next();
};

module.exports = {
	protect,
	authorize,
};
