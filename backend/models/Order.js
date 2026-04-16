const mongoose = require("mongoose");

const ORDER_STATUSES = ["RECEIVED", "PROCESSING", "READY", "DELIVERED"];

const garmentSchema = new mongoose.Schema(
	{
		garmentType: {
			type: String,
			required: [true, "Garment type is required"],
			trim: true,
		},
		quantity: {
			type: Number,
			required: [true, "Quantity is required"],
			min: [1, "Quantity must be at least 1"],
		},
		pricePerItem: {
			type: Number,
			required: [true, "Price per item is required"],
			min: [0, "Price per item cannot be negative"],
		},
		lineTotal: {
			type: Number,
			min: [0, "Line total cannot be negative"],
			default: 0,
		},
	},
	{ _id: false }
);

const orderSchema = new mongoose.Schema(
	{
		orderId: {
			type: String,
			unique: true,
			index: true,
		},
		customerName: {
			type: String,
			required: [true, "Customer name is required"],
			trim: true,
			index: true,
		},
		phoneNumber: {
			type: String,
			required: [true, "Phone number is required"],
			trim: true,
			index: true,
			match: [/^[0-9+\-\s]{7,15}$/, "Please provide a valid phone number"],
		},
		garments: {
			type: [garmentSchema],
			required: [true, "At least one garment item is required"],
			validate: {
				validator: (items) => Array.isArray(items) && items.length > 0,
				message: "At least one garment item is required",
			},
		},
		status: {
			type: String,
			enum: ORDER_STATUSES,
			default: "RECEIVED",
			index: true,
		},
		totalBill: {
			type: Number,
			min: [0, "Total bill cannot be negative"],
			default: 0,
		},
	},
	{ timestamps: true }
);

orderSchema.pre("validate", function () {
	if (!this.orderId) {
		const randomPart = Math.floor(100000 + Math.random() * 900000);
		this.orderId = `ORD-${Date.now()}-${randomPart}`;
	}

	if (Array.isArray(this.garments) && this.garments.length > 0) {
		let total = 0;
		this.garments.forEach((item) => {
			const quantity = Number(item.quantity) || 0;
			const pricePerItem = Number(item.pricePerItem) || 0;
			item.lineTotal = Number((quantity * pricePerItem).toFixed(2));
			total += item.lineTotal;
		});
		this.totalBill = Number(total.toFixed(2));
	} else {
		this.totalBill = 0;
	}
});

const Order = mongoose.model("Order", orderSchema);

module.exports = Order;
module.exports.ORDER_STATUSES = ORDER_STATUSES;
