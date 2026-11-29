// Connect the existing play selector to Team A. Local Human and CPU are unchanged.
(function () {
  "use strict";
  const api = window.WordleApi;
  const $ = id => document.getElementById(id);
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  let open = false, busy = false, queued = false, timer = null, generation = 0;
  const actions = ["online-match", "online-create", "online-join", "online-resume"];
  function message(text) { $("online-feedback").textContent = text || ""; }
  function controls() {
    actions.forEach(id => { $(id).disabled = busy || queued; });
    $("online-cancel").hidden = !queued;
    $("online-cancel").disabled = busy;
  }
  function enter(id) {
    if (!uuid.test(String(id || ""))) throw new Error("Team A returned an invalid game ID.");
    close();
    const target = new URL("index.html", window.location.href);
    target.searchParams.set("game", id);
    window.location.assign(target.href);
  }
  function close() {
    open = false;
    generation++;
    clearTimeout(timer);
  }
  function schedule(version) {
    clearTimeout(timer);
    if (open && version === generation) timer = setTimeout(() => poll(version), 3000);
  }
  async function poll(version) {
    if (!open || version !== generation) return;
    try {
      const state = await api.getMatchmaking();
      if (!open || version !== generation) return;
      const wasQueued = queued;
      queued = Boolean(state && state.queued);
      controls();
      if (state && state.game_id && !queued) {
        if (wasQueued) enter(state.game_id);
        else message("An active game is available. Select Resume Game.");
      } else if (queued) {
        message("Searching for an opponent…");
        schedule(version);
      } else {
        message("");
      }
    } catch (error) {
      if (!open || version !== generation) return;
      message(error.message || "Unable to check matchmaking.");
      if (queued && error.status !== 401) schedule(version);
    }
  }
  async function action(work) {
    if (!open || busy) return;
    const version = ++generation;
    clearTimeout(timer);
    busy = true;
    controls();
    message("");
    try {
      const result = await work();
      if (!open || version !== generation) return;
      if (result && result.gameId) enter(result.gameId);
      else if (result && result.game_id) enter(result.game_id);
      else if (result && result.queued) {
        queued = true;
        message("Searching for an opponent…");
        schedule(version);
      } else {
        queued = false;
        message(result && result.note || "No unfinished game found.");
      }
    } catch (error) {
      if (open && version === generation) {
        message(error.message || "Unable to contact Team A.");
        if (queued && error.status !== 401) schedule(version);
      }
    } finally {
      busy = false;
      controls();
    }
  }
  $("online-match").addEventListener("click", () => action(() => api.joinMatchmaking()));
  $("online-create").addEventListener("click", () => action(() => api.createGame()));
  $("online-join").addEventListener("click", () => action(() => {
    const id = $("online-invite").value.trim();
    if (!uuid.test(id)) throw new Error("Enter a valid invitation game ID.");
    return api.joinGame(id);
  }));
  $("online-resume").addEventListener("click", () => action(() => api.resumeGame()));
  $("online-cancel").addEventListener("click", () => action(async () => {
    await api.leaveMatchmaking();
    return {note: "Matchmaking cancelled."};
  }));
  window.WordleOnlineLobby = {
    open: function () {
      open = true;
      queued = false;
      $("online-account").textContent = "Signed in as " + api.getSession().username;
      controls();
      poll(++generation);
    },
    close: close
  };
})();
