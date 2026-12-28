// Next to a web page: looks for the article when the person asks for a note. The search runs with no
// more rights than the page has, and the page's own code can't change it.
export class KnekoNotesChild extends JSWindowActorChild {
  receiveMessage(message) {
    if (message.name !== "find") return undefined;
    const win = this.contentWindow;
    const box = Cu.Sandbox([win.document.nodePrincipal], { sandboxName: "Kneko notes", sandboxPrototype: win, wantXrays: true });
    try {
      Services.scriptloader.loadSubScript("resource://kneko-newtab/notes/find.js", box);
      return String(Cu.evalInSandbox("knekoFind()", box));
    } catch (e) {
      console.error(e);
      return "";
    } finally {
      Cu.nukeSandbox(box);
    }
  }
}
