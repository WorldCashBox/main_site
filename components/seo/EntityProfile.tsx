import Link from 'next/link'
import { COMPANY, SAME_AS_LINKS } from '@/lib/site'

export default function EntityProfile() {
  return (
    <div className="space-y-4 text-gray-700 text-lg leading-relaxed">
      <p>
        <strong className="text-primary-600">WorldCashbox</strong> — интегратор кассового
        оборудования и POS-систем во Владивостоке. С 2014 года мы поставляем, настраиваем и
        обслуживаем онлайн-кассы, фискальные регистраторы, ТСД и программное обеспечение для
        розницы, общепита и складов Приморского края.
      </p>
      <p>
        Компания является официальным партнёром АТОЛ, Эвотор, POSCenter и DataMobile. Мы
        работаем в режиме одного окна: от подбора оборудования до регистрации кассы в ФНС,
        подключения ОФД и интеграции с учётной системой.
      </p>
      <div className="pt-2 border-t border-gray-100">
        <p className="text-base font-semibold text-gray-900 mb-2">Наши профили и контакты:</p>
        <ul className="space-y-1 text-base">
          <li>
            <span className="text-gray-500">Адрес: </span>
            г. {COMPANY.addressLocality}, {COMPANY.streetAddress}
          </li>
          <li>
            <span className="text-gray-500">Телефон: </span>
            <a href={`tel:${COMPANY.phoneTel}`} className="text-primary-600 hover:underline">
              {COMPANY.phone}
            </a>
          </li>
          <li>
            <span className="text-gray-500">Email: </span>
            <a href={`mailto:${COMPANY.email}`} className="text-primary-600 hover:underline">
              {COMPANY.email}
            </a>
          </li>
          {SAME_AS_LINKS.map((link) => (
            <li key={link.url}>
              <Link
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-600 hover:underline"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
