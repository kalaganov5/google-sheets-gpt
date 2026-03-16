/**
 * LLMCoreGPT — Universal LLM library for Google Sheets (OpenAI Responses API).
 *
 * Public:
 *   - LLM(prompt, systemPrompt, model, temperature, maxOutputTokens)
 *   - LLM_setApiKey([apiKey])
 *   - LLM_clearApiKey()
 *   - LLM_setDefaults([model], [temperature], [maxOutputTokens], [cacheSeconds])
 *   - LLM_getDefaults()
 *
 * No menus/onOpen to avoid conflicts.
 */

// ===== LLMCoreGPT README (returned by LLM_HELP()) =====

const LLMCOREGPT_README = `
LLMCoreGPT — универсальный LLM-хелпер для Google Sheets (Library + Adapter).

КАК ПОДКЛЮЧИТЬ В НОВУЮ ТАБЛИЦУ (Adapter):
1) Extensions → Apps Script (в нужной таблице)
2) Project Settings → Libraries → Add library
3) Вставьте Script ID библиотеки LLMCoreGPT, выберите версию, Identifier: LLMCoreGPT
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

`;

function LLM_HELP() {
    return LLMCOREGPT_README.trim();
}


const LLM_PROPS = {
    API_KEY: "OPENAI_API_KEY",
    DEFAULT_MODEL: "LLM_DEFAULT_MODEL",
    DEFAULT_TEMPERATURE: "LLM_DEFAULT_TEMPERATURE",
    DEFAULT_MAX_TOKENS: "LLM_DEFAULT_MAX_OUTPUT_TOKENS",
    CACHE_SECONDS: "LLM_CACHE_SECONDS",
};

const LLM_LIMITS = {
    MAX_CELL_CHARS: 45000,
    MAX_BULK_CELLS: 15,
    DEFAULT_MODEL: "gpt-4.1-mini",
    DEFAULT_TEMPERATURE: 0.2,
    DEFAULT_MAX_TOKENS: 512,
    DEFAULT_CACHE_SECONDS: 21600, // 6 hours
};

function LLM(prompt, systemPrompt, model, temperature, maxOutputTokens) {
    try {
        if (Array.isArray(prompt)) {
            return llmHandle2D_(prompt, systemPrompt, model, temperature, maxOutputTokens);
        }

        const text = (prompt ?? "").toString();
        if (!text.trim()) return "";

        const opts = llmResolveOptions_(systemPrompt, model, temperature, maxOutputTokens);
        const out = llmCallWithCache_(text, opts);
        return llmTruncate_(out);
    } catch (e) {
        return "ERROR: " + (e && e.message ? e.message : String(e));
    }
}

function LLM_setApiKey(apiKey) {
    const props = PropertiesService.getDocumentProperties();

    if (apiKey && String(apiKey).trim()) {
        props.setProperty(LLM_PROPS.API_KEY, String(apiKey).trim());
        return "OK: API key saved to Document Properties";
    }

    const ui = SpreadsheetApp.getUi();
    const resp = ui.prompt(
        "OpenAI API Key",
        "Вставьте API key (сохранится в Document Properties текущей таблицы):",
        ui.ButtonSet.OK_CANCEL
    );

    if (resp.getSelectedButton() !== ui.Button.OK) return "CANCELLED";
    const key = (resp.getResponseText() || "").trim();
    if (!key) return "ERROR: empty key";

    props.setProperty(LLM_PROPS.API_KEY, key);
    return "OK: API key saved to Document Properties";
}

function LLM_clearApiKey() {
    PropertiesService.getDocumentProperties().deleteProperty(LLM_PROPS.API_KEY);
    return "OK: API key removed";
}

