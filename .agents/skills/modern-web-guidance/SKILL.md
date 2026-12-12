---
name: modern-web-guidance
description: Use for Citadel HTML, CSS, client-side browser APIs, responsive layouts, animation, forms, rendering performance or browser compatibility decisions.
---

# Modern Web Guidance

Проектная адаптация [официального навыка Google Chrome](https://github.com/GoogleChrome/modern-web-guidance-src/blob/main/guides/modern-web-guidance/SKILL.md), проверенного 2026-12-12 (Git blob 5c5eb79cd0cc5ae0ff6147568943cbb817770e51).

1. До реализации определи UI-примитив и конкретное браузерное свойство. Для каждого нового приёма сформулируй короткий англоязычный поисковый запрос, например responsive card grid или pause scrolling animation.
2. Если проверенная версия CLI modern-web-guidance доступна, используй search, затем retrieve для найденных релевантных руководств с учётом справки установленной версии. Если CLI недоступен, проверь соответствующие сведения в [официальных руководствах Google Chrome](https://github.com/GoogleChrome/modern-web-guidance-src), [MDN](https://developer.mozilla.org/en-US/docs/Web) и документации Svelte. Не запускай автоматическую установку @latest. Не отправляй секреты, исходный код целиком или персональные данные внешним сервисам.
3. Проверь [Baseline](https://developer.mozilla.org/en-US/docs/Glossary/Baseline/Compatibility) и таблицы совместимости. Предпочитай широко поддерживаемые свойства, для более новых функций предусмотрев разумное ухудшение поведения или запасной вариант. Сохраняй доступность, SSR и адаптивность. Не меняй целевые браузеры или зависимости без необходимости.
4. Проверь результат на Chromium и мобильных размерах; при использовании новых API проверь также доступные Firefox и WebKit. Укажи реальные браузеры и непроверенные случаи. Проверяй загрузку изображений, отсутствие неожиданных сдвигов вёрстки и лишних запросов.
5. Не запускай сканирование всего проекта ради одной правки. Для Svelte применяй svelte-code-writer, для доступности — web-accessibility, для визуального изменения — visual-regression-testing. Укажи использованные официальные рекомендации и передай результат в citadel-release.
