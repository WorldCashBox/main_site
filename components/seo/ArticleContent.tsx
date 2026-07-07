import { ArticleSection } from '@/lib/articles'

type ArticleContentProps = {
  sections: ArticleSection[]
}

export default function ArticleContent({ sections }: ArticleContentProps) {
  return (
    <div className="prose prose-lg prose-gray max-w-none prose-headings:scroll-mt-24 prose-headings:text-gray-900 prose-p:text-gray-700 prose-p:leading-relaxed prose-li:text-gray-700 prose-a:text-primary-600 prose-a:font-medium prose-a:no-underline hover:prose-a:underline">
      {sections.map((section, index) => {
        if (section.type === 'h2') {
          return (
            <h2 key={index} id={`section-${index}`}>
              {section.content as string}
            </h2>
          )
        }
        if (section.type === 'h3') {
          return (
            <h3 key={index} id={`section-${index}`}>
              {section.content as string}
            </h3>
          )
        }
        if (section.type === 'ul') {
          return (
            <ul key={index}>
              {(section.content as string[]).map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          )
        }
        return <p key={index}>{section.content as string}</p>
      })}
    </div>
  )
}
