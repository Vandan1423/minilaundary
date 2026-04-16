const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");

const getAccessTokenConfig = () => ({
	secret: process.env.JWT_ACCESS_SECRET,
	expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
});

const getRefreshTokenConfig = () => ({
	secret: process.env.JWT_REFRESH_SECRET,
	expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
});

const getRefreshCookieName = () => process.env.REFRESH_TOKEN_COOKIE_NAME || "refreshToken";

const getRefreshTokenCookieOptions = () => {
	const isProduction = process.env.NODE_ENV === "production";
	const secure = process.env.COOKIE_SECURE
		? process.env.COOKIE_SECURE === "true"
		: isProduction;

	const configuredSameSite = (
		process.env.COOKIE_SAME_SITE || (secure ? "none" : "lax")
	).toLowerCase();
	const sameSiteValues = ["lax", "strict", "none"];
	const sameSite = sameSiteValues.includes(configuredSameSite)
		? configuredSameSite
		: "lax";

	const options = {
		httpOnly: true,
		secure,
		sameSite: sameSite === "none" && !secure ? "lax" : sameSite,
		path: "/api/auth",
	};

	if (process.env.COOKIE_DOMAIN) {
		options.domain = process.env.COOKIE_DOMAIN;
	}

	return options;
};

const ensureJwtConfig = () => {
	const { secret: accessSecret } = getAccessTokenConfig();
	const { secret: refreshSecret } = getRefreshTokenConfig();

	if (!accessSecret || !refreshSecret) {
		throw new Error("JWT_ACCESS_SECRET and JWT_REFRESH_SECRET are required");
	}
};

const sanitizeUser = (userDoc) => ({
	id: userDoc._id,
	name: userDoc.name,
	phoneNumber: userDoc.phoneNumber,
	email: userDoc.email,
	role: userDoc.role,
	createdAt: userDoc.createdAt,
	updatedAt: userDoc.updatedAt,
});

const createAccessToken = (user) => {
	const { secret, expiresIn } = getAccessTokenConfig();

	return jwt.sign(
		{
			sub: user._id.toString(),
			role: user.role,
			tokenType: "access",
		},
		secret,
		{ expiresIn }
	);
};

const createRefreshToken = (user) => {
	const { secret, expiresIn } = getRefreshTokenConfig();

	return jwt.sign(
		{
			sub: user._id.toString(),
			tokenType: "refresh",
		},
		secret,
		{ expiresIn }
	);
};

const saveRefreshTokenHash = async (userId, refreshToken) => {
	const refreshTokenHash = await bcrypt.hash(refreshToken, 10);
	await User.findByIdAndUpdate(userId, { refreshTokenHash });
};

const issueTokens = async (user) => {
	const accessToken = createAccessToken(user);
	const refreshToken = createRefreshToken(user);

	await saveRefreshTokenHash(user._id, refreshToken);

	return {
		accessToken,
		refreshToken,
		accessTokenExpiresIn: getAccessTokenConfig().expiresIn,
		refreshTokenExpiresIn: getRefreshTokenConfig().expiresIn,
	};
};

const setRefreshTokenCookie = (res, refreshToken) => {
	const cookieOptions = getRefreshTokenCookieOptions();
	const decodedRefreshToken = jwt.decode(refreshToken);

	if (decodedRefreshToken && decodedRefreshToken.exp) {
		cookieOptions.expires = new Date(decodedRefreshToken.exp * 1000);
	}

	res.cookie(getRefreshCookieName(), refreshToken, cookieOptions);
};

const clearRefreshTokenCookie = (res) => {
	res.clearCookie(getRefreshCookieName(), getRefreshTokenCookieOptions());
};

const getPublicTokenPayload = (tokens) => ({
	accessToken: tokens.accessToken,
	accessTokenExpiresIn: tokens.accessTokenExpiresIn,
});

const getRefreshTokenFromRequest = (req) => {
	const cookieName = getRefreshCookieName();

	if (req.cookies && typeof req.cookies[cookieName] === "string") {
		return req.cookies[cookieName].trim();
	}

	return null;
};

const registerUser = async (req, res) => {
	try {
		ensureJwtConfig();

		const { name, phoneNumber, email, password } = req.body;

		if (!name || !phoneNumber || !password) {
			return res.status(400).json({
				message: "name, phoneNumber and password are required",
			});
		}

		const existingUser = await User.findOne({
			$or: [
				{ phoneNumber: phoneNumber.trim() },
				...(email ? [{ email: email.toLowerCase().trim() }] : []),
			],
		});

		if (existingUser) {
			return res.status(409).json({
				message: "User already exists with this phone number or email",
			});
		}

		const user = await User.create({
			name,
			phoneNumber,
			email,
			password,
			role: "staff",
		});

		const tokens = await issueTokens(user);
		setRefreshTokenCookie(res, tokens.refreshToken);

		return res.status(201).json({
			message: "User registered successfully",
			user: sanitizeUser(user),
			tokens: getPublicTokenPayload(tokens),
		});
	} catch (error) {
		return res.status(500).json({ message: error.message });
	}
};

