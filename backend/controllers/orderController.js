const mongoose = require("mongoose");

const Order = require("../models/Order");

const ORDER_STATUSES = Order.ORDER_STATUSES || [
	"RECEIVED",
	"PROCESSING",
	"READY",
	"DELIVERED",
];

// Fallback prices allow quick order creation when UI does not send price per item.
const DEFAULT_GARMENT_PRICES = {
	shirt: 50,
	pants: 70,
	saree: 120,
	tshirt: 45,
	kurta: 90,
	coat: 150,
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getNormalizedStatus = (status) => String(status || "").trim().toUpperCase();

const getOrderIdentifierQuery = (identifier) => {
	if (mongoose.Types.ObjectId.isValid(identifier)) {
		return {
			$or: [{ _id: identifier }, { orderId: identifier }],
		};
	}

	return { orderId: identifier };
};

const getResolvedPrice = (garmentType, pricePerItem) => {
	if (pricePerItem !== undefined && pricePerItem !== null && pricePerItem !== "") {
		const numericPrice = Number(pricePerItem);

		if (Number.isNaN(numericPrice) || numericPrice < 0) {
			throw new Error("pricePerItem must be a valid non-negative number");
		}

		return Number(numericPrice.toFixed(2));
	}

	const defaultPrice = DEFAULT_GARMENT_PRICES[garmentType.toLowerCase()];

	if (defaultPrice === undefined) {
		throw new Error(
			`pricePerItem is required for garment type '${garmentType}'. Add it in request or default price map.`
		);
	}

	return defaultPrice;
};

const normalizeGarments = (garments) => {
	if (!Array.isArray(garments) || garments.length === 0) {
		throw new Error("At least one garment item is required");
	}

	return garments.map((item, index) => {
		const garmentType = String(item.garmentType || "").trim();
		const quantity = Number(item.quantity);

		if (!garmentType) {
			throw new Error(`garments[${index}].garmentType is required`);
		}

		if (Number.isNaN(quantity) || quantity <= 0 || !Number.isFinite(quantity)) {
			throw new Error(`garments[${index}].quantity must be a valid number greater than 0`);
		}

		const pricePerItem = getResolvedPrice(garmentType, item.pricePerItem);

		return {
			garmentType,
			quantity: Number(quantity.toFixed(2)),
			pricePerItem,
		};
	});
};

const createOrder = async (req, res) => {
	try {
		const { customerName, phoneNumber, garments } = req.body;

		if (!customerName || !phoneNumber) {
			return res
				.status(400)
				.json({ message: "customerName and phoneNumber are required" });
		}

		const normalizedGarments = normalizeGarments(garments);

		const order = await Order.create({
			customerName: String(customerName).trim(),
			phoneNumber: String(phoneNumber).trim(),
			garments: normalizedGarments,
		});

		return res.status(201).json({
			message: "Order created successfully",
			order,
		});
	} catch (error) {
		if (error.name === "ValidationError") {
			return res.status(400).json({ message: error.message });
		}

		if (error.message && error.message.includes("garments")) {
			return res.status(400).json({ message: error.message });
		}

		return res.status(500).json({ message: error.message });
	}
};

const getOrders = async (req, res) => {
	try {
		const { status, customerName, phoneNumber, search } = req.query;
		const andFilters = [];

		if (status) {
			const normalizedStatus = getNormalizedStatus(status);

			if (!ORDER_STATUSES.includes(normalizedStatus)) {
				return res.status(400).json({
					message: `Invalid status. Allowed values: ${ORDER_STATUSES.join(", ")}`,
				});
			}

			andFilters.push({ status: normalizedStatus });
		}

		if (customerName) {
			andFilters.push({
				customerName: {
					$regex: escapeRegex(String(customerName).trim()),
					$options: "i",
				},
			});
		}

		if (phoneNumber) {
			andFilters.push({
				phoneNumber: {
					$regex: escapeRegex(String(phoneNumber).trim()),
					$options: "i",
				},
			});
		}

		if (search) {
			const searchRegex = {
				$regex: escapeRegex(String(search).trim()),
				$options: "i",
			};

			andFilters.push({
				$or: [
					{ customerName: searchRegex },
					{ phoneNumber: searchRegex },
					{ "garments.garmentType": searchRegex },
				],
			});
		}

		const query = andFilters.length > 0 ? { $and: andFilters } : {};

		const orders = await Order.find(query).sort({ createdAt: -1 });

		return res.status(200).json({
			count: orders.length,
			orders,
		});
	} catch (error) {
		return res.status(500).json({ message: error.message });
	}
};

const getOrderById = async (req, res) => {
	try {
		const identifier = String(req.params.orderId || req.params.id || "").trim();

		if (!identifier) {
			return res.status(400).json({ message: "Order id is required" });
		}

		const order = await Order.findOne(getOrderIdentifierQuery(identifier));

		if (!order) {
			return res.status(404).json({ message: "Order not found" });
		}

		return res.status(200).json({ order });
	} catch (error) {
		return res.status(500).json({ message: error.message });
	}
};

const updateOrderStatus = async (req, res) => {
	try {
		const identifier = String(req.params.orderId || req.params.id || "").trim();
		const normalizedStatus = getNormalizedStatus(req.body.status);

		if (!identifier) {
			return res.status(400).json({ message: "Order id is required" });
		}

		if (!normalizedStatus) {
			return res.status(400).json({ message: "status is required" });
		}

		if (!ORDER_STATUSES.includes(normalizedStatus)) {
			return res.status(400).json({
				message: `Invalid status. Allowed values: ${ORDER_STATUSES.join(", ")}`,
			});
		}

		const order = await Order.findOneAndUpdate(
			getOrderIdentifierQuery(identifier),
			{ status: normalizedStatus },
			{ new: true, runValidators: true }
		);

		if (!order) {
			return res.status(404).json({ message: "Order not found" });
		}

		return res.status(200).json({
			message: "Order status updated successfully",
			order,
		});
	} catch (error) {
		return res.status(500).json({ message: error.message });
	}
};

module.exports = {
	createOrder,
	getOrders,
	getOrderById,
	updateOrderStatus,
};
