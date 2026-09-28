#!/usr/bin/env python3
"""Generate manager report as Word document."""
from datetime import date
from pathlib import Path

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches, Pt, RGBColor
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

OUTPUT = Path(__file__).resolve().parent.parent / "docs" / "Отчет_WorldCashbox_SEO_2026.docx"


def set_cell_shading(cell, color_hex: str):
    shading = OxmlElement("w:shd")
    shading.set(qn("w:fill"), color_hex)
    cell._tc.get_or_add_tcPr().append(shading)


def add_table(doc, headers, rows, header_color="1F4E79"):
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.style = "Table Grid"
    hdr_cells = table.rows[0].cells
    for i, header in enumerate(headers):
        hdr_cells[i].text = header
        for p in hdr_cells[i].paragraphs:
            for run in p.runs:
                run.bold = True
                run.font.color.rgb = RGBColor(255, 255, 255)
                run.font.size = Pt(10)
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        set_cell_shading(hdr_cells[i], header_color)

    for r_idx, row in enumerate(rows):
        row_cells = table.rows[r_idx + 1].cells
        for c_idx, value in enumerate(row):
            row_cells[c_idx].text = str(value)
            for p in row_cells[c_idx].paragraphs:
                for run in p.runs:
                    run.font.size = Pt(10)
    doc.add_paragraph()


def add_bullet_list(doc, items):
    for item in items:
        p = doc.add_paragraph(item, style="List Bullet")
        for run in p.runs:
            run.font.size = Pt(11)


