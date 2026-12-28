// Runs next to a web page, which can't see it. It remembers which fields a person changed, never
// what they typed, and answers one question of sleep.sys.mjs: is something there that would be lost?

const SEARCH = /^(q|s|query|search.*|.*search)$/i;
// Nothing to lose in these.
const SKIP = ["hidden", "button", "submit", "reset", "image", "range", "color", "password", "search"];
// Editors for code empty the field that they read the keys from.
const EDITORS = ".monaco-editor, .ace_editor, .CodeMirror";

function isSearch(field) {
  return SEARCH.test(field.name || field.id || "") || !!field.closest("[role=search], [role=searchbox]");
}

function hasContent(field) {
  if (!field.isConnected) return false;
  if (field.closest(EDITORS)) return true;
  switch (field.localName) {
    case "input":
      if (SKIP.includes(field.type) || isSearch(field)) return false;
      if (field.type === "checkbox" || field.type === "radio") return field.checked !== field.defaultChecked;
      if (field.type === "file") return field.files.length > 0;
      return field.value !== "" && field.value !== field.defaultValue;
    case "textarea":
      return !isSearch(field) && field.value !== "" && field.value !== field.defaultValue;
    case "select":
      return [...field.options].some(option => option.selected !== option.defaultSelected);
    default:
      return field.textContent.trim() !== "" || !!field.querySelector("img, video, canvas");
  }
}

export class KnekoUnsavedChild extends JSWindowActorChild {
  #changed = new Set();

  handleEvent(event) {
    if (!event.isTrusted) return;
    const field = event.composedTarget;
    if (field?.closest) this.#changed.add(field);
  }

  receiveMessage(message) {
    if (message.name !== "unsaved") return undefined;
    for (const field of this.#changed) if (!field.isConnected) this.#changed.delete(field);
    return [...this.#changed].some(hasContent);
  }
}
