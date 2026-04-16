import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import DashboardSection from '../components/Dashboard'
import Navbar from '../components/Navbar'
import { CreateOrderModal } from './CreateOrder'
import {
	ORDER_STATUSES,
	getApiErrorMessage,
	getDashboardSummary,
	getMyProfile,
} from '../services/api'
import styles from './Dashboard.module.css'

const INITIAL_SUMMARY = {
	totalOrders: 0,
	totalRevenue: 0,
	ordersPerStatus: {},
}

function Dashboard() {
	const [summary, setSummary] = useState(INITIAL_SUMMARY)
	const [userName, setUserName] = useState('Staff')
	const [isLoading, setIsLoading] = useState(true)
	const [errorMessage, setErrorMessage] = useState('')
	const [isCreateOrderModalOpen, setIsCreateOrderModalOpen] = useState(false)

	const fetchDashboardData = useCallback(async () => {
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

			const serverStatusMap = summaryData?.ordersPerStatus || {}
			const normalizedStatusMap = ORDER_STATUSES.reduce((acc, status) => {
				acc[status] = Number(serverStatusMap[status] || 0)
				return acc
			}, {})

			setSummary({
				totalOrders: Number(summaryData?.totalOrders || 0),
				totalRevenue: Number(summaryData?.totalRevenue || 0),
				ordersPerStatus: normalizedStatusMap,
			})
		} catch (error) {
			setErrorMessage(
				getApiErrorMessage(error, 'Unable to load dashboard summary right now.'),
			)
		} finally {
			setIsLoading(false)
		}
	}, [])

	useEffect(() => {
		fetchDashboardData()
	}, [fetchDashboardData])

	const openCreateOrderModal = () => {
		setIsCreateOrderModalOpen(true)
	}

	const closeCreateOrderModal = () => {
		setIsCreateOrderModalOpen(false)
	}

	const handleOrderCreated = () => {
		fetchDashboardData()
	}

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
					<p className={styles.eyebrow}>Secondary Dashboard</p>
					<h1 className={styles.title}>Operational Insights</h1>
					<p className={styles.subtitle}>
						Use this page for deeper metrics while Home remains the primary workspace.
					</p>

					<div className={styles.heroActions}>
						<Link to="/home" className={styles.ghostAction}>
							Back To Home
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

				<DashboardSection
					summary={summary}
					isLoading={isLoading}
					errorMessage={errorMessage}
					onRetry={fetchDashboardData}
				/>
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

export default Dashboard
