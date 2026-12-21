import Hero from '@/components/Hero'
import HeroGallery from '@/components/HeroGallery'
import ProductsCatalog from '@/components/ProductsCatalog'
import Services from '@/components/Services'
import BusinessTypes from '@/components/BusinessTypes'
import Advantages from '@/components/Advantages'
import Partners from '@/components/Partners'
import News from '@/components/News'
import TsPiotSection from '@/components/TsPiotSection'
import BlogPreview from '@/components/blog/BlogPreview'
import FaqSection from '@/components/seo/FaqSection'
import PageSeoExtras from '@/components/seo/PageSeoExtras'
import ReviewsBadges from '@/components/ReviewsBadges'
import HomeGeoBand from '@/components/HomeGeoBand'
import { HOME_FAQ } from '@/lib/seo/pages'
import type { HeroCopy } from '@/lib/cms-hero'
import type { PublicHeroModel } from '@/lib/cms-public'
import type { Category } from '@/lib/categories-types'

type Props = {
  products: Awaited<ReturnType<typeof import('@/lib/products-server').getProductsServer>>
  categories?: Category[]
  heroCopy?: HeroCopy | PublicHeroModel
}

export default function HomeContent({ products, categories, heroCopy }: Props) {
  return (
    <>
      <PageSeoExtras faq={HOME_FAQ} />
      <div className="min-h-screen flex flex-col">
        {/* Mobile order: Hero → Catalog → Advantages → Business → Gallery → rest */}
        <div className="order-1 md:order-1"><Hero copy={heroCopy} /></div>
        <div className="order-1 md:order-1"><HomeGeoBand /></div>
        <div className="order-3 md:order-2"><HeroGallery /></div>
        <div className="order-4 md:order-3"><Advantages /></div>
        <div className="order-2 md:order-4">
          <ProductsCatalog initialProducts={products} categories={categories} />
        </div>
        <div className="order-5 md:order-5"><ReviewsBadges /></div>
        <div className="order-6 md:order-6"><BusinessTypes /></div>
        <div className="order-7 md:order-7"><Services /></div>
        <div className="order-8 md:order-8"><TsPiotSection /></div>
        <div className="order-9 md:order-9"><News /></div>
        <div className="order-10 md:order-10"><Partners /></div>
        <div className="order-11 md:order-11"><BlogPreview /></div>
        <div className="order-12 md:order-12"><FaqSection items={HOME_FAQ} /></div>
      </div>
    </>
  )
}
