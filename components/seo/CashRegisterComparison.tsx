export default function CashRegisterComparison() {
  const rows = [
    {
      criteria: 'Форм-фактор',
      atol: 'Классические кассы, КСО, смарт-терминалы',
      evotor: 'Компактные смарт-терминалы',
      poscenter: 'POS-моноблоки и терминалы',
    },
    {
      criteria: 'Интеграция с 1С',
      atol: 'Широкая, через драйверы и облако',
      evotor: 'Через облачные приложения',
      poscenter: 'Через Frontol и сторонние модули',
    },
    {
      criteria: 'Маркировка «Честный знак»',
      atol: 'Поддерживается на большинстве моделей',
      evotor: 'Встроенная поддержка в экосистеме',
      poscenter: 'Зависит от установленного ПО',
    },
    {
      criteria: 'Лучше подходит для',
      atol: 'Магазины, сети, кассы самообслуживания',
      evotor: 'Малый бизнес, кафе, мобильная торговля',
      poscenter: 'Розница с готовым POS-комплектом',
    },
  ]

  return (
    <section className="container mx-auto px-4 py-12" aria-labelledby="comparison-heading">
      <h2 id="comparison-heading" className="text-2xl md:text-3xl font-bold text-gray-900 mb-6 text-center">
        Сравнение онлайн-касс: АТОЛ, Эвотор и POSCenter
      </h2>
      <div className="overflow-x-auto bg-white rounded-2xl shadow-lg border border-gray-200">
        <table className="w-full min-w-[640px] text-left text-sm md:text-base">
          <thead>
            <tr className="bg-primary-50 border-b border-gray-200">
              <th className="px-4 py-3 font-semibold text-gray-900">Критерий</th>
              <th className="px-4 py-3 font-semibold text-gray-900">АТОЛ</th>
              <th className="px-4 py-3 font-semibold text-gray-900">Эвотор</th>
              <th className="px-4 py-3 font-semibold text-gray-900">POSCenter</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.criteria} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                <td className="px-4 py-3 font-medium text-gray-900 border-t border-gray-100">
                  {row.criteria}
                </td>
                <td className="px-4 py-3 text-gray-700 border-t border-gray-100">{row.atol}</td>
                <td className="px-4 py-3 text-gray-700 border-t border-gray-100">{row.evotor}</td>
                <td className="px-4 py-3 text-gray-700 border-t border-gray-100">{row.poscenter}</td>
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
