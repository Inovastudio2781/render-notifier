// host/main.jsx — ExtendScript host script loaded by CEP at panel startup.
//
// CEP manifest's <ScriptPath> points here. We don't strictly need any global
// host functions for v1 — the render-queue watcher embeds the AE query
// inline via csInterface.evalScript — but we expose a tiny `axisInfo()`
// helper for diagnostics and to confirm the host-script linkage works.

function axisInfo() {
    var info = {
        host: "AEFT",
        aeVersion: "",
        projectOpen: false,
        rqCount: 0,
    };
    try { info.aeVersion = app.version || ""; } catch (e) {}
    try {
        if (app.project) {
            info.projectOpen = true;
            if (app.project.renderQueue) {
                info.rqCount = app.project.renderQueue.numItems;
            }
        }
    } catch (e) {}
    return JSON.stringify(info);
}