const loginUser = async (req, res) => {
	try {
		ensureJwtConfig();

		const { phoneNumber, email, password } = req.body;

		if ((!phoneNumber && !email) || !password) {
			return res.status(400).json({
				message: "Provide phoneNumber or email along with password",
			});
		}

		const query = phoneNumber
			? { phoneNumber: phoneNumber.trim() }
			: { email: email.toLowerCase().trim() };

		const user = await User.findOne(query).select("+password +refreshTokenHash");

		if (!user) {
			return res.status(401).json({ message: "Invalid credentials" });
		}

		const isPasswordValid = await user.matchPassword(password);

		if (!isPasswordValid) {
			return res.status(401).json({ message: "Invalid credentials" });
		}

		const tokens = await issueTokens(user);
		setRefreshTokenCookie(res, tokens.refreshToken);

		return res.status(200).json({
			message: "Login successful",
			user: sanitizeUser(user),
			tokens: getPublicTokenPayload(tokens),
		});
	} catch (error) {
		return res.status(500).json({ message: error.message });
	}
};

const refreshAccessToken = async (req, res) => {
	try {
		ensureJwtConfig();

		const providedRefreshToken = getRefreshTokenFromRequest(req);

		if (!providedRefreshToken) {
			return res.status(400).json({ message: "Refresh token cookie is required" });
		}

		const { secret: refreshSecret } = getRefreshTokenConfig();
		const decoded = jwt.verify(providedRefreshToken, refreshSecret);

		if (decoded.tokenType !== "refresh") {
			clearRefreshTokenCookie(res);
			return res.status(401).json({ message: "Invalid refresh token" });
		}

		const user = await User.findById(decoded.sub).select("+refreshTokenHash");

		if (!user || !user.refreshTokenHash) {
			clearRefreshTokenCookie(res);
			return res.status(401).json({ message: "Invalid refresh token" });
		}

		const isRefreshTokenMatch = await bcrypt.compare(
			providedRefreshToken,
			user.refreshTokenHash
		);

		if (!isRefreshTokenMatch) {
			clearRefreshTokenCookie(res);
			return res.status(401).json({ message: "Invalid refresh token" });
		}

		const tokens = await issueTokens(user);
		setRefreshTokenCookie(res, tokens.refreshToken);

		return res.status(200).json({
			message: "Token refreshed successfully",
			tokens: getPublicTokenPayload(tokens),
		});
	} catch (error) {
		if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
			clearRefreshTokenCookie(res);
			return res.status(401).json({ message: "Invalid or expired refresh token" });
		}

		return res.status(500).json({ message: error.message });
	}
};

const logoutUser = async (req, res) => {
	try {
		ensureJwtConfig();

		const providedRefreshToken = getRefreshTokenFromRequest(req);

		if (!providedRefreshToken) {
			clearRefreshTokenCookie(res);
			return res.status(400).json({ message: "Refresh token cookie is required" });
		}

		const { secret: refreshSecret } = getRefreshTokenConfig();
		const decoded = jwt.verify(providedRefreshToken, refreshSecret);

		if (decoded.tokenType !== "refresh") {
			clearRefreshTokenCookie(res);
			return res.status(401).json({ message: "Invalid refresh token" });
		}

		const user = await User.findById(decoded.sub).select("+refreshTokenHash");

		if (!user || !user.refreshTokenHash) {
			clearRefreshTokenCookie(res);
			return res.status(200).json({ message: "Logged out successfully" });
		}

		const isRefreshTokenMatch = await bcrypt.compare(
			providedRefreshToken,
			user.refreshTokenHash
		);

		if (!isRefreshTokenMatch) {
			clearRefreshTokenCookie(res);
			return res.status(401).json({ message: "Invalid refresh token" });
		}

		user.refreshTokenHash = null;
		await user.save();
		clearRefreshTokenCookie(res);

		return res.status(200).json({ message: "Logged out successfully" });
	} catch (error) {
		if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
			clearRefreshTokenCookie(res);
			return res.status(401).json({ message: "Invalid or expired refresh token" });
		}

		return res.status(500).json({ message: error.message });
	}
};

const getMyProfile = async (req, res) => {
	try {
		const user = await User.findById(req.user.id);

		if (!user) {
			return res.status(404).json({ message: "User not found" });
		}

		return res.status(200).json({ user: sanitizeUser(user) });
	} catch (error) {
		return res.status(500).json({ message: error.message });
	}
};

module.exports = {
	registerUser,
	loginUser,
	refreshAccessToken,
	logoutUser,
	getMyProfile,
};
