const Order = require("../models/Order");

const ORDER_STATUSES = Order.ORDER_STATUSES || [
	"RECEIVED",
	"PROCESSING",
	"READY",
	"DELIVERED",
];

const getDashboardSummary = async (req, res) => {
	try {
		const [totalOrders, revenueResult, statusResult] = await Promise.all([
			Order.countDocuments(),
			Order.aggregate([
				{
					$group: {
						_id: null,
						totalRevenue: { $sum: "$totalBill" },
					},
				},
			]),
			Order.aggregate([
				{
					$group: {
						_id: "$status",
						count: { $sum: 1 },
					},
				},
			]),
		]);

		const ordersPerStatus = ORDER_STATUSES.reduce((acc, status) => {
			acc[status] = 0;
			return acc;
		}, {});

		statusResult.forEach((item) => {
			if (item && item._id) {
				ordersPerStatus[item._id] = item.count;
			}
		});

		const totalRevenue = Number(((revenueResult[0] && revenueResult[0].totalRevenue) || 0).toFixed(2));

		return res.status(200).json({
			totalOrders,
			totalRevenue,
			ordersPerStatus,
		});
	} catch (error) {
		return res.status(500).json({ message: error.message });
	}
};

module.exports = {
	getDashboardSummary,
};