def main():
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    doc = Document()

    for section in doc.sections:
        section.top_margin = Inches(0.8)
        section.bottom_margin = Inches(0.8)
        section.left_margin = Inches(1.0)
        section.right_margin = Inches(0.8)

    title = doc.add_heading("Отчёт по проекту WorldCashbox", 0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER

    subtitle = doc.add_paragraph("SEO-оптимизация и миграция домена")
    subtitle.alignment = WD_ALIGN_PARAGRAPH.CENTER
    subtitle.runs[0].font.size = Pt(14)
    subtitle.runs[0].font.color.rgb = RGBColor(68, 68, 68)

    meta = doc.add_paragraph()
    meta.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = meta.add_run(
        f"Период: с переноса на GitHub (ноябрь 2025) — июль 2026  |  "
        f"Дата отчёта: {date.today().strftime('%d.%m.%Y')}\n"
        "Сайт: https://worldcashbox.ru  |  Репозиторий: github.com/WorldCashBox/main_site"
    )
    run.font.size = Pt(10)
    run.font.color.rgb = RGBColor(100, 100, 100)

    doc.add_paragraph()

    doc.add_heading("Исполнители", level=1)
    add_table(
        doc,
        ["Специалист", "Зона ответственности"],
        [
            (
                "Дмитрий",
                "Разработка сайта, перенос на GitHub, каталог, админ-панель, сервер и деплой, "
                "полный цикл SEO/GEO (P0–P3), миграция домена, аналитика, CI/CD, тестирование",
            ),
            ("Иван", "Настройка AI-ассистента, форма заявки"),
        ],
    )

    doc.add_heading("Краткое резюме", level=1)
    doc.add_paragraph(
        "С момента переноса проекта в GitHub выполнена разработка и сопровождение "
        "интернет-магазина, полный цикл SEO/GEO-оптимизации и миграция с домена "
        "worldcashboxvl.ru на worldcashbox.ru. До начала SEO-работ на сайте отсутствовали "
        "sitemap, robots, уникальные мета-теги, структурированные данные и контент для поисковиков."
    )
    doc.add_paragraph(
        "Сайт размещён в промышленной эксплуатации, подключены Яндекс.Метрика и Яндекс.Вебмастер, "
        "настроено автоматическое обновление при коммите в GitHub. Каталог из 1 575 товаров "
        "сохранён без потерь."
    )

    doc.add_heading("Хронология работ", level=1)
    add_table(
        doc,
        ["Дата", "Этап", "Исполнитель", "Результат"],
        [
            (
                "27.11.2025",
                "Перенос проекта на GitHub",
                "Дмитрий",
                "Создан репозиторий WorldCashBox/main_site, код в системе контроля версий",
            ),
            (
                "11.2025 — 03.2026",
                "Разработка и сопровождение сайта",
                "Дмитрий",
                "Next.js-приложение, каталог, админ-панель, интеграция с СБИС, "
                "развёртывание на сервере (nginx, PM2), домен worldcashboxvl.ru",
            ),
            (
                "11.2025 — 03.2026",
                "AI-ассистент и форма заявки",
                "Иван",
                "Компоненты BusinessAssistant, RequestForm, AssistantContext",
            ),
            (
                "22.06.2026",
                "SEO P0 + P1 — техническая основа",
                "Дмитрий",
                "robots, sitemap, meta/OG, JSON-LD, SSR карточек товаров, nginx-конфиг для нового домена",
            ),
            (
                "22.06.2026",
                "SEO P2 — контент и GEO",
                "Дмитрий",
                "FAQ, блог (5 статей), EntityProfile, таблица сравнения касс, DEPLOY_SEO.md",
            ),
            (
                "22.06.2026",
                "SEO P3 — индексация каталога",
                "Дмитрий",
                "SSR каталога, 5 новых статей (всего 10), карта, GEO-определения, memory/",
            ),
            (
                "03.07.2026",
                "Функциональное тестирование",
                "Дмитрий",
                "47 проверок: 43 пройдено, 2 ошибки (мобильное меню, каталог), 2 предупреждения",
            ),
            (
                "06.07.2026",
                "Промышленный деплой и миграция домена",
                "Дмитрий",
                "worldcashbox.ru в продакшене, 301 со старого домена, каталог сохранён",
            ),
            (
                "06.07.2026",
                "Яндекс.Метрика и Вебмастер",
                "Дмитрий",
                "Счётчик 110434585, подтверждение прав в Вебмастере, фикс мобильной шапки",
            ),
            (
                "06.07.2026",
                "CI/CD (GitHub Actions)",
                "Дмитрий",
                "Автодеплой при push в main, бэкап products.json, смена git-remote на сервере",
            ),
            (
                "06.07.2026",
                "Пост-деплойный аудит и SEO-доработки",
                "Дмитрий",
                "H1 и meta главной (Владивосток), SSR страницы /oborudovaniekatalog",
            ),
        ],
    )

    doc.add_heading("1. Переход на новый домен", level=1)
    doc.add_paragraph("Было: worldcashboxvl.ru — единственный рабочий домен, SEO не настроено.")
    doc.add_paragraph("Стало: worldcashbox.ru — основной канонический домен.")
    add_table(
        doc,
        ["Проверка", "Статус"],
        [
            ("worldcashbox.ru отвечает 200", "Выполнено"),
            ("worldcashboxvl.ru → 301 на новый домен", "Выполнено"),
            ("SSL-сертификат", "Выполнено"),
            ("Данные товаров (1 575 позиций)", "Сохранены"),
            ("Бэкап перед деплоем", "Создан"),
        ],
    )
    doc.add_paragraph(
        "Отдельной базы данных нет — товары и акции хранятся в JSON-файлах на сервере. "
        "При деплое каталог не перезаписывался."
    )

    doc.add_heading("2. SEO — техническая часть (P0 + P1)", level=1)
    doc.add_heading("Индексация", level=2)
    add_bullet_list(
        doc,
        [
            "robots.txt — разрешена индексация сайта, закрыты /admin/ и /api/",
            "sitemap.xml — автоматически включает страницы, товары и статьи блога",
            "Канонический URL https://worldcashbox.ru во всех meta-тегах",
            "Админка закрыта от индексации (noindex)",
        ],
    )
    doc.add_heading("Мета-теги и разметка", level=2)
    add_bullet_list(
        doc,
        [
            "Уникальные title / description для ~28 разделов сайта",
            "Open Graph и Twitter Cards",
            "JSON-LD: Organization + LocalBusiness, Product, FAQPage, Article",
        ],
    )
    doc.add_heading("Карточки товаров", level=2)
    doc.add_paragraph(
        "Страницы /products/[id] рендерятся на сервере (SSR) — контент доступен поисковикам без JavaScript."
    )

    doc.add_heading("3. SEO — контент и GEO (P2 + P3)", level=1)
    doc.add_heading("Видимый контент", level=2)
    add_bullet_list(
        doc,
        [
            "FAQ-блоки на главной, каталоге, услугах, контактах",
            "GEO-определения терминов (Онлайн-касса, ТСД, DataMobile и др.)",
            "Таблица сравнения касс (АТОЛ vs Эвотор vs POSCenter)",
            "Профиль компании на /about со ссылками на Яндекс.Карты и 2GIS",
        ],
    )
    doc.add_heading("Блог — 10 SEO-статей", level=2)
    add_table(
        doc,
        ["Тема", "Тип запроса"],
        [
            ("Как выбрать онлайн-кассу", "коммерческий"),
            ("Что такое ОФД", "информационный"),
            ("Маркировка «Честный знак»", "информационный"),
            ("DataMobile vs 1С", "сравнительный"),
            ("Автоматизация кафе", "коммерческий"),
            ("Фискальный накопитель", "информационный"),
            ("ЕГАИС для магазина", "нишевый"),
            ("Как выбрать ТСД", "коммерческий"),
            ("iiko для ресторана", "нишевый"),
            ("POS-терминал vs онлайн-касса", "сравнительный"),
        ],
    )
    doc.add_heading("SSR каталога", level=2)
    doc.add_paragraph(
        "Товары рендерятся в исходном HTML на главной, /catalog, 7 категориях и /oborudovaniekatalog."
    )
    doc.add_heading("Локальное SEO", level=2)
    add_bullet_list(
        doc,
        [
            "Яндекс.Карта на /contacts (ул. Толстого 32а, Владивосток)",
            "Привязка к Владивостоку в meta и H1",
            "H1 главной: «Кассовое оборудование и POS-системы»",
        ],
    )

    doc.add_heading("4. Инфраструктура и деплой", level=1)
    add_table(
        doc,
        ["Компонент", "Описание"],
        [
            ("Сервер", "Ubuntu 24.04, IP 45.11.92.217"),
            ("Веб-сервер", "nginx (прокси + SSL + редиректы)"),
            ("Приложение", "Next.js 14, PM2"),
            ("Git", "GitHub WorldCashBox/main_site"),
            ("CI/CD", "GitHub Actions — push в main → бэкап каталога → build → restart"),
            ("Документация", "DEPLOY_SEO.md, SEO_CHANGELOG.md"),
        ],
    )

    doc.add_heading("5. Аналитика и вебмастер", level=1)
    add_table(
        doc,
        ["Сервис", "Статус"],
        [
            ("Яндекс.Метрика (ID 110434585)", "Подключена"),
            ("Цели в коде", "lead_form, add_to_cart"),
            ("Яндекс.Вебмастер", "Подтверждён"),
            ("Google Search Console", "Не подключён"),
        ],
    )
    doc.add_heading("Следующие шаги в Вебмастере:", level=2)
    add_bullet_list(
        doc,
        [
            "Загрузить sitemap: https://worldcashbox.ru/sitemap.xml",
            "Указать главное зеркало: https://worldcashbox.ru",
            "Оформить переезд с worldcashboxvl.ru",
            "Создать цели в Метрике: lead_form и add_to_cart",
        ],
    )

    doc.add_heading("6. Тестирование", level=1)
    doc.add_paragraph("03.07.2026 — автоматический прогон 47 проверок:")
    add_bullet_list(
        doc,
        [
            "43 пройдено",
            "2 ошибки — мобильное меню и выпадающий каталог",
            "2 предупреждения — пустые товары в тестовой среде, админка без credentials",
        ],
    )

    doc.add_heading("7. Незавершённые работы", level=1)
    add_table(
        doc,
        ["Задача", "Приоритет"],
        [
            ("Завершить настройку Яндекс.Вебмастера (sitemap, переезд)", "Высокий"),
            ("Задеплоить последние SEO-правки (Hero, каталог)", "Высокий"),
            ("Исправить мобильное меню", "Средний"),
            ("Добавить актуальные акции в админке", "Средний"),
            ("Подключить Google Search Console", "Средний"),
        ],
    )

    doc.add_heading("8. Объём выполненных работ", level=1)
    add_table(
        doc,
        ["Метрика", "Значение"],
        [
            ("Коммитов по SEO/деплою", "5"),
            ("SEO-страниц с уникальными meta", "~28"),
            ("Статей в блоге", "10"),
            ("Товаров в каталоге", "1 575"),
            ("Страниц в sitemap", "50+"),
        ],
    )

    doc.add_heading("Итог", level=1)
    doc.add_paragraph("В отчётном периоде выполнено:")
    add_bullet_list(
        doc,
        [
            "Разработка и сопровождение интернет-магазина (Дмитрий)",
            "Настройка AI-ассистента и формы заявки (Иван)",
            "Полный цикл SEO-оптимизации P0–P3 (Дмитрий)",
            "Миграция домена worldcashbox.ru с редиректом 301 (Дмитрий)",
            "10 SEO-статей в блоге (Дмитрий)",
            "Подключение Яндекс.Метрики и Вебмастера (Дмитрий)",
            "Автоматический деплой через GitHub Actions (Дмитрий)",
        ],
    )
    doc.add_paragraph(
        "Сайт готов к продвижению в поиске. Следующий этап — настройка Вебмастера "
        "и мониторинг индексации."
    )

    doc.add_paragraph()
    footer = doc.add_paragraph(
        "Отчёт составлен на основе git-истории, документации проекта "
        "(SEO_CHANGELOG.md, DEPLOY_SEO.md) и рабочих сессий (июнь–июль 2026)."
    )
    footer.runs[0].font.size = Pt(9)
    footer.runs[0].font.italic = True
    footer.runs[0].font.color.rgb = RGBColor(120, 120, 120)

    doc.save(OUTPUT)
    print(OUTPUT)


if __name__ == "__main__":
    main()
