import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { getApiErrorMessage, logoutUser } from '../services/api'
import styles from './Navbar.module.css'

const getNavLinkClassName = ({ isActive }) =>
	isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink

function Navbar({ userName = 'Staff', onLogout }) {
	const navigate = useNavigate()
	const [isLoggingOut, setIsLoggingOut] = useState(false)
	const [errorMessage, setErrorMessage] = useState('')

	const handleLogout = async () => {
		setErrorMessage('')

		try {
			setIsLoggingOut(true)
			await logoutUser()

			if (typeof onLogout === 'function') {
				onLogout()
			}

			navigate('/login', { replace: true })
		} catch (error) {
			setErrorMessage(getApiErrorMessage(error, 'Unable to log out right now.'))
		} finally {
			setIsLoggingOut(false)
		}
	}

	return (
		<header className={styles.shell}>
			<div className={styles.brandBlock}>
				<p className={styles.brand}>MiniLaundry</p>
				<p className={styles.userName}>Hello, {userName}</p>
			</div>

			<nav className={styles.nav} aria-label="Primary">
				<NavLink to="/home" className={getNavLinkClassName}>
					Home
				</NavLink>
				<NavLink to="/orders" className={getNavLinkClassName}>
					Orders
				</NavLink>
				<NavLink to="/orders/new" className={getNavLinkClassName}>
					Create Order
				</NavLink>
				<NavLink to="/dashboard" className={getNavLinkClassName}>
					Dashboard
				</NavLink>
			</nav>

			<div className={styles.actions}>
				<button
					type="button"
					className={styles.logoutButton}
					onClick={handleLogout}
					disabled={isLoggingOut}
				>
					{isLoggingOut ? 'Logging out...' : 'Logout'}
				</button>
				{errorMessage ? <p className={styles.error}>{errorMessage}</p> : null}
			</div>
		</header>
	)
}

export default Navbar
