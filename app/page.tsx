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
import { getPageSeo, HOME_FAQ } from '@/lib/seo/pages'
import { getProductsServer } from '@/lib/products-server'

export const metadata = getPageSeo('home')!.metadata
export const dynamic = 'force-dynamic'

export default async function Home() {
  const products = await getProductsServer()
  return (
    <>
      <PageSeoExtras faq={HOME_FAQ} />
      <div className="min-h-screen flex flex-col">
        {/* Mobile order: Hero → Catalog → Advantages → Business → Gallery → rest
            Desktop order matches visual source order via md:order-* */}
        <div className="order-1 md:order-1">
          <Hero />
        </div>
        <div className="order-3 md:order-2">
          <HeroGallery />
        </div>
        <div className="order-4 md:order-3">
          <Advantages />
        </div>
        <div className="order-2 md:order-4">
          <ProductsCatalog initialProducts={products} />
        </div>
        <div className="order-5 md:order-5">
          <BusinessTypes />
        </div>
        <div className="order-6 md:order-6">
          <Services />
        </div>
        <div className="order-7 md:order-7">
          <TsPiotSection />
        </div>
        <div className="order-8 md:order-8">
          <News />
        </div>
        <div className="order-9 md:order-9">
          <Partners />
        </div>
        <div className="order-10 md:order-10">
          <BlogPreview />
        </div>
        <div className="order-11 md:order-11">
          <FaqSection items={HOME_FAQ} />
        </div>
      </div>
    </>
  )
}
