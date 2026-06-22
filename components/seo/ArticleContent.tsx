import { ArticleSection } from '@/lib/articles'

type ArticleContentProps = {
  sections: ArticleSection[]
}

export default function ArticleContent({ sections }: ArticleContentProps) {
  return (
    <div className="prose prose-lg max-w-none text-gray-700">
      {sections.map((section, index) => {
        if (section.type === 'h2') {
          return (
            <h2 key={index} className="text-2xl font-bold text-gray-900 mt-10 mb-4">
              {section.content as string}
            </h2>
          )
        }
        if (section.type === 'h3') {
          return (
            <h3 key={index} className="text-xl font-semibold text-gray-900 mt-6 mb-3">
              {section.content as string}
            </h3>
          )
        }
        if (section.type === 'ul') {
          return (
            <ul key={index} className="list-disc pl-6 space-y-2 my-4">
              {(section.content as string[]).map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          )
        }
        return (
          <p key={index} className="leading-relaxed mb-4">
            {section.content as string}
          </p>
        )
      })}
    </div>
  )
}
