import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { createOrder, getApiErrorMessage } from '../services/api'
import styles from './CreateOrder.module.css'

const createEmptyGarment = () => ({
	garmentType: '',
	quantity: '1',
	pricePerItem: '',
})

const getInitialFormState = () => ({
	customerName: '',
	phoneNumber: '',
	garments: [createEmptyGarment()],
})

const GARMENT_SUGGESTIONS = [
	'Shirt',
	'Pants',
	'Saree',
	'Tshirt',
	'Kurta',
	'Coat',
]

const normalizeOrderPayload = (formState) => {
	const customerName = formState.customerName.trim()
	const phoneNumber = formState.phoneNumber.trim()

	if (!customerName || !phoneNumber) {
		return { error: 'Customer name and phone number are required.' }
	}

	const garments = []

	for (let index = 0; index < formState.garments.length; index += 1) {
		const garment = formState.garments[index]
		const garmentType = String(garment.garmentType || '').trim()
		const quantity = Number(garment.quantity)
		const rawPrice = String(garment.pricePerItem || '').trim()

		if (!garmentType) {
			return { error: `Garment type is required for item ${index + 1}.` }
		}

		if (!Number.isFinite(quantity) || quantity <= 0) {
			return { error: `Quantity must be greater than 0 for item ${index + 1}.` }
		}

		const payloadItem = {
			garmentType,
			quantity,
		}

		if (rawPrice) {
			const pricePerItem = Number(rawPrice)

			if (!Number.isFinite(pricePerItem) || pricePerItem < 0) {
				return { error: `Price must be valid for item ${index + 1}.` }
			}

			payloadItem.pricePerItem = pricePerItem
		}

		garments.push(payloadItem)
	}

	if (garments.length === 0) {
		return { error: 'Add at least one garment item.' }
	}

	return {
		payload: {
			customerName,
			phoneNumber,
			garments,
		},
	}
}