function LLM_setDefaults(model, temperature, maxOutputTokens, cacheSeconds) {
    const props = PropertiesService.getDocumentProperties();

    if (model !== undefined && model !== null && String(model).trim()) {
        props.setProperty(LLM_PROPS.DEFAULT_MODEL, String(model).trim());
    }
    if (temperature !== undefined && temperature !== null && String(temperature).trim() !== "") {
        props.setProperty(LLM_PROPS.DEFAULT_TEMPERATURE, String(temperature).trim());
    }
    if (maxOutputTokens !== undefined && maxOutputTokens !== null && String(maxOutputTokens).trim() !== "") {
        props.setProperty(LLM_PROPS.DEFAULT_MAX_TOKENS, String(maxOutputTokens).trim());
    }
    if (cacheSeconds !== undefined && cacheSeconds !== null && String(cacheSeconds).trim() !== "") {
        props.setProperty(LLM_PROPS.CACHE_SECONDS, String(cacheSeconds).trim());
    }

    return "OK: defaults updated";
}

function LLM_getDefaults() {
    const props = PropertiesService.getDocumentProperties();
    return {
        model: props.getProperty(LLM_PROPS.DEFAULT_MODEL) || LLM_LIMITS.DEFAULT_MODEL,
        temperature: parseFloat(props.getProperty(LLM_PROPS.DEFAULT_TEMPERATURE) || LLM_LIMITS.DEFAULT_TEMPERATURE),
        maxOutputTokens: parseInt(props.getProperty(LLM_PROPS.DEFAULT_MAX_TOKENS) || LLM_LIMITS.DEFAULT_MAX_TOKENS, 10),
        cacheSeconds: parseInt(props.getProperty(LLM_PROPS.CACHE_SECONDS) || LLM_LIMITS.DEFAULT_CACHE_SECONDS, 10),
    };
}

/* =========================
   Internal helpers
========================= */

function llmHandle2D_(arr2d, systemPrompt, model, temperature, maxOutputTokens) {
    const rows = arr2d.length;
    const cols = rows ? (arr2d[0] ? arr2d[0].length : 0) : 0;
    const cellsCount = rows * cols;

    if (cellsCount > LLM_LIMITS.MAX_BULK_CELLS) {
        return [["ERROR: range too large. Reduce range size."]];
    }

    const opts = llmResolveOptions_(systemPrompt, model, temperature, maxOutputTokens);
    const out = [];

    for (let r = 0; r < rows; r++) {
        const rowOut = [];
        for (let c = 0; c < cols; c++) {
            const text = (arr2d[r][c] ?? "").toString();
            if (!text.trim()) {
                rowOut.push("");
                continue;
            }
            const res = llmTruncate_(llmCallWithCache_(text, opts));
            rowOut.push(res);
        }
        out.push(rowOut);
    }
    return out;
}

function llmResolveOptions_(systemPrompt, model, temperature, maxOutputTokens) {
    const props = PropertiesService.getDocumentProperties();

    const resolvedModel =
        (model !== undefined && model !== null && String(model).trim() !== "")
            ? String(model).trim()
            : (props.getProperty(LLM_PROPS.DEFAULT_MODEL) || LLM_LIMITS.DEFAULT_MODEL);

    const resolvedTempRaw =
        (temperature !== undefined && temperature !== null && String(temperature).trim() !== "")
            ? temperature
            : (props.getProperty(LLM_PROPS.DEFAULT_TEMPERATURE) || LLM_LIMITS.DEFAULT_TEMPERATURE);

    const resolvedMaxTokensRaw =
        (maxOutputTokens !== undefined && maxOutputTokens !== null && String(maxOutputTokens).trim() !== "")
            ? maxOutputTokens
            : (props.getProperty(LLM_PROPS.DEFAULT_MAX_TOKENS) || LLM_LIMITS.DEFAULT_MAX_TOKENS);

    const cacheSeconds =
        parseInt(props.getProperty(LLM_PROPS.CACHE_SECONDS) || LLM_LIMITS.DEFAULT_CACHE_SECONDS, 10);

    const sys = (systemPrompt ?? "").toString().trim();

    return {
        model: resolvedModel,
        temperature: clampNumber_(parseFloat(resolvedTempRaw), 0, 2, LLM_LIMITS.DEFAULT_TEMPERATURE),
        maxOutputTokens: clampInt_(parseInt(resolvedMaxTokensRaw, 10), 1, 4096, LLM_LIMITS.DEFAULT_MAX_TOKENS),
        systemPrompt: sys,
        cacheSeconds: isNaN(cacheSeconds) ? LLM_LIMITS.DEFAULT_CACHE_SECONDS : cacheSeconds,
    };
}

