const express = require("express");

const {
	createOrder,
	getOrders,
	getOrderById,
	updateOrderStatus,
} = require("../controllers/orderController");
const { protect } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(protect);

router.route("/").post(createOrder).get(getOrders);
router.route("/:orderId").get(getOrderById);
router.patch("/:orderId/status", updateOrderStatus);

module.exports = router;
