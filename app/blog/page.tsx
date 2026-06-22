import Link from 'next/link'
import { getArticlesServer } from '@/lib/articles-server'

export default async function BlogPage() {
  const articles = await getArticlesServer()

  return (
    <div className="min-h-screen pt-20 pb-20 bg-gradient-to-br from-white via-primary-50/30 to-primary-100/30">
      <section className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            Полезные материалы
          </h1>
          <p className="text-xl text-gray-600">
            Статьи о кассовом оборудовании, маркировке, ОФД и автоматизации бизнеса
          </p>
        </div>

        <div className="max-w-4xl mx-auto space-y-6">
          {articles.map((article) => (
            <article
              key={article.slug}
              className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8 hover:border-primary-200 transition"
            >
              <time
                dateTime={article.publishedAt}
                className="text-sm text-gray-500"
              >
                {new Date(article.publishedAt).toLocaleDateString('ru-RU', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </time>
              <h2 className="text-2xl font-bold text-gray-900 mt-2 mb-3">
                <Link
                  href={`/blog/${article.slug}`}
                  className="hover:text-primary-600 transition"
                >
                  {article.title}
                </Link>
              </h2>
              <p className="text-gray-600 mb-4">{article.description}</p>
              <Link
                href={`/blog/${article.slug}`}
                className="text-primary-600 font-semibold hover:underline"
              >
                Читать статью →
              </Link>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