function llmCallWithCache_(userPrompt, opts) {
    const key = llmCacheKey_(userPrompt, opts);
    const cache = CacheService.getDocumentCache();

    if (opts.cacheSeconds > 0) {
        const cached = cache.get(key);
        if (cached !== null && cached !== undefined) return cached;
    }

    const text = llmCallOpenAI_(userPrompt, opts);

    if (opts.cacheSeconds > 0) {
        cache.put(key, text, Math.min(opts.cacheSeconds, 21600));
    }
    return text;
}

function llmCallOpenAI_(userPrompt, opts) {
    const apiKey = (PropertiesService.getDocumentProperties().getProperty(LLM_PROPS.API_KEY) || "").trim();
    if (!apiKey) throw new Error("API key is not set. Run LLM_setApiKey() once.");

    const url = "https://api.openai.com/v1/responses";

    const input = [];
    if (opts.systemPrompt) input.push({ role: "system", content: opts.systemPrompt });
    input.push({ role: "user", content: userPrompt });

    const payload = {
        model: opts.model,
        input: input,
        temperature: opts.temperature,
        max_output_tokens: opts.maxOutputTokens,
    };

    const resp = UrlFetchApp.fetch(url, {
        method: "post",
        contentType: "application/json",
        headers: { Authorization: "Bearer " + apiKey },
        payload: JSON.stringify(payload),
        muteHttpExceptions: true,
    });

    const code = resp.getResponseCode();
    const body = resp.getContentText();

    let data;
    try {
        data = JSON.parse(body);
    } catch (_) {
        throw new Error(`OpenAI bad JSON (HTTP ${code}): ${body}`);
    }

    if (data && data.error) {
        const msg = data.error.message || JSON.stringify(data.error);
        throw new Error(`OpenAI error (HTTP ${code}): ${msg}`);
    }

    const extracted = extractResponseText_(data);
    return extracted || "";
}

function extractResponseText_(data) {
    if (!data) return "";

    if (typeof data.output_text === "string") return data.output_text;

    const out = data.output;
    if (!Array.isArray(out)) return "";

    const parts = [];
    for (const item of out) {
        const content = item && item.content;
        if (!Array.isArray(content)) continue;

        for (const c of content) {
            if (!c) continue;
            if (c.type === "output_text" && typeof c.text === "string") parts.push(c.text);
            else if (typeof c.text === "string") parts.push(c.text);
            else if (typeof c.content === "string") parts.push(c.content);
        }
    }

    return parts.join("\n").trim();
}

function llmCacheKey_(prompt, opts) {
    const raw = JSON.stringify({
        m: opts.model,
        t: opts.temperature,
        max: opts.maxOutputTokens,
        s: opts.systemPrompt || "",
        p: prompt,
    });
    const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, raw, Utilities.Charset.UTF_8);
    return "LLM_" + bytes.map(b => (b + 256).toString(16).slice(-2)).join("");
}

function llmTruncate_(s) {
    const text = (s ?? "").toString();
    if (text.length <= LLM_LIMITS.MAX_CELL_CHARS) return text;
    return text.slice(0, LLM_LIMITS.MAX_CELL_CHARS - 20) + "\n[TRUNCATED]";
}

function clampNumber_(v, min, max, fallback) {
    if (isNaN(v)) return fallback;
    return Math.max(min, Math.min(max, v));
}

function clampInt_(v, min, max, fallback) {
    if (isNaN(v)) return fallback;
    return Math.max(min, Math.min(max, v));
}
