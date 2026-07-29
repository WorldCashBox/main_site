export default function CashRegisterComparison() {
  const brands = [
    {
      name: 'АТОЛ',
      values: {
        'Форм-фактор': 'Классические кассы, КСО, смарт-терминалы',
        'Интеграция с 1С': 'Широкая, через драйверы и облако',
        'Маркировка «Честный знак»': 'Поддерживается на большинстве моделей',
        'Лучше подходит для': 'Магазины, сети, кассы самообслуживания',
      },
    },
    {
      name: 'Эвотор',
      values: {
        'Форм-фактор': 'Компактные смарт-терминалы',
        'Интеграция с 1С': 'Через облачные приложения',
        'Маркировка «Честный знак»': 'Встроенная поддержка в экосистеме',
        'Лучше подходит для': 'Малый бизнес, кафе, мобильная торговля',
      },
    },
    {
      name: 'POSCenter',
      values: {
        'Форм-фактор': 'POS-моноблоки и терминалы',
        'Интеграция с 1С': 'Через Frontol и сторонние модули',
        'Маркировка «Честный знак»': 'Зависит от установленного ПО',
        'Лучше подходит для': 'Розница с готовым POS-комплектом',
      },
    },
  ] as const

  const criteria = [
    'Форм-фактор',
    'Интеграция с 1С',
    'Маркировка «Честный знак»',
    'Лучше подходит для',
  ] as const

  return (
    <section className="container mx-auto px-4 py-12" aria-labelledby="comparison-heading">
      <h2 id="comparison-heading" className="text-2xl md:text-3xl font-bold text-gray-900 mb-6 text-center">
        Сравнение онлайн-касс: АТОЛ, Эвотор и POSCenter
      </h2>

      {/* Mobile: stacked brand cards — no horizontal scroll */}
      <div className="md:hidden space-y-4">
        {brands.map((brand) => (
          <article
            key={brand.name}
            className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden"
          >
            <h3 className="bg-primary-50 px-4 py-3 text-lg font-semibold text-gray-900 border-b border-gray-200">
              {brand.name}
            </h3>
            <dl className="divide-y divide-gray-100">
              {criteria.map((item) => (
                <div key={item} className="px-4 py-3">
                  <dt className="text-sm font-medium text-gray-900 mb-1">{item}</dt>
                  <dd className="text-sm text-gray-700 leading-relaxed">{brand.values[item]}</dd>
                </div>
              ))}
            </dl>
          </article>
        ))}
      </div>

      {/* Desktop: comparison table */}
      <div className="hidden md:block overflow-x-auto bg-white rounded-2xl shadow-lg border border-gray-200">
        <table className="w-full text-left text-base">
          <thead>
            <tr className="bg-primary-50 border-b border-gray-200">
              <th className="px-4 py-3 font-semibold text-gray-900">Критерий</th>
              {brands.map((brand) => (
                <th key={brand.name} className="px-4 py-3 font-semibold text-gray-900">
                  {brand.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {criteria.map((item, index) => (
              <tr key={item} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                <td className="px-4 py-3 font-medium text-gray-900 border-t border-gray-100">
                  {item}
                </td>
                {brands.map((brand) => (
                  <td
                    key={brand.name}
                    className="px-4 py-3 text-gray-700 border-t border-gray-100"
                  >
                    {brand.values[item]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-sm text-gray-500 mt-4 text-center max-w-2xl mx-auto">
        WorldCashbox — официальный партнёр всех трёх брендов. Поможем подобрать модель под ваш формат
        торговли и настроим оборудование под ключ.
      </p>
    </section>
  )
}
