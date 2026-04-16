import { useEffect, useMemo, useState } from 'react'
import {
	ORDER_STATUSES,
	getApiErrorMessage,
	updateOrderStatus,
} from '../services/api'
import StatusBadge from './StatusBadge'
import styles from './OrderCard.module.css'

const currencyFormatter = new Intl.NumberFormat('en-IN', {
	style: 'currency',
	currency: 'INR',
	maximumFractionDigits: 2,
})

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
	dateStyle: 'medium',
	timeStyle: 'short',
})

const getNormalizedStatus = (status) => {
	const normalizedStatus = String(status || '').trim().toUpperCase()

	if (ORDER_STATUSES.includes(normalizedStatus)) {
		return normalizedStatus
	}

	return 'RECEIVED'
}

const getOrderIdentifier = (order) => {
	return order?.orderId || order?._id || order?.id || null
}

const formatGarmentLabel = (value) => {
	const cleaned = String(value || '').trim().replaceAll('_', ' ')

	if (!cleaned) {
		return 'Garment'
	}

	return cleaned
		.toLowerCase()
		.split(' ')
		.filter(Boolean)
		.map((part) => part[0].toUpperCase() + part.slice(1))
		.join(' ')
}

const formatOrderDate = (value) => {
	if (!value) {
		return '--'
	}

	const parsedDate = new Date(value)
	if (Number.isNaN(parsedDate.getTime())) {
		return '--'
	}

	return dateFormatter.format(parsedDate)
}

const getLineTotal = (garment) => {
	const explicitLineTotal = Number(garment?.lineTotal)
	if (!Number.isNaN(explicitLineTotal) && explicitLineTotal > 0) {
		return explicitLineTotal
	}

	const quantity = Number(garment?.quantity || 0)
	const pricePerItem = Number(garment?.pricePerItem || 0)
	return Number((quantity * pricePerItem).toFixed(2))
}

function OrderCard({
	order,
	className = '',
	showStatusActions = true,
	onStatusUpdated,
}) {
	const [selectedStatus, setSelectedStatus] = useState(
		getNormalizedStatus(order?.status),
	)
	const [currentStatus, setCurrentStatus] = useState(
		getNormalizedStatus(order?.status),
	)
	const [isUpdating, setIsUpdating] = useState(false)
	const [errorMessage, setErrorMessage] = useState('')

	useEffect(() => {
		const nextStatus = getNormalizedStatus(order?.status)
		setSelectedStatus(nextStatus)
		setCurrentStatus(nextStatus)
	}, [order?.status])

	const garments = useMemo(
		() => (Array.isArray(order?.garments) ? order.garments : []),
		[order?.garments],
	)
	const orderIdentifier = getOrderIdentifier(order)

	const isStatusUpdateDisabled =
		isUpdating ||
		!orderIdentifier ||
		!ORDER_STATUSES.includes(selectedStatus) ||
		selectedStatus === currentStatus

	const handleStatusUpdate = async () => {
		if (isStatusUpdateDisabled) {
			return
		}

		setErrorMessage('')

		try {
			setIsUpdating(true)
			const response = await updateOrderStatus(orderIdentifier, selectedStatus)
			const nextOrder = response?.order
			const nextStatus = getNormalizedStatus(nextOrder?.status || selectedStatus)

			setCurrentStatus(nextStatus)
			setSelectedStatus(nextStatus)

			if (typeof onStatusUpdated === 'function') {
				onStatusUpdated(nextOrder || { ...order, status: nextStatus })
			}
		} catch (error) {
			setErrorMessage(
				getApiErrorMessage(error, 'Unable to update order status right now.'),
			)
		} finally {
			setIsUpdating(false)
		}
	}

	if (!order) {
		return null
	}

	const cardClassName = [styles.card, className].filter(Boolean).join(' ')

	return (
		<article className={cardClassName}>
			<header className={styles.header}>
				<div className={styles.identityBlock}>
					<p className={styles.orderId}>{orderIdentifier || 'Order'}</p>
					<h3 className={styles.customerName}>
						{order.customerName || 'Unnamed Customer'}
					</h3>
					<p className={styles.phoneNumber}>{order.phoneNumber || '--'}</p>
				</div>

				<StatusBadge status={currentStatus} className={styles.statusBadge} />
			</header>

			<div className={styles.metaGrid}>
				<div>
					<p className={styles.metaLabel}>Placed On</p>
					<p className={styles.metaValue}>{formatOrderDate(order.createdAt)}</p>
				</div>
				<div>
					<p className={styles.metaLabel}>Items</p>
					<p className={styles.metaValue}>{garments.length}</p>
				</div>
			</div>

			<section className={styles.garmentsSection}>
				<div className={styles.sectionHeader}>
					<p className={styles.sectionTitle}>Garments</p>
				</div>

				{garments.length === 0 ? (
					<p className={styles.emptyState}>No garment items available.</p>
				) : (
					<ul className={styles.garmentList}>
						{garments.map((garment, index) => (
							<li
								key={`${garment.garmentType || 'item'}-${index}`}
								className={styles.garmentRow}
							>
								<div>
									<p className={styles.garmentType}>
										{formatGarmentLabel(garment.garmentType)}
									</p>
									<p className={styles.garmentMeta}>
										Qty {Number(garment.quantity || 0)} x{' '}
										{currencyFormatter.format(Number(garment.pricePerItem || 0))}
									</p>
								</div>
								<p className={styles.garmentTotal}>
									{currencyFormatter.format(getLineTotal(garment))}
								</p>
							</li>
						))}
					</ul>
				)}
			</section>

			<footer className={styles.footer}>
				<div className={styles.totalBlock}>
					<p className={styles.totalLabel}>Total Bill</p>
					<p className={styles.totalValue}>
						{currencyFormatter.format(Number(order.totalBill || 0))}
					</p>
				</div>

				{showStatusActions ? (
					<div className={styles.statusControls}>
						<label htmlFor={`status-${orderIdentifier}`} className={styles.selectLabel}>
							Update Status
						</label>
						<div className={styles.statusActions}>
							<select
								id={`status-${orderIdentifier}`}
								className={styles.select}
								value={selectedStatus}
								onChange={(event) => setSelectedStatus(event.target.value)}
								disabled={isUpdating}
							>
								{ORDER_STATUSES.map((statusOption) => (
									<option key={statusOption} value={statusOption}>
										{statusOption[0] + statusOption.slice(1).toLowerCase()}
									</option>
								))}
							</select>
							<button
								type="button"
								onClick={handleStatusUpdate}
								className={styles.updateButton}
								disabled={isStatusUpdateDisabled}
							>
								{isUpdating ? 'Updating...' : 'Apply'}
							</button>
						</div>
						{errorMessage ? <p className={styles.error}>{errorMessage}</p> : null}
					</div>
				) : null}
			</footer>
		</article>
	)
}

export default OrderCard
