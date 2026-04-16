import axios from 'axios'

const API_BASE_URL =
	import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api'
const ACCESS_TOKEN_KEY = 'miniLaundryAccessToken'

let accessToken = localStorage.getItem(ACCESS_TOKEN_KEY) || null
let refreshPromise = null

export const ORDER_STATUSES = ['RECEIVED', 'PROCESSING', 'READY', 'DELIVERED']

const api = axios.create({
	baseURL: API_BASE_URL,
	withCredentials: true,
	headers: {
		'Content-Type': 'application/json',
	},
})

const cleanParams = (params = {}) =>
	Object.fromEntries(
		Object.entries(params).filter(
			([, value]) => value !== undefined && value !== null && value !== '',
		),
	)

export const setAccessToken = (token) => {
	accessToken = token || null

	if (accessToken) {
		localStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
		return
	}

	localStorage.removeItem(ACCESS_TOKEN_KEY)
}

export const getAccessToken = () => accessToken

export const clearAccessToken = () => {
	setAccessToken(null)
}

const refreshAccessToken = async () => {
	if (!refreshPromise) {
		refreshPromise = axios
			.post(
				`${API_BASE_URL}/auth/refresh`,
				{},
				{
					withCredentials: true,
				},
			)
			.then((response) => {
				const nextAccessToken = response.data?.tokens?.accessToken

				if (!nextAccessToken) {
					throw new Error('Refresh succeeded but no access token was returned')
				}

				setAccessToken(nextAccessToken)
				return nextAccessToken
			})
			.catch((error) => {
				clearAccessToken()
				throw error
			})
			.finally(() => {
				refreshPromise = null
			})
	}

	return refreshPromise
}

api.interceptors.request.use((config) => {
	if (accessToken) {
		config.headers = config.headers || {}
		config.headers.Authorization = `Bearer ${accessToken}`
	}

	return config
})

api.interceptors.response.use(
	(response) => response,
	async (error) => {
		const originalRequest = error.config || {}
		const status = error.response?.status
		const requestUrl = originalRequest.url || ''

		const isRefreshRequest = requestUrl.includes('/auth/refresh')
		const isLoginOrRegisterRequest =
			requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register')

		if (
			status === 401 &&
			accessToken &&
			!originalRequest._retry &&
			!isRefreshRequest &&
			!isLoginOrRegisterRequest
		) {
			originalRequest._retry = true

			try {
				const nextAccessToken = await refreshAccessToken()
				originalRequest.headers = originalRequest.headers || {}
				originalRequest.headers.Authorization = `Bearer ${nextAccessToken}`
				return api(originalRequest)
			} catch (refreshError) {
				return Promise.reject(refreshError)
			}
		}

		return Promise.reject(error)
	},
)

export const registerUser = async (payload) => {
	const response = await api.post('/auth/register', payload)
	const issuedAccessToken = response.data?.tokens?.accessToken

	if (issuedAccessToken) {
		setAccessToken(issuedAccessToken)
	}

	return response.data
}

export const loginUser = async (payload) => {
	const response = await api.post('/auth/login', payload)
	const issuedAccessToken = response.data?.tokens?.accessToken

	if (issuedAccessToken) {
		setAccessToken(issuedAccessToken)
	}

	return response.data
}

export const logoutUser = async () => {
	try {
		const response = await api.post('/auth/logout')
		return response.data
	} finally {
		clearAccessToken()
	}
}

export const getMyProfile = async () => {
	const response = await api.get('/auth/me')
	return response.data
}

export const refreshSession = async () => {
	const token = await refreshAccessToken()
	return { accessToken: token }
}

export const getDashboardSummary = async () => {
	const response = await api.get('/dashboard')
	return response.data
}

export const createOrder = async (payload) => {
	const response = await api.post('/orders', payload)
	return response.data
}

export const getOrders = async (filters = {}) => {
	const response = await api.get('/orders', {
		params: cleanParams(filters),
	})
	return response.data
}

export const getOrderById = async (orderId) => {
	const response = await api.get(`/orders/${orderId}`)
	return response.data
}

export const updateOrderStatus = async (orderId, status) => {
	const response = await api.patch(`/orders/${orderId}/status`, { status })
	return response.data
}

export const getApiErrorMessage = (
	error,
	fallbackMessage = 'Something went wrong. Please try again.',
) => error?.response?.data?.message || error?.message || fallbackMessage

export default api