function CreateOrderForm({ mode = 'page', onCreated, onCancel }) {
	const [formState, setFormState] = useState(getInitialFormState)
	const [isSubmitting, setIsSubmitting] = useState(false)
	const [errorMessage, setErrorMessage] = useState('')
	const [successMessage, setSuccessMessage] = useState('')
	const garmentDatalistId = useId()

	const handleFieldChange = (fieldName, value) => {
		setFormState((current) => ({
			...current,
			[fieldName]: value,
		}))
	}

	const handleGarmentChange = (index, fieldName, value) => {
		setFormState((current) => ({
			...current,
			garments: current.garments.map((garment, garmentIndex) => {
				if (garmentIndex !== index) {
					return garment
				}

				return {
					...garment,
					[fieldName]: value,
				}
			}),
		}))
	}

	const handleAddGarment = () => {
		setFormState((current) => ({
			...current,
			garments: [...current.garments, createEmptyGarment()],
		}))
	}

	const handleRemoveGarment = (index) => {
		setFormState((current) => {
			if (current.garments.length === 1) {
				return current
			}

			return {
				...current,
				garments: current.garments.filter((_, garmentIndex) => garmentIndex !== index),
			}
		})
	}

	const resetForm = () => {
		setFormState(getInitialFormState())
	}

	const handleSubmit = async (event) => {
		event.preventDefault()
		setErrorMessage('')
		setSuccessMessage('')

		const { payload, error } = normalizeOrderPayload(formState)

		if (error) {
			setErrorMessage(error)
			return
		}

		try {
			setIsSubmitting(true)
			const response = await createOrder(payload)
			const createdOrder = response?.order

			setSuccessMessage(
				createdOrder?.orderId
					? `Order ${createdOrder.orderId} created successfully.`
					: 'Order created successfully.',
			)
			resetForm()

			if (typeof onCreated === 'function') {
				onCreated(createdOrder)
			}
		} catch (errorObject) {
			setErrorMessage(
				getApiErrorMessage(errorObject, 'Unable to create order right now.'),
			)
		} finally {
			setIsSubmitting(false)
		}
	}

	return (
		<section className={mode === 'modal' ? styles.modalCard : styles.formCard}>
			<div className={styles.formHeader}>
				<p className={styles.badge}>Create Order</p>
				<h2 className={styles.formTitle}>New Laundry Order</h2>
				<p className={styles.formSubtitle}>
					Enter customer details and garment items to create an order instantly.
				</p>
			</div>

			<form className={styles.form} onSubmit={handleSubmit}>
				<div className={styles.fieldGridTwo}>
					<div className={styles.fieldGroup}>
						<label className={styles.label} htmlFor="customerName">
							Customer Name
						</label>
						<input
							id="customerName"
							type="text"
							className={styles.input}
							placeholder="Enter customer name"
							value={formState.customerName}
							onChange={(event) =>
								handleFieldChange('customerName', event.target.value)
							}
							disabled={isSubmitting}
						/>
					</div>

					<div className={styles.fieldGroup}>
						<label className={styles.label} htmlFor="phoneNumber">
							Phone Number
						</label>
						<input
							id="phoneNumber"
							type="tel"
							className={styles.input}
							placeholder="e.g. 9876543210"
							value={formState.phoneNumber}
							onChange={(event) =>
								handleFieldChange('phoneNumber', event.target.value)
							}
							disabled={isSubmitting}
						/>
					</div>
				</div>

				<section className={styles.garmentsSection}>
					<div className={styles.garmentsHeader}>
						<h3 className={styles.sectionTitle}>Garments</h3>
						<button
							type="button"
							onClick={handleAddGarment}
							className={styles.addRowButton}
							disabled={isSubmitting}
						>
							+ Add Item
						</button>
					</div>

					<datalist id={garmentDatalistId}>
						{GARMENT_SUGGESTIONS.map((suggestion) => (
							<option key={suggestion} value={suggestion} />
						))}
					</datalist>

					<div className={styles.garmentList}>
						{formState.garments.map((garment, index) => (
							<div key={`garment-${index}`} className={styles.garmentRow}>
								<div className={styles.garmentFieldWide}>
									<label className={styles.label} htmlFor={`garmentType-${index}`}>
										Type
									</label>
									<input
										id={`garmentType-${index}`}
										type="text"
										className={styles.input}
										list={garmentDatalistId}
										placeholder="Shirt, Saree, Kurta..."
										value={garment.garmentType}
										onChange={(event) =>
											handleGarmentChange(index, 'garmentType', event.target.value)
										}
										disabled={isSubmitting}
									/>
								</div>

								<div className={styles.garmentFieldCompact}>
									<label className={styles.label} htmlFor={`quantity-${index}`}>
										Qty
									</label>
									<input
										id={`quantity-${index}`}
										type="number"
										min="1"
										step="1"
										className={styles.input}
										value={garment.quantity}
										onChange={(event) =>
											handleGarmentChange(index, 'quantity', event.target.value)
										}
										disabled={isSubmitting}
									/>
								</div>

								<div className={styles.garmentFieldCompact}>
									<label className={styles.label} htmlFor={`price-${index}`}>
										Price (optional)
									</label>
									<input
										id={`price-${index}`}
										type="number"
										min="0"
										step="0.01"
										className={styles.input}
										placeholder="Auto"
										value={garment.pricePerItem}
										onChange={(event) =>
											handleGarmentChange(index, 'pricePerItem', event.target.value)
										}
										disabled={isSubmitting}
									/>
								</div>

								<button
									type="button"
									onClick={() => handleRemoveGarment(index)}
									className={styles.removeRowButton}
									disabled={isSubmitting || formState.garments.length === 1}
								>
									Remove
								</button>
							</div>
						))}
					</div>
				</section>

				{errorMessage ? <p className={styles.errorText}>{errorMessage}</p> : null}
				{successMessage ? <p className={styles.successText}>{successMessage}</p> : null}

				<div className={styles.formActions}>
					{mode === 'modal' ? (
						<button
							type="button"
							onClick={onCancel}
							className={styles.secondaryButton}
							disabled={isSubmitting}
						>
							Close
						</button>
					) : (
						<Link to="/orders" className={styles.secondaryLink}>
							Back to Orders
						</Link>
					)}

					<button type="submit" className={styles.submitButton} disabled={isSubmitting}>
						{isSubmitting ? 'Creating...' : 'Create Order'}
					</button>
				</div>
			</form>
		</section>
	)
}

export function CreateOrderModal({ open, onClose, onCreated }) {
	useEffect(() => {
		if (!open) {
			return undefined
		}

		const initialOverflow = document.body.style.overflow
		document.body.style.overflow = 'hidden'

		const handleEscape = (event) => {
			if (event.key === 'Escape' && typeof onClose === 'function') {
				onClose()
			}
		}

		window.addEventListener('keydown', handleEscape)

		return () => {
			document.body.style.overflow = initialOverflow
			window.removeEventListener('keydown', handleEscape)
		}
	}, [open, onClose])

	if (!open || typeof document === 'undefined') {
		return null
	}

	return createPortal(
		<div
			className={styles.modalBackdrop}
			onClick={onClose}
			role="presentation"
		>
			<div
				className={styles.modalShell}
				onClick={(event) => event.stopPropagation()}
				role="dialog"
				aria-modal="true"
				aria-label="Create order"
			>
				<button
					type="button"
					className={styles.closeModalButton}
					onClick={onClose}
					aria-label="Close create order modal"
				>
					x
				</button>
				<CreateOrderForm mode="modal" onCreated={onCreated} onCancel={onClose} />
			</div>
		</div>,
		document.body,
	)
}

function CreateOrder() {
	return (
		<div className={styles.page}>
			<Navbar />

			<main className={styles.content}>
				<section className={styles.hero}>
					<p className={styles.eyebrow}>Create Order</p>
					<h1 className={styles.pageTitle}>Add A New Laundry Order</h1>
					<p className={styles.pageSubtitle}>
						Use this form to register customer garments and start processing.
					</p>
				</section>

				<CreateOrderForm mode="page" />
			</main>
		</div>
	)
}

export default CreateOrder
