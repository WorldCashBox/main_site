export { SEO_CITIES, getSeoCity, type SeoCity } from '@/lib/seo/regions/cities'
export {
  SEO_INTENTS,
  getSeoIntent,
  INTENT_GROUPS,
  type SeoIntent,
} from '@/lib/seo/regions/intents'
export {
  buildRegionLanding,
  buildCityHub,
  buildRegionLandingMetadata,
  buildCityHubMetadata,
  getAllRegionStaticParams,
  getBuildRegionStaticParams,
  getAllCityStaticParams,
  getAllRegionPaths,
  getAllCityHubPaths,
  regionLandingPath,
  cityHubPath,
  countProgrammaticPages,
  type RegionLanding,
  type CityHub,
} from '@/lib/seo/regions/build-landing'
