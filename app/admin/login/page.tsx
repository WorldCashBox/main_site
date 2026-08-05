'use client'

import { useAuth } from '@/contexts/AuthContext'
import { motion } from 'framer-motion'
import { Lock, LogIn } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

function AdminLoginContent() {
	const { isAuthenticated, isLoading, officeLoginUrl } = useAuth()
	const router = useRouter()

	useEffect(() => {
		if (!isLoading && isAuthenticated) {
			router.replace('/admin')
		}
	}, [isAuthenticated, isLoading, router])

	return (
		<div className='min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-600 via-primary-700 to-primary-800 p-4'>
			<motion.div
				initial={{ opacity: 0, y: 20 }}
				animate={{ opacity: 1, y: 0 }}
				className='w-full max-w-md'
			>
				<div className='bg-white rounded-2xl shadow-2xl p-8'>
					<div className='text-center mb-8'>
						<motion.div
							initial={{ scale: 0 }}
							animate={{ scale: 1 }}
							transition={{ delay: 0.2, type: 'spring' }}
							className='inline-flex items-center justify-center w-16 h-16 bg-primary-600 rounded-full mb-4'
						>
							<Lock className='w-8 h-8 text-white' />
						</motion.div>
						<h1 className='text-3xl font-bold text-gray-900 mb-2'>
							Админ-панель
						</h1>
						<p className='text-gray-600'>Единый вход через Office</p>
					</div>

					<a
						href={officeLoginUrl}
						className='w-full bg-gradient-to-r from-primary-600 to-primary-500 text-white py-3 rounded-lg font-semibold hover:shadow-lg transition-all flex items-center justify-center space-x-2'
					>
						<LogIn className='w-5 h-5' />
						<span>Войти через Office</span>
					</a>
				</div>
			</motion.div>
		</div>
	)
}

export default function AdminLogin() {
	return <AdminLoginContent />
}
