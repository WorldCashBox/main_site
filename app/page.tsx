import Hero from '@/components/Hero'
import HeroGallery from '@/components/HeroGallery'
import ProductsCatalog from '@/components/ProductsCatalog'
import Services from '@/components/Services'
import BusinessTypes from '@/components/BusinessTypes'
import Advantages from '@/components/Advantages'
import Partners from '@/components/Partners'
import News from '@/components/News'
import BlogPreview from '@/components/blog/BlogPreview'
import FaqSection from '@/components/seo/FaqSection'
import PageSeoExtras from '@/components/seo/PageSeoExtras'
import { getPageSeo, HOME_FAQ } from '@/lib/seo/pages'
import { getProductsServer } from '@/lib/products-server'

export const metadata = getPageSeo('home')!.metadata

export default async function Home() {
  const products = await getProductsServer()
  return (
    <>
      <PageSeoExtras faq={HOME_FAQ} />
      <div className="min-h-screen">
        <Hero />
        <HeroGallery />
        <Advantages />
        <ProductsCatalog initialProducts={products} />
        <BusinessTypes />
        <Services />
        <Partners />
        <News />
        <BlogPreview />
        <FaqSection items={HOME_FAQ} />
      </div>
    </>
  )
}
