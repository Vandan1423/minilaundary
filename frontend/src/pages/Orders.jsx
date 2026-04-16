import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import OrderCard from '../components/OrderCard'
import StatusBadge from '../components/StatusBadge'
import {
	ORDER_STATUSES,
	getApiErrorMessage,
	getMyProfile,
	getOrders,
} from '../services/api'
import styles from './Orders.module.css'

const currencyFormatter = new Intl.NumberFormat('en-IN', {
	style: 'currency',
	currency: 'INR',
	maximumFractionDigits: 2,
})

const getOrderIdentifier = (order) => order?.orderId || order?._id || order?.id || ''

function Orders() {
	const [userName, setUserName] = useState('Staff')
	const [orders, setOrders] = useState([])
	const [ordersForStatusCounts, setOrdersForStatusCounts] = useState([])
	const [isLoading, setIsLoading] = useState(true)
	const [isRefreshing, setIsRefreshing] = useState(false)
	const [errorMessage, setErrorMessage] = useState('')
	const [searchInput, setSearchInput] = useState('')
	const [appliedSearch, setAppliedSearch] = useState('')
	const [selectedStatus, setSelectedStatus] = useState('')

	const fetchOrdersData = useCallback(
		async ({ status = selectedStatus, search = appliedSearch, silent = false } = {}) => {
			try {
				if (silent) {
					setIsRefreshing(true)
				} else {
					setIsLoading(true)
				}

				setErrorMessage('')
				const filteredOrdersPromise = getOrders({
					status: status || undefined,
					search: search || undefined,
				})
				const statusCountsOrdersPromise = status
					? getOrders({
							search: search || undefined,
						})
					: filteredOrdersPromise

				const [profileData, ordersData, statusCountsData] = await Promise.all([
					getMyProfile().catch(() => null),
					filteredOrdersPromise,
					statusCountsOrdersPromise,
				])

				const profileName = profileData?.user?.name?.trim()
				if (profileName) {
					setUserName(profileName)
				}

				setOrders(Array.isArray(ordersData?.orders) ? ordersData.orders : [])
				setOrdersForStatusCounts(
					Array.isArray(statusCountsData?.orders) ? statusCountsData.orders : [],
				)
			} catch (error) {
				setErrorMessage(
					getApiErrorMessage(error, 'Unable to load orders at the moment.'),
				)
			} finally {
				setIsLoading(false)
				setIsRefreshing(false)
			}
		},
		[appliedSearch, selectedStatus],
	)

	useEffect(() => {
		fetchOrdersData()
	}, [fetchOrdersData])

	const handleSearchSubmit = (event) => {
		event.preventDefault()
		const nextSearch = searchInput.trim()
		setAppliedSearch(nextSearch)
		fetchOrdersData({ search: nextSearch, status: selectedStatus, silent: true })
	}

	const handleStatusSelect = (status) => {
		setSelectedStatus(status)
		fetchOrdersData({ status, search: appliedSearch, silent: true })
	}

	const handleClearFilters = () => {
		setSearchInput('')
		setAppliedSearch('')
		setSelectedStatus('')
		fetchOrdersData({ status: '', search: '', silent: true })
	}

	const handleOrderStatusUpdated = (updatedOrder) => {
		if (!updatedOrder) {
			return
		}

		const updatedOrderId = getOrderIdentifier(updatedOrder)
		if (!updatedOrderId) {
			fetchOrdersData({ silent: true })
			return
		}

		const normalizedSelectedStatus = String(selectedStatus || '').toUpperCase()
		const normalizedUpdatedStatus = String(updatedOrder.status || '').toUpperCase()

		setOrdersForStatusCounts((previousOrders) =>
			previousOrders.map((existingOrder) => {
				const existingOrderId = getOrderIdentifier(existingOrder)
				if (existingOrderId !== updatedOrderId) {
					return existingOrder
				}

				return { ...existingOrder, ...updatedOrder }
			}),
		)

		setOrders((previousOrders) => {
			const nextOrders = previousOrders.map((existingOrder) => {
				const existingOrderId = getOrderIdentifier(existingOrder)
				if (existingOrderId !== updatedOrderId) {
					return existingOrder
				}

				return { ...existingOrder, ...updatedOrder }
			})

			if (normalizedSelectedStatus && normalizedUpdatedStatus !== normalizedSelectedStatus) {
				return nextOrders.filter(
					(order) => getOrderIdentifier(order) !== updatedOrderId,
				)
			}

			return nextOrders
		})
	}

	const hasActiveFilters = Boolean(appliedSearch || selectedStatus)

	const totalRevenue = useMemo(() => {
		return orders.reduce((sum, order) => sum + Number(order.totalBill || 0), 0)
	}, [orders])

	const statusCounts = useMemo(() => {
		const baseMap = ORDER_STATUSES.reduce((acc, status) => {
			acc[status] = 0
			return acc
		}, {})

		ordersForStatusCounts.forEach((order) => {
			const normalizedStatus = String(order?.status || '').trim().toUpperCase()
			if (Object.prototype.hasOwnProperty.call(baseMap, normalizedStatus)) {
				baseMap[normalizedStatus] += 1
			}
		})

		return baseMap
	}, [ordersForStatusCounts])

	return (
		<div className={styles.page}>
			<Navbar userName={userName} />

			<main className={styles.content}>
				<section className={styles.hero}>
					<div>
						<p className={styles.eyebrow}>Orders</p>
						<h1 className={styles.title}>Order Management</h1>
						<p className={styles.subtitle}>
							Search customers or garment types, filter by status, and update workflow in one place.
						</p>
					</div>

					<div className={styles.heroActions}>
						<button
							type="button"
							onClick={() => fetchOrdersData({ silent: true })}
							className={styles.ghostButton}
							disabled={isLoading || isRefreshing}
						>
							{isRefreshing ? 'Refreshing...' : 'Refresh'}
						</button>
						<Link to="/orders/new" className={styles.primaryLink}>
							Create Order
						</Link>
					</div>
				</section>

				<section className={styles.filterPanel}>
					<form className={styles.searchForm} onSubmit={handleSearchSubmit}>
						<input
							type="search"
							value={searchInput}
							onChange={(event) => setSearchInput(event.target.value)}
							className={styles.searchInput}
							placeholder="Search by customer name, phone, or garment type"
						/>
						<button type="submit" className={styles.searchButton}>
							Apply
						</button>
					</form>

					<div className={styles.statusFilterRow}>
						<button
							type="button"
							className={`${styles.statusButton} ${
								selectedStatus === '' ? styles.statusButtonActive : ''
							}`}
							onClick={() => handleStatusSelect('')}
						>
							<span className={styles.allLabel}>All</span>
							<span className={styles.statusCount}>{ordersForStatusCounts.length}</span>
						</button>

						{ORDER_STATUSES.map((status) => (
							<button
								type="button"
								key={status}
								className={`${styles.statusButton} ${
									selectedStatus === status ? styles.statusButtonActive : ''
								}`}
								onClick={() => handleStatusSelect(status)}
							>
								<StatusBadge
									status={status}
									className={styles.filterStatusBadge}
								/>
								<span className={styles.statusCount}>{statusCounts[status] || 0}</span>
							</button>
						))}
					</div>

					{hasActiveFilters ? (
						<button
							type="button"
							onClick={handleClearFilters}
							className={styles.clearButton}
						>
							Clear Filters
						</button>
					) : null}
				</section>

				<section className={styles.summaryGrid}>
					<article className={styles.summaryCard}>
						<p className={styles.summaryLabel}>Visible Orders</p>
						<p className={styles.summaryValue}>{orders.length}</p>
					</article>
					<article className={styles.summaryCard}>
						<p className={styles.summaryLabel}>Visible Revenue</p>
						<p className={styles.summaryValue}>
							{currencyFormatter.format(totalRevenue)}
						</p>
					</article>
				</section>

				{isLoading ? (
					<section className={styles.feedbackCard}>
						<p className={styles.feedbackText}>Loading orders...</p>
					</section>
				) : null}

				{!isLoading && errorMessage ? (
					<section className={styles.feedbackCard}>
						<p className={styles.feedbackError}>{errorMessage}</p>
						<button
							type="button"
							onClick={() => fetchOrdersData({ silent: true })}
							className={styles.retryButton}
						>
							Retry
						</button>
					</section>
				) : null}

				{!isLoading && !errorMessage && orders.length === 0 ? (
					<section className={styles.emptyState}>
						<p>No orders found for the selected filters.</p>
					</section>
				) : null}

				{!isLoading && !errorMessage && orders.length > 0 ? (
					<section className={styles.ordersGrid}>
						{orders.map((order) => (
							<OrderCard
								key={getOrderIdentifier(order)}
								order={order}
								onStatusUpdated={handleOrderStatusUpdated}
							/>
						))}
					</section>
				) : null}
			</main>
		</div>
	)
}

export default Orders
