// Server-owned state on the team's existing board. Never runs local game logic.
(function () {
  "use strict";
  const id = new URLSearchParams(window.location.search).get("game");
  if (id === null) return;
  const api = window.WordleApi;
  const $ = id => document.getElementById(id);
  const feedback = {b: "absent", y: "present", g: "correct"};
  const rank = {absent: 1, present: 2, correct: 3};
  let timer, reading = false, closed = false, stopped = false;
  $("online-game-controls").hidden = false;
  $("online-game-id").textContent = "Invitation ID: " + id;
  $("turn-indicator").textContent = "Connecting to Team A…";
  document.querySelectorAll(".keyboard-Container button").forEach(button => { button.disabled = true; });
  const gameNav = document.querySelector('nav a[href="index.html"]');
  if (gameNav) gameNav.href = "index.html?game=" + encodeURIComponent(id);
  const message = text => { $("online-game-feedback").textContent = text; };
  function render(state) {
    if (!state || !state.gameId) throw new Error("Invalid game state from Team A.");
    const players = state.players || [];
    const session = api.getSession();
    const me = session && session.user_id;
    updatePlayerNames({player1: players[0]?.username, player2: players[1]?.username});
    const active = state.currentPlayer;
    $("player1-status").textContent = players[0] ? (active?.playerId === players[0].playerId ? "Current turn" : "Joined") : "Waiting";
    $("player2-status").textContent = players[1] ? (active?.playerId === players[1].playerId ? "Current turn" : "Joined") : "Waiting";
    $("turn-indicator").textContent = state.status === "waiting" ? "Waiting for Player 2" :
      state.status === "started" ? (active?.username || "Awaiting server turn") + (active ? "'s Turn" : "") : "Game " + state.status;
    $("online-cancel-invite").hidden = !(state.status === "waiting" && players[0]?.playerId === me);
    const rows = document.querySelectorAll(".board .row");
    const keyStates = {};
    rows.forEach((row, i) => {
      const guess = state.guesses[i];
      const word = String(guess?.word || "");
      let codes = guess?.feedback || [];
      if (typeof codes === "string" && !/^[byg]{5}$/i.test(codes)) {
        try { codes = JSON.parse(codes); } catch (_) { codes = []; }
      }
      if (!codes) codes = [];
      row.querySelectorAll('[data-testid="tile"]').forEach((tile, j) => {
        const letter = word[j] || "";
        const raw = String(codes[j] || "").toLowerCase();
        const color = feedback[raw] || (rank[raw] ? raw : "tbd");
        tile.textContent = letter.toUpperCase();
        tile.setAttribute("data-state", letter ? color : "empty");
        tile.setAttribute("aria-label", letter ? letter.toUpperCase() + ", " + color : "Empty letter");
        const key = letter.toLowerCase();
        if (rank[color] && (!keyStates[key] || rank[color] > rank[keyStates[key]])) keyStates[key] = color;
      });
    });
    document.querySelectorAll(".keyboard-Container button").forEach(button => {
      const color = keyStates[button.textContent.trim().toLowerCase()];
      if (color) button.setAttribute("data-state", color);
      else button.removeAttribute("data-state");
    });
    message(state.status === "waiting" ? "Share the invitation ID with another signed-in player." :
      state.status === "started" ? "Game state is synced. Online guesses are unavailable until Team A implements its endpoint." :
      state.answer ? "Answer: " + state.answer.toUpperCase() : "This game is no longer active.");
    stopped = state.status !== "waiting" && state.status !== "started";
  }
  async function refresh() {
    if (closed || reading) return;
    clearTimeout(timer);
    if (!api.isAuthenticated() || !api.getBaseUrl()) {
      message("Sign in from the start screen to resume this online game.");
      $("turn-indicator").textContent = "Login required";
      return;
    }
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      message("Invalid game ID.");
      return;
    }
    reading = true;
    $("online-refresh").disabled = true;
    try {
      const state = await api.getGame(id);
      if (!closed) render(state);
    } catch (error) {
      if (!closed) {
        message(error.message || "Unable to contact Team A.");
        stopped = [401, 403, 404].includes(error.status);
      }
    } finally {
      reading = false;
      $("online-refresh").disabled = false;
      if (!closed && !stopped) timer = setTimeout(refresh, document.hidden ? 10000 : 3000);
    }
  }
  $("online-refresh").addEventListener("click", () => { stopped = false; refresh(); });
  $("online-cancel-invite").addEventListener("click", async () => {
    const button = $("online-cancel-invite");
    button.disabled = true;
    try {
      await api.cancelGame(id);
      closed = true;
      clearTimeout(timer);
      window.location.assign("StartScreen.html");
    } catch (error) { message(error.message); button.disabled = false; }
  });
  window.addEventListener("pagehide", () => { closed = true; clearTimeout(timer); });
  window.addEventListener("pageshow", event => { if (event.persisted) { closed = false; stopped = false; refresh(); } });
  refresh();
})();
