/**
 * Adapter for LLMCoreGPT library (Identifier must be: LLMCoreGPT)
 * Adds a menu via installable trigger (no conflict with existing onOpen()).
 */

/**
 * Точка входа при открытии таблицы.
 */
function onOpen(e) {
    if (typeof LLM_onOpen_ === 'function') {
        LLM_onOpen_();
    }
}

// ===== Sheet-visible formula function =====
function LLM(prompt, systemPrompt, model, temperature, maxOutputTokens) {
    return LLMCoreGPT.LLM(prompt, systemPrompt, model, temperature, maxOutputTokens);
}

// ===== Key management (run from menu, NOT from formula) =====
function LLM_setApiKey(apiKey) {
    return LLMCoreGPT.LLM_setApiKey(apiKey);
}

function LLM_clearApiKey() {
    return LLMCoreGPT.LLM_clearApiKey();
}

function LLM_setDefaults(model, temperature, maxOutputTokens, cacheSeconds) {
    return LLMCoreGPT.LLM_setDefaults(model, temperature, maxOutputTokens, cacheSeconds);
}

function LLM_getDefaults() {
    return LLMCoreGPT.LLM_getDefaults();
}

// ===== Menu install (does NOT require onOpen()) =====
function LLM_install() {
    LLM_uninstall();

    ScriptApp.newTrigger("LLM_onOpen_")
        .forSpreadsheet(SpreadsheetApp.getActive())
        .onOpen()
        .create();

    SpreadsheetApp.getUi().alert(
        "Готово.\nОткрой таблицу заново — появится меню 'LLM'.\n" +
        "Дальше: LLM → Set API key."
    );
}

function LLM_uninstall() {
    ScriptApp.getProjectTriggers().forEach(t => {
        if (t.getHandlerFunction && t.getHandlerFunction() === "LLM_onOpen_") {
            ScriptApp.deleteTrigger(t);
        }
    });
}

// This runs on spreadsheet open (installable trigger)
function LLM_onOpen_() {
    SpreadsheetApp.getUi()
        .createMenu("LLM")
        .addItem("Set API key", "LLM_setApiKeyUI_")
        .addItem("Clear API key", "LLM_clearApiKeyUI_")
        .addSeparator()
        .addItem("Show defaults", "LLM_showDefaultsUI_")
        .addToUi();
}

function LLM_setApiKeyUI_() {
    // Prompt will appear ONLY from UI context (menu click)
    const res = LLMCoreGPT.LLM_setApiKey();
    SpreadsheetApp.getActive().toast(String(res), "LLM");
}

function LLM_clearApiKeyUI_() {
    const res = LLMCoreGPT.LLM_clearApiKey();
    SpreadsheetApp.getActive().toast(String(res), "LLM");
}

function LLM_HELP() {
    return LLMCoreGPT.LLM_HELP();
}

function LLM_showDefaultsUI_() {
    const d = LLMCoreGPT.LLM_getDefaults();
    SpreadsheetApp.getUi().alert(
        "LLM defaults:\n" +
        "model: " + d.model + "\n" +
        "temperature: " + d.temperature + "\n" +
        "maxOutputTokens: " + d.maxOutputTokens + "\n" +
        "cacheSeconds: " + d.cacheSeconds
    );
}
