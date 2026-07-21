import Image from 'next/image'
import { ArticleSection } from '@/lib/articles'

type ArticleContentProps = {
  sections: ArticleSection[]
}

export default function ArticleContent({ sections }: ArticleContentProps) {
  return (
    <div className="prose prose-lg prose-gray max-w-none prose-headings:scroll-mt-24 prose-headings:text-gray-900 prose-p:text-gray-700 prose-p:leading-relaxed prose-li:text-gray-700 prose-a:text-primary-600 prose-a:font-medium prose-a:no-underline hover:prose-a:underline">
      {sections.map((section, index) => {
        if (section.type === 'image' && section.src) {
          const alt = section.alt || section.caption || ''
          return (
            <figure key={index} className="my-8 not-prose">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-gray-100">
                <Image
                  src={section.src}
                  alt={alt}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 768px"
                />
              </div>
              {(section.caption || section.alt) && (
                <figcaption className="mt-2 text-center text-sm text-gray-500">
                  {section.caption || section.alt}
                </figcaption>
              )}
            </figure>
          )
        }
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
