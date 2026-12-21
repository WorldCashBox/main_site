/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    // Specific product redirects first (before catch-all /tproduct and /catalog/:cat/tproduct).
    const specificProductRedirects = [
      {
        source: '/tproduct/1-419915743861-iikoserver',
        destination: '/products/x3598467',
        permanent: true,
      },
      {
        source:
          '/catalog/terminalsboradannykh/tproduct/194672991-375146520731-terminal-sbora-dannih-atol-smartslim-pol',
        destination: '/products/53689',
        permanent: true,
      },
      {
        source:
          '/catalog/fiscalnyeregistratory/tproduct/663526927-772025168211-fiskalnii-registrator-kkt-riteil-02f-rsu',
        destination: '/products/736405',
        permanent: true,
      },
    ]

    // Short / renamed category slugs → live catalog pages (Yandex REDIRECT_NOTSEARCHABLE).
    const categoryAliases = [
      {
        source: '/catalog/terminalsboradannykh',
        destination: '/catalog/tsd',
        permanent: true,
      },
      {
        source: '/catalog/terminalsboradannykh/:path*',
        destination: '/catalog/tsd',
        permanent: true,
      },
      { source: '/catalog/pos', destination: '/catalog/posoborudovaniye', permanent: true },
      {
        source: '/catalog/pos/:path*',
        destination: '/catalog/posoborudovaniye',
        permanent: true,
      },
      {
        source: '/catalog/skaner',
        destination: '/catalog/skaneryshtrikhkoda',
        permanent: true,
      },
      {
        source: '/catalog/skaner/:path*',
        destination: '/catalog/skaneryshtrikhkoda',
        permanent: true,
      },
      {
        source: '/catalog/cashier',
        destination: '/catalog/fiscalnyeregistratory',
        permanent: true,
      },
      {
        source: '/catalog/cashier/:path*',
        destination: '/catalog/fiscalnyeregistratory',
        permanent: true,
      },
      {
        source: '/catalog/materials',
        destination: '/catalog/raskhodnyematerialy',
        permanent: true,
      },
      {
        source: '/catalog/materials/:path*',
        destination: '/catalog/raskhodnyematerialy',
        permanent: true,
      },
      {
        source: '/catalog/printer',
        destination: '/catalog/printerchekov',
        permanent: true,
      },
      {
        source: '/catalog/printer/:path*',
        destination: '/catalog/printerchekov',
        permanent: true,
      },
      {
        source: '/catalog/cashdrawer',
        destination: '/catalog/denezhnyiyaschik',
        permanent: true,
      },
      {
        source: '/catalog/cashdrawer/:path*',
        destination: '/catalog/denezhnyiyaschik',
        permanent: true,
      },
      { source: '/catalog/evotor', destination: '/kassy-evotor', permanent: true },
      {
        source: '/catalog/evotor/:path*',
        destination: '/kassy-evotor',
        permanent: true,
      },
      {
        source: '/catalog/kassyevotor',
        destination: '/kassy-evotor',
        permanent: true,
      },
      {
        source: '/catalog/kassyevotor/:path*',
        destination: '/kassy-evotor',
        permanent: true,
      },
      {
        source: '/regions/:city/evotor',
        destination: '/kassy-evotor/:city',
        permanent: true,
      },
      {
        source: '/kassy-evotor/artyom',
        destination: '/kassy-evotor/artem',
        permanent: true,
      },
      {
        source: '/kassy-evotor/arsenev',
        destination: '/kassy-evotor/arsenyev',
        permanent: true,
      },
      {
        source: '/regions/artyom',
        destination: '/regions/artem',
        permanent: true,
      },
      {
        source: '/regions/artyom/:intent',
        destination: '/regions/artem/:intent',
        permanent: true,
      },
      { source: '/catalog/sigma', destination: '/catalog/onlainkassy', permanent: true },
      {
        source: '/catalog/sigma/:path*',
        destination: '/catalog/onlainkassy',
        permanent: true,
      },
      {
        source: '/catalog/knopochnyekassy',
        destination: '/catalog/onlainkassy',
        permanent: true,
      },
      {
        source: '/catalog/knopochnyekassy/:path*',
        destination: '/catalog/onlainkassy',
        permanent: true,
      },
    ]

    const liveCatalogCats =
      'onlainkassy|fiscalnyeregistratory|skaneryshtrikhkoda|printerchekov|printers-etiketok|posoborudovaniye|tsd|denezhnyiyaschik|raskhodnyematerialy|scales|banknote|acquiring|sistemyvyzovapersonala|rfid|skanery|pricecheckers|izmeneniya'

    // Catch-all legacy / Tilda crawl debt → catalog (no fuzzy SKU map).
    const catchAllLegacy = [
      {
        source: `/catalog/:cat(${liveCatalogCats})/tproduct/:path*`,
        destination: '/catalog/:cat',
        permanent: true,
      },
      {
        source: '/catalog/:cat/tproduct/:path*',
        destination: '/catalog',
        permanent: true,
      },
      { source: '/tproduct/:path*', destination: '/catalog', permanent: true },
      { source: '/shop', destination: '/catalog', permanent: true },
      { source: '/shop/:path*', destination: '/catalog', permanent: true },
      { source: '/tovar', destination: '/catalog', permanent: true },
      { source: '/tovar/:path*', destination: '/catalog', permanent: true },
      { source: '/product', destination: '/catalog', permanent: true },
      { source: '/product/:path*', destination: '/catalog', permanent: true },
      {
        source: '/product-category',
        destination: '/catalog',
        permanent: true,
      },
      {
        source: '/product-category/:path*',
        destination: '/catalog',
        permanent: true,
      },
      { source: '/online', destination: '/catalog', permanent: true },
      { source: '/online/:path*', destination: '/catalog', permanent: true },
      { source: '/tpost', destination: '/blog', permanent: true },
      { source: '/tpost/:path*', destination: '/blog', permanent: true },
      { source: '/service', destination: '/services', permanent: true },
      { source: '/service/:path*', destination: '/services', permanent: true },
      { source: '/kontakty', destination: '/contacts', permanent: true },
      { source: '/kontakty/', destination: '/contacts', permanent: true },
    ]

    // Old blog slugs (404) → nearest live article or /blog.
    const blogRedirects = [
      {
        source: '/blog/kak-vybrat-onlain-kassu',
        destination: '/blog/kak-vybrat-onlayn-kassu-dlya-magazina',
        permanent: true,
      },
      {
        source: '/blog/kak-vybrat-onlayn-kassu',
        destination: '/blog/kak-vybrat-onlayn-kassu-dlya-magazina',
        permanent: true,
      },
      {
        source: '/blog/markirovka-chestnyj-znak',
        destination: '/blog/oshibki-pri-prodazhe-markirovannyh-tovarov',
        permanent: true,
      },
      {
        source: '/blog/markirovka-chestnyy-znak',
        destination: '/blog/oshibki-pri-prodazhe-markirovannyh-tovarov',
        permanent: true,
      },
      {
        source: '/blog/chto-takoe-ofd',
        destination: '/blog/kak-podklyuchit-ofd-k-onlayn-kasse',
        permanent: true,
      },
      {
        source: '/blog/fiskalnyy-nakopitel',
        destination: '/blog/fiskalnyy-nakopitel-srok-zameny',
        permanent: true,
      },
      {
        source: '/blog/kak-vybrat-pos-terminal',
        destination: '/blog/smart-terminal-ili-klassicheskaya-kassa-chto-vybrat',
        permanent: true,
      },
      { source: '/blog/egais-oborudovanie', destination: '/blog', permanent: true },
      { source: '/blog/datamobile-1c', destination: '/blog', permanent: true },
      { source: '/blog/iiko-nastrojka', destination: '/blog', permanent: true },
    ]

    return [
      {
        source: '/favicon.ico',
        destination: '/favicon.png',
        permanent: true,
      },
      {
        source: '/avtomatizatsiya',
        destination: 'https://digital.worldcashbox.ru/services/bitrix24',
        permanent: true,
      },
      ...specificProductRedirects,
      ...categoryAliases,
      ...blogRedirects,
      ...catchAllLegacy,
    ]
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'worldcashbox.ru',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'hub.worldcashbox.ru',
        port: '',
        pathname: '/media/**',
      },
    ],
    domains: ['worldcashbox.ru', 'images.unsplash.com', 'hub.worldcashbox.ru'],
    unoptimized: false,
  },
}

module.exports = nextConfig
