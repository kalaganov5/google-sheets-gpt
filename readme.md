# LLMCoreGPT

Универсальный LLM-хелпер для Google Sheets (Library + Adapter).

## Как подключить в новую таблицу (Adapter)

1. Extensions → Apps Script (в нужной таблице)
2. Project Settings → Libraries → Add library
3. Вставьте Script ID библиотеки `1mgfSwiwrb2UQvJVAx6pppcrhxCSRYlsaHKOLoZZ1OPolr7GTe7N4LkNF`, выберите версию, Identifier: LLMCoreGPT
4. Вставьте `Adapter.js` (код адаптера) в проект таблицы
5. Запустите один раз функцию `LLM_install()` (из редактора Apps Script)
6. Перезагрузите таблицу (F5) → появится меню LLM → Set API key
7. Вставьте OpenAI API key, получаем здесь https://platform.openai.com/api-keys
8. Цены на модели https://developers.openai.com/api/docs/pricing, по умолчанию gpt-4.1-mini
9. Видео-инструкция: https://www.youtube.com/watch?v=4beghb8g6VE

## Формула

```
=LLM(prompt)
=LLM(prompt, systemPrompt)
=LLM(prompt, systemPrompt, model)
=LLM(prompt, systemPrompt, model, temperature)
=LLM(prompt, systemPrompt, model, temperature, maxOutputTokens)
```

## Примеры

```
=LLM(A2)
=LLM(A2, "You are helpful assistant.")
=LLM(A2, , "gpt-4.1-mini")
=LLM("Сделай 5 вариантов заголовка", "Ты — редактор.", "gpt-4.1-mini", 0.2, 300)
```

## Значения по умолчанию

Если параметры не переданы, используются defaults, заданные в библиотеке/настройках:

- model
- temperature
- maxOutputTokens
- cacheSeconds (если включено кеширование)

## Управление ключом

- Установить ключ: меню LLM → Set API key (или вызов `LLM_setApiKey()` из UI-обертки)
- Очистить ключ: меню LLM → Clear API key

## Важно про ограничения Google Sheets

- Кастомные функции (формулы) не могут показывать окна/диалоги.
- UI (prompt/alert) работает только при запуске из меню/кнопки/скрипта в контексте таблицы.
- Для доступа к внешним сервисам и сохранения настроек обычно требуется авторизация.

## Помощь

```
=LLM_HELP()
```