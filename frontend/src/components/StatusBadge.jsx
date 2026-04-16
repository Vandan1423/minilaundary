import styles from './StatusBadge.module.css'

const STATUS_LABELS = {
	RECEIVED: 'Received',
	PROCESSING: 'Processing',
	READY: 'Ready',
	DELIVERED: 'Delivered',
}

const STATUS_CLASS_MAP = {
	RECEIVED: 'received',
	PROCESSING: 'processing',
	READY: 'ready',
	DELIVERED: 'delivered',
}

const getNormalizedStatus = (status) =>
	String(status || '')
		.trim()
		.toUpperCase()

const formatFallbackLabel = (status) => {
	const cleaned = String(status || '').trim().replaceAll('_', ' ')

	if (!cleaned) {
		return 'Unknown'
	}

	return cleaned
		.toLowerCase()
		.split(' ')
		.filter(Boolean)
		.map((part) => part[0].toUpperCase() + part.slice(1))
		.join(' ')
}

function StatusBadge({ status, className = '', showDot = true }) {
	const normalizedStatus = getNormalizedStatus(status)
	const variantClassName = styles[STATUS_CLASS_MAP[normalizedStatus]] || styles.unknown
	const badgeClassName = [styles.badge, variantClassName, className].filter(Boolean).join(' ')
	const label = STATUS_LABELS[normalizedStatus] || formatFallbackLabel(status)

	return (
		<span className={badgeClassName}>
			{showDot ? <span className={styles.dot} aria-hidden="true" /> : null}
			<span>{label}</span>
		</span>
	)
}

export default StatusBadge
