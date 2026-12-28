// Everything that makes the window Kneko's. kneko.cfg starts it before the first window opens.
import { Brand } from "resource://kneko-newtab/window/brand.sys.mjs";
import { OneLine } from "resource://kneko-newtab/window/line.sys.mjs";
import { WindowIcon } from "resource://kneko-newtab/window/icon.sys.mjs";
import { WindowLook } from "resource://kneko-newtab/window/look.sys.mjs";

export const Window = {
  start() {
    for (const part of [Brand, WindowLook, OneLine, WindowIcon]) {
      try {
        part.start();
      } catch (e) {
        console.error(e);
      }
    }
  },
};
