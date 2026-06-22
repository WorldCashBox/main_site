import Link from 'next/link'
import { getArticleBySlugServer } from '@/lib/articles-server'

type RelatedArticlesProps = {
  slugs: string[]
}

export default async function RelatedArticles({ slugs }: RelatedArticlesProps) {
  const articles = (
    await Promise.all(slugs.map((slug) => getArticleBySlugServer(slug)))
  ).filter((article): article is NonNullable<typeof article> => article !== null)

  if (articles.length === 0) return null

  return (
    <section className="container mx-auto px-4 py-12">
      <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Полезные материалы</h2>
        <ul className="space-y-4">
          {articles.map((article) => (
            <li key={article.slug}>
              <Link
                href={`/blog/${article.slug}`}
                className="group block rounded-xl border border-gray-100 p-4 hover:border-primary-200 hover:bg-primary-50/40 transition"
              >
                <span className="font-semibold text-gray-900 group-hover:text-primary-700 transition">
                  {article.title}
                </span>
                <p className="text-sm text-gray-600 mt-1">{article.description}</p>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-6">
          <Link href="/blog" className="text-primary-600 font-semibold hover:underline">
            Все статьи блога →
          </Link>
        </div>
      </div>
    </section>
  )
}
