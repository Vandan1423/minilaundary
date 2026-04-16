import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import StatusBadge from '../components/StatusBadge'
import {
	ORDER_STATUSES,
	getApiErrorMessage,
	getDashboardSummary,
	getMyProfile,
} from '../services/api'
import { CreateOrderModal } from './CreateOrder'
import styles from './Home.module.css'

const currencyFormatter = new Intl.NumberFormat('en-IN', {
	style: 'currency',
	currency: 'INR',
	maximumFractionDigits: 2,
})

function Home() {
	const [userName, setUserName] = useState('Staff')
	const [summary, setSummary] = useState({
		totalOrders: 0,
		totalRevenue: 0,
		ordersPerStatus: {},
	})
	const [isLoading, setIsLoading] = useState(true)
	const [errorMessage, setErrorMessage] = useState('')
	const [isCreateOrderModalOpen, setIsCreateOrderModalOpen] = useState(false)

	const fetchHomeData = useCallback(async () => {
		try {
			setIsLoading(true)
			setErrorMessage('')

			const [profileData, summaryData] = await Promise.all([
				getMyProfile(),
				getDashboardSummary(),
			])

			const profileName = profileData?.user?.name?.trim()
			if (profileName) {
				setUserName(profileName)
			}

			setSummary({
				totalOrders: Number(summaryData?.totalOrders || 0),
				totalRevenue: Number(summaryData?.totalRevenue || 0),
				ordersPerStatus: summaryData?.ordersPerStatus || {},
			})
		} catch (error) {
			setErrorMessage(getApiErrorMessage(error, 'Unable to load home overview.'))
		} finally {
			setIsLoading(false)
		}
	}, [])

	useEffect(() => {
		fetchHomeData()
	}, [fetchHomeData])

	const openCreateOrderModal = () => {
		setIsCreateOrderModalOpen(true)
	}

	const closeCreateOrderModal = () => {
		setIsCreateOrderModalOpen(false)
	}

	const handleOrderCreated = () => {
		fetchHomeData()
	}

	const activeOrdersCount = useMemo(
		() =>
			ORDER_STATUSES.filter((status) => status !== 'DELIVERED').reduce(
				(total, status) => total + Number(summary.ordersPerStatus?.[status] || 0),
				0,
			),
		[summary.ordersPerStatus],
	)

	const quickStats = useMemo(
		() => [
			{ label: 'Total Orders', value: summary.totalOrders },
			{ label: 'Active Orders', value: activeOrdersCount },
			{ label: 'Revenue', value: currencyFormatter.format(summary.totalRevenue) },
		],
		[activeOrdersCount, summary.totalOrders, summary.totalRevenue],
	)

	return (
		<div className={styles.page}>
			<Navbar userName={userName} />
			<CreateOrderModal
				open={isCreateOrderModalOpen}
				onClose={closeCreateOrderModal}
				onCreated={handleOrderCreated}
			/>

			<main className={styles.content}>
				<section className={styles.hero}>
					<p className={styles.eyebrow}>Home</p>
					<h1 className={styles.title}>Welcome, {userName}</h1>
					<p className={styles.subtitle}>
						One minimalist workspace to track laundry progress and create orders faster.
					</p>

					<div className={styles.heroActions}>
						<Link to="/dashboard" className={styles.ghostAction}>
							Open Dashboard
						</Link>
						<Link to="/orders" className={styles.ghostAction}>
							View Orders
						</Link>
						<button
							type="button"
							className={styles.primaryAction}
							onClick={openCreateOrderModal}
						>
							Create Order
						</button>
					</div>
				</section>

				{isLoading ? (
					<section className={styles.feedbackCard}>
						<p className={styles.feedbackText}>Loading home insights...</p>
					</section>
				) : null}

				{!isLoading && errorMessage ? (
					<section className={styles.feedbackCard}>
						<p className={styles.feedbackError}>{errorMessage}</p>
						<button
							type="button"
							onClick={fetchHomeData}
							className={styles.retryButton}
						>
							Retry
						</button>
					</section>
				) : null}

				{!isLoading && !errorMessage ? (
					<>
						<section className={styles.statsGrid}>
							{quickStats.map((item) => (
								<article key={item.label} className={styles.statCard}>
									<p className={styles.statLabel}>{item.label}</p>
									<p className={styles.statValue}>{item.value}</p>
								</article>
							))}
						</section>

						<section className={styles.statusPanel}>
							<div className={styles.panelHeader}>
								<h2 className={styles.panelTitle}>Status At A Glance</h2>
								<p className={styles.panelSubtitle}>Current order counts by stage</p>
							</div>

							<ul className={styles.statusList}>
								{ORDER_STATUSES.map((status) => (
									<li className={styles.statusItem} key={status}>
										<StatusBadge status={status} />
										<span className={styles.statusCount}>
											{summary.ordersPerStatus?.[status] || 0}
										</span>
									</li>
								))}
							</ul>
						</section>
					</>
				) : null}
			</main>

			<button
				type="button"
				className={styles.floatingCreateButton}
				onClick={openCreateOrderModal}
				aria-label="Create a new order"
				title="Create Order"
			>
				+
			</button>
		</div>
	)
}

export default Home
