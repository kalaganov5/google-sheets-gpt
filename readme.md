LLMCoreGPT — универсальный LLM-хелпер для Google Sheets (Library + Adapter).

КАК ПОДКЛЮЧИТЬ В НОВУЮ ТАБЛИЦУ (Adapter):
1) Extensions → Apps Script (в нужной таблице)
2) Project Settings → Libraries → Add library
3) Вставьте Script ID библиотеки `1mgfSwiwrb2UQvJVAx6pppcrhxCSRYlsaHKOLoZZ1OPolr7GTe7N4LkNF`, выберите версию, Identifier: LLMCoreGPT
4) Вставьте Adapter.gs (код адаптера) в проект таблицы
5) Запустите один раз функцию LLM_install() (из редактора Apps Script)
6) Перезагрузите таблицу (F5) → появится меню LLM → Set API key
7) Вставьте OpenAI API key

ФОРМУЛА:
=LLM(prompt)
=LLM(prompt, systemPrompt)
=LLM(prompt, systemPrompt, model)
=LLM(prompt, systemPrompt, model, temperature)
=LLM(prompt, systemPrompt, model, temperature, maxOutputTokens)

Примеры:
=LLM(A2)
=LLM(A2, "You are helpful assistant.")
=LLM(A2, , "gpt-4.1-mini")
=LLM("Сделай 5 вариантов заголовка", "Ты — редактор.", "gpt-4.1-mini", 0.2, 300)

ЗНАЧЕНИЯ ПО УМОЛЧАНИЮ:
Если параметры не переданы, используются defaults, заданные в библиотеке/настройках:
- model
- temperature
- maxOutputTokens
- cacheSeconds (если включено кеширование)

УПРАВЛЕНИЕ КЛЮЧОМ:
- Установить ключ: меню LLM → Set API key (или вызов LLM_setApiKey() из UI-обертки)
- Очистить ключ: меню LLM → Clear API key

ВАЖНО ПРО ОГРАНИЧЕНИЯ GOOGLE SHEETS:
- Кастомные функции (формулы) не могут показывать окна/диалоги.
- UI (prompt/alert) работает только при запуске из меню/кнопки/скрипта в контексте таблицы.
- Для доступа к внешним сервисам и сохранения настроек обычно требуется авторизация.

ПОМОЩЬ:
=LLM_HELP()