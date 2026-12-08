// ByView: subtitles in picture-in-picture.
//
// Chromium's picture-in-picture window only shows the <video> element. The
// embed players draw their subtitles as HTML on top of the video, so with a
// site's own PiP button the subtitles stayed behind in the app. When a player
// frame asks for PiP, ByView opens its own pop-out window instead (always on
// top, the whole player page with subtitles and controls), places it in the
// corner like a PiP window and resumes at the same time.
//
// Frames can only talk to the main process through the console here, so the
// frame script logs a message carrying a per-run random token; sites can't
// guess it, so they can't open the pop-out themselves.

const crypto = require("crypto");
const { app, webFrameMain } = require("electron");

const TOKEN = `byview-pip-${crypto.randomBytes(8).toString("hex")}:`;
const POPOUT_SIZE = { width: 640, height: 360 };
const CORNER_MARGIN = 24;

// Runs in every frame of a player webview.
const FRAME_JS = `(() => {
  if (window.__byviewPip) return;
  window.__byviewPip = true;
  const send = (video) => {
    const msg = ${JSON.stringify(TOKEN)} +
      JSON.stringify({ t: (video && video.currentTime) || 0 });
    // Embeds often silence console.*; a fresh frame's console still works.
    try {
      const f = document.createElement("iframe");
      f.style.display = "none";
      (document.body || document.documentElement).appendChild(f);
      f.contentWindow.console.info(msg);
      setTimeout(() => f.remove(), 1000);
    } catch (e) {
      try { console.info(msg); } catch (e2) {}
    }
  };
  const proto = HTMLVideoElement.prototype;
  if (typeof proto.requestPictureInPicture === "function") {
    proto.requestPictureInPicture = function () {
      send(this);
      // The webview leaves this page once the pop-out opens.
      return new Promise(() => {});
    };
  }
  // Fallback for players that reached the native PiP some other way.
  document.addEventListener("enterpictureinpicture", (e) => {
    send(e.target);
    if (document.exitPictureInPicture) {
      document.exitPictureInPicture().catch(() => {});
    }
  }, true);
})();`;

const seekJs = (t) => `(() => {
  const v = document.querySelector("video");
  if (!v || !(v.duration > 0)) return false;
  if (Math.abs(v.currentTime - ${t}) > 5) v.currentTime = ${t};
  return true;
})()`;

// Keep trying until the pop-out's player has loaded its video (max ~40 s).
function seekWhenReady(win, time) {
  let tries = 0;
  const tick = async () => {
    if (!win || win.isDestroyed() || ++tries > 40) return;
    for (const frame of win.webContents.mainFrame?.framesInSubtree ?? []) {
      try {
        if (await frame.executeJavaScript(seekJs(time))) return;
      } catch {}
    }
    setTimeout(tick, 1000);
  };
  setTimeout(tick, 1500);
}

function placeInCorner(win, mainWindow) {
  try {
    const ref = mainWindow && !mainWindow.isDestroyed() ? mainWindow : win;
    // screen is only usable after app ready, so look it up here
    const { screen } = require("electron");
    const area = screen.getDisplayMatching(ref.getBounds()).workArea;
    win.setPosition(
      Math.round(area.x + area.width - POPOUT_SIZE.width - CORNER_MARGIN),
      Math.round(area.y + area.height - POPOUT_SIZE.height - CORNER_MARGIN),
    );
  } catch {}
}

/**
 * Redirect PiP requests of a player webview to the pop-out window.
 * @param wc            player webview webContents
 * @param openPopout    ({ url, title, userAgent }) => { ok }
 * @param getPopout     () => BrowserWindow | null
 * @param getMainWindow () => BrowserWindow | null
 */
function attach(wc, { openPopout, getPopout, getMainWindow }) {
  if (!wc || wc.isDestroyed()) return;

  wc.on("did-frame-finish-load", (_e, _isMainFrame, processId, routingId) => {
    try {
      const frame = webFrameMain.fromId(processId, routingId);
      frame?.executeJavaScript(FRAME_JS).catch(() => {});
    } catch {}
  });

  let lastRequest = 0;
  wc.on("console-message", (details) => {
    const message = details?.message;
    if (typeof message !== "string" || !message.startsWith(TOKEN)) return;
    // The override and the fallback event can both report one click.
    const now = Date.now();
    if (now - lastRequest < 1500) return;
    lastRequest = now;

    let time = 0;
    try {
      time = Number(JSON.parse(message.slice(TOKEN.length)).t) || 0;
    } catch {}

    const url = wc.getURL();
    if (!url || url === "about:blank") return;
    const ua = wc.getUserAgent();
    const existed = !!getPopout();
    const result = openPopout({
      url,
      title: wc.getTitle() || "ByView",
      userAgent: ua && ua !== app.userAgentFallback ? ua : null,
    });
    const win = getPopout();
    if (!result?.ok || !win) return;
    if (!existed) placeInCorner(win, getMainWindow());
    if (time > 5) seekWhenReady(win, time);
  });
}

module.exports = { attach };
