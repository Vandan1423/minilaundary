import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { getApiErrorMessage, registerUser } from '../services/api'
import styles from './Register.module.css'

const isEmail = (value) => /\S+@\S+\.\S+/.test(value)

function Register() {
	const navigate = useNavigate()
	const location = useLocation()

	const [name, setName] = useState('')
	const [phoneNumber, setPhoneNumber] = useState('')
	const [email, setEmail] = useState('')
	const [password, setPassword] = useState('')
	const [confirmPassword, setConfirmPassword] = useState('')
	const [errorMessage, setErrorMessage] = useState('')
	const [isSubmitting, setIsSubmitting] = useState(false)

	const redirectPath = useMemo(() => {
		const fromPath = location.state?.from?.pathname

		if (fromPath && fromPath !== '/login' && fromPath !== '/register') {
			return fromPath
		}

		return '/dashboard'
	}, [location.state])

	const handleSubmit = async (event) => {
		event.preventDefault()
		setErrorMessage('')

		const normalizedName = name.trim()
		const normalizedPhoneNumber = phoneNumber.trim()
		const normalizedEmail = email.trim().toLowerCase()
		const normalizedPassword = password.trim()
		const normalizedConfirmPassword = confirmPassword.trim()

		if (!normalizedName || !normalizedPhoneNumber || !normalizedPassword) {
			setErrorMessage('Name, phone number, and password are required.')
			return
		}

		if (normalizedEmail && !isEmail(normalizedEmail)) {
			setErrorMessage('Please enter a valid email address.')
			return
		}

		if (normalizedPassword.length < 6) {
			setErrorMessage('Password must be at least 6 characters long.')
			return
		}

		if (normalizedPassword !== normalizedConfirmPassword) {
			setErrorMessage('Passwords do not match.')
			return
		}

		const payload = {
			name: normalizedName,
			phoneNumber: normalizedPhoneNumber,
			password: normalizedPassword,
		}

		if (normalizedEmail) {
			payload.email = normalizedEmail
		}

		try {
			setIsSubmitting(true)
			await registerUser(payload)
			navigate(redirectPath, { replace: true })
		} catch (error) {
			setErrorMessage(getApiErrorMessage(error, 'Unable to create account right now.'))
		} finally {
			setIsSubmitting(false)
		}
	}

	return (
		<main className={styles.page}>
			<section className={styles.card}>
				<p className={styles.badge}>MiniLaundry</p>
				<h1 className={styles.title}>Create your account</h1>
				<p className={styles.subtitle}>Register as staff and start managing orders instantly.</p>

				<form className={styles.form} onSubmit={handleSubmit}>
					<label className={styles.label} htmlFor="name">
						Full Name
					</label>
					<input
						id="name"
						name="name"
						type="text"
						autoComplete="name"
						className={styles.input}
						placeholder="Enter your full name"
						value={name}
						onChange={(event) => setName(event.target.value)}
						disabled={isSubmitting}
					/>

					<label className={styles.label} htmlFor="phoneNumber">
						Phone Number
					</label>
					<input
						id="phoneNumber"
						name="phoneNumber"
						type="tel"
						autoComplete="tel"
						className={styles.input}
						placeholder="9876543210"
						value={phoneNumber}
						onChange={(event) => setPhoneNumber(event.target.value)}
						disabled={isSubmitting}
					/>

					<label className={styles.label} htmlFor="email">
						Email (Optional)
					</label>
					<input
						id="email"
						name="email"
						type="email"
						autoComplete="email"
						className={styles.input}
						placeholder="you@example.com"
						value={email}
						onChange={(event) => setEmail(event.target.value)}
						disabled={isSubmitting}
					/>

					<label className={styles.label} htmlFor="password">
						Password
					</label>
					<input
						id="password"
						name="password"
						type="password"
						autoComplete="new-password"
						className={styles.input}
						placeholder="Minimum 6 characters"
						value={password}
						onChange={(event) => setPassword(event.target.value)}
						disabled={isSubmitting}
					/>

					<label className={styles.label} htmlFor="confirmPassword">
						Confirm Password
					</label>
					<input
						id="confirmPassword"
						name="confirmPassword"
						type="password"
						autoComplete="new-password"
						className={styles.input}
						placeholder="Re-enter your password"
						value={confirmPassword}
						onChange={(event) => setConfirmPassword(event.target.value)}
						disabled={isSubmitting}
					/>

					{errorMessage ? <p className={styles.error}>{errorMessage}</p> : null}

					<button type="submit" className={styles.submitButton} disabled={isSubmitting}>
						{isSubmitting ? 'Creating account...' : 'Create Account'}
					</button>
				</form>

				<p className={styles.hint}>
					Already have an account?{' '}
					<Link to="/login" className={styles.inlineLink}>
						Sign in
					</Link>
				</p>
			</section>
		</main>
	)
}

export default Register
