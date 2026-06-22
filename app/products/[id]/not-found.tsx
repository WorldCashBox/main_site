import Link from 'next/link'

export default function ProductNotFound() {
  return (
    <div className="min-h-screen pt-20 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">Товар не найден</h1>
        <p className="text-gray-600 mb-8">Товар с указанным ID не существует</p>
        <Link
          href="/catalog"
          className="inline-block bg-gradient-to-r from-primary-600 to-primary-500 text-white px-6 py-3 rounded-xl font-bold hover:shadow-xl transition"
        >
          Вернуться в каталог
        </Link>
      </div>
    </div>
  )
}
