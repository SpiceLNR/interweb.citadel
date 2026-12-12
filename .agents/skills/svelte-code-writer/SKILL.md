---
name: svelte-code-writer
description: Use for Citadel Svelte 5 components, SvelteKit routes, reactive state, hydration, TypeScript and Svelte code review.
---

# Svelte Code Writer

Проектная адаптация [официального навыка Svelte](https://github.com/sveltejs/ai-tools/blob/main/plugins/claude/svelte/skills/svelte-code-writer/SKILL.md), проверенного 2026-12-12 (Git blob 491c425652184a6f37e7154ac73d0d5217dbb0ff).

1. Прочитай package.json, затронутый компонент, его потребителей и тесты. Используй установленную версию Svelte и SvelteKit. Сохраняй модель статической сборки и существующие соглашения.
2. При сомнении сверяй синтаксис и поведение с [Svelte](https://svelte.dev/docs/svelte/overview) и [SvelteKit](https://svelte.dev/docs/kit/introduction). Если проверенный CLI @sveltejs/mcp доступен, используй его команды list-sections и get-documentation, а для анализа компонента — svelte-autofixer с версией из package.json. Прежде чем запускать незнакомую версию CLI, проверь источник и зависимости. Не скачивай автоматически новые пакеты через npx.
3. Для состояния используй существующие соглашения Svelte 5. Проверяй зависимости derived/effect, очистку таймеров и наблюдателей, реактивность props и устойчивые ключи списков. Не обращайся к DOM или browser API при серверном рендеринге. Не заменяй компоненты и глобальные стили без необходимости.
4. Проанализируй рекомендации автофиксатора, если он доступен. Если CLI отсутствует, используй документацию и штатные pnpm check, pnpm lint, pnpm test. Не утверждай, что автофиксатор выполнялся, если это не так.
5. Для изменений маршрутов и интерактивности проверь pnpm build, hydration и Playwright, включая BASE_PATH и EN/RU/UK. Передай результат в citadel-release. Для новых визуальных решений используй modern-web-guidance, citadel-design-guardian и web-accessibility по необходимости.
