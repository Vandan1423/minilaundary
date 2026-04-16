import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { getApiErrorMessage, loginUser } from '../services/api'
import styles from './Login.module.css'

const isEmail = (value) => /\S+@\S+\.\S+/.test(value)

function Login() {
	const navigate = useNavigate()
	const location = useLocation()

	const [identifier, setIdentifier] = useState('')
	const [password, setPassword] = useState('')
	const [errorMessage, setErrorMessage] = useState('')
	const [isSubmitting, setIsSubmitting] = useState(false)

	const redirectPath = useMemo(() => {
		const fromPath = location.state?.from?.pathname

		if (fromPath && fromPath !== '/login') {
			return fromPath
		}

		return '/dashboard'
	}, [location.state])

	const handleSubmit = async (event) => {
		event.preventDefault()
		setErrorMessage('')

		const normalizedIdentifier = identifier.trim()

		if (!normalizedIdentifier || !password.trim()) {
			setErrorMessage('Phone/email and password are required.')
			return
		}

		const payload = isEmail(normalizedIdentifier)
			? { email: normalizedIdentifier.toLowerCase(), password }
			: { phoneNumber: normalizedIdentifier, password }

		try {
			setIsSubmitting(true)
			await loginUser(payload)
			navigate(redirectPath, { replace: true })
		} catch (error) {
			setErrorMessage(getApiErrorMessage(error, 'Unable to log in right now.'))
		} finally {
			setIsSubmitting(false)
		}
	}

	return (
		<main className={styles.page}>
			<section className={styles.card}>
				<p className={styles.badge}>MiniLaundry</p>
				<h1 className={styles.title}>Welcome back</h1>
				<p className={styles.subtitle}>Sign in to manage orders and track laundry progress.</p>

				<form className={styles.form} onSubmit={handleSubmit}>
					<label className={styles.label} htmlFor="identifier">
						Phone Number or Email
					</label>
					<input
						id="identifier"
						name="identifier"
						type="text"
						autoComplete="username"
						className={styles.input}
						placeholder="9876543210 or yourname@email.com"
						value={identifier}
						onChange={(event) => setIdentifier(event.target.value)}
						disabled={isSubmitting}
					/>

					<label className={styles.label} htmlFor="password">
						Password
					</label>
					<input
						id="password"
						name="password"
						type="password"
						autoComplete="current-password"
						className={styles.input}
						placeholder="Enter your password"
						value={password}
						onChange={(event) => setPassword(event.target.value)}
						disabled={isSubmitting}
					/>

					{errorMessage ? <p className={styles.error}>{errorMessage}</p> : null}

					<button type="submit" className={styles.submitButton} disabled={isSubmitting}>
						{isSubmitting ? 'Signing in...' : 'Sign In'}
					</button>
				</form>

				<p className={styles.hint}>
					No account yet?{' '}
					<Link to="/register" className={styles.inlineLink}>
						Create one
					</Link>
				</p>
			</section>
		</main>
	)
}

export default Login
