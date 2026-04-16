import StatusBadge from './StatusBadge'
import styles from './Dashboard.module.css'

const currencyFormatter = new Intl.NumberFormat('en-IN', {
	style: 'currency',
	currency: 'INR',
	maximumFractionDigits: 2,
})

const ORDER_STATUSES = ['RECEIVED', 'PROCESSING', 'READY', 'DELIVERED']

function DashboardSection({ summary, isLoading, errorMessage, onRetry }) {
	const ordersPerStatus = summary?.ordersPerStatus || {}
	const totalOrders = Number(summary?.totalOrders || 0)
	const totalRevenue = Number(summary?.totalRevenue || 0)
	const activeOrders = ORDER_STATUSES.filter((status) => status !== 'DELIVERED').reduce(
		(total, status) => total + Number(ordersPerStatus[status] || 0),
		0,
	)

	if (isLoading) {
		return (
			<section className={styles.wrapper}>
				<article className={styles.feedbackCard}>
					<p className={styles.feedbackText}>Loading secondary analytics...</p>
				</article>
			</section>
		)
	}

	if (errorMessage) {
		return (
			<section className={styles.wrapper}>
				<article className={styles.feedbackCard}>
					<p className={styles.feedbackError}>{errorMessage}</p>
					<button type="button" onClick={onRetry} className={styles.retryButton}>
						Retry
					</button>
				</article>
			</section>
		)
	}

	return (
		<section className={styles.wrapper}>
			<div className={styles.headerRow}>
				<h2 className={styles.heading}>Secondary Dashboard</h2>
				<p className={styles.subheading}>Analytics and status signals for quick checks</p>
			</div>

			<section className={styles.statsGrid}>
				<article className={styles.statCard}>
					<p className={styles.statLabel}>Total Orders</p>
					<p className={styles.statValue}>{totalOrders}</p>
				</article>

				<article className={styles.statCard}>
					<p className={styles.statLabel}>Active Orders</p>
					<p className={styles.statValue}>{activeOrders}</p>
				</article>

				<article className={styles.statCard}>
					<p className={styles.statLabel}>Total Revenue</p>
					<p className={styles.statValue}>{currencyFormatter.format(totalRevenue)}</p>
				</article>
			</section>

			<section className={styles.statusPanel}>
				<ul className={styles.statusList}>
					{ORDER_STATUSES.map((status) => (
						<li className={styles.statusItem} key={status}>
							<StatusBadge status={status} />
							<span className={styles.statusCount}>{ordersPerStatus[status] || 0}</span>
						</li>
					))}
				</ul>
			</section>
		</section>
	)
}

export default DashboardSection
