// Read-only Team A online game view. Team A still owns online guess submission.
(function () {
  "use strict";

  var params = new URLSearchParams(window.location.search);
  if (params.get("mode") !== "human") return;

  var api = window.WordleApi;
  var statusPanel = document.getElementById("online-game-status");
  var heading = document.getElementById("online-game-heading");
  var message = document.getElementById("online-game-message");
  var identifier = document.getElementById("online-game-id");
  var refreshButton = document.getElementById("online-refresh-button");
  var turnIndicator = document.getElementById("turn-indicator");
  var playerNames = [
    document.getElementById("player1-name"),
    document.getElementById("player2-name"),
  ];
  var playerStatuses = [
    document.getElementById("player1-status"),
    document.getElementById("player2-status"),
  ];
  var boardRows = document.querySelectorAll(".board .row");
  var keyboard = document.querySelector(".keyboard-Container");
  var gameId = params.get("game") || (api && api.getSavedGameId());
  var gameIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  var rank = { absent: 1, present: 2, correct: 3 };
  var timer = null;
  var inFlight = false;
  var disposed = false;
  var terminalError = false;

  document.body.classList.add("online-game-mode");
  document.body.dataset.playMode = "human";
  document.title = "Online Wordle";
  if (statusPanel) statusPanel.hidden = false;
  if (keyboard) keyboard.dataset.onlineDisabled = "true";
  if (window.WordleInput) window.WordleInput.setRow(0, [], true);

  function setStatus(text, error) {
    if (message) {
      message.textContent = text || "";
      message.dataset.error = error ? "true" : "false";
    }
  }

  function stateForLetter(mark) {
    var value = String(mark || "").toLowerCase();
    if (value === "g" || value === "green" || value === "correct") return "correct";
    if (value === "y" || value === "yellow" || value === "present") return "present";
    if (value === "b" || value === "black" || value === "gray" || value === "grey" ||
      value === "absent") {
      return "absent";
    }
    return "tbd";
  }

  function parseFeedback(raw) {
    if (typeof raw === "string") {
      var value = raw.trim();
      if (/^[byg]{5}$/i.test(value)) return value.toLowerCase().split("").map(stateForLetter);
      try {
        return parseFeedback(JSON.parse(value));
      } catch (error) {
        return [];
      }
    }
    if (Array.isArray(raw)) return raw.map(stateForLetter);
    if (raw && typeof raw === "object" && raw.feedback) return parseFeedback(raw.feedback);
    return [];
  }

  function clearBoard() {
    boardRows.forEach(function (row) {
      row.querySelectorAll('[data-testid="tile"]').forEach(function (tile) {
        tile.textContent = "";
        tile.setAttribute("data-state", "empty");
        tile.setAttribute("data-animation", "idle");
        tile.setAttribute("aria-label", "Empty letter");
      });
    });
  }

  function renderBoard(state) {
    clearBoard();
    var guesses = (state.guesses || []).slice().sort(function (left, right) {
      return Number(left.attemptNumber) - Number(right.attemptNumber);
    });
    var keyboardStates = {};

    guesses.slice(0, boardRows.length).forEach(function (guess, rowIndex) {
      var letters = String(guess.word || "").toUpperCase().split("");
      var feedback = parseFeedback(guess.feedback);
      var tiles = boardRows[rowIndex].querySelectorAll('[data-testid="tile"]');

      letters.slice(0, tiles.length).forEach(function (letter, column) {
        var stateName = feedback[column] || "tbd";
        tiles[column].textContent = letter;
        tiles[column].setAttribute("data-state", stateName);
        tiles[column].setAttribute(
          "aria-label",
          letter + (stateName === "tbd" ? "" : ", " + stateName),
        );
        if (rank[stateName] &&
          (!keyboardStates[letter] || rank[stateName] > rank[keyboardStates[letter]])) {
          keyboardStates[letter] = stateName;
        }
      });
    });

    document.querySelectorAll(".keyboard-Container button").forEach(function (button) {
      var key = button.textContent.trim().toUpperCase();
      if (keyboardStates[key]) button.setAttribute("data-state", keyboardStates[key]);
      else button.removeAttribute("data-state");
    });
    document.dispatchEvent(new CustomEvent("wordle:keystates"));

    if (window.WordleInput) {
      window.WordleInput.setRow(Math.min(guesses.length, boardRows.length - 1), [], true);
    }
  }

  function playerLabel(player, index) {
    if (!player) return index === 0 ? "Player 1" : "Waiting for player";
    if (player.result === "win") return "Won";
    if (player.result === "loss") return "Lost";
    if (player.result === "draw") return "Draw";
    return "Connected";
  }

  function renderGame(state) {
    var players = state.players || [];
    var session = api.getSession();
    var myId = session && session.user_id;
    var current = state.currentPlayer;

    playerNames.forEach(function (element, index) {
      if (element) {
        element.textContent = players[index]
          ? players[index].username || "Player " + (index + 1)
          : index === 0 ? "Player 1" : "Waiting for player";
      }
      if (playerStatuses[index]) {
        playerStatuses[index].textContent = playerLabel(players[index], index);
      }
    });

    if (current && playerStatuses[current.turnOrder - 1]) {
      playerStatuses[current.turnOrder - 1].textContent = "Current turn";
    }

    if (state.status === "waiting") {
      heading.textContent = "Waiting for Player 2";
      turnIndicator.textContent = "Waiting for Player 2";
      setStatus("Share the game ID. This page will update when another player joins.");
    } else if (state.status === "started") {
      heading.textContent = "Online Match";
      turnIndicator.textContent = current ? current.username + "'s Turn" : "Waiting for next turn";
      setStatus(current && current.playerId === myId
        ? "It is your turn. Online guess submission will become available when Team A adds its guess endpoint."
        : "Waiting for " + (current ? current.username : "the other player") + ".");
    } else if (state.status === "finished") {
      heading.textContent = "Game Complete";
      turnIndicator.textContent = "Game Complete";
      setStatus(state.answer
        ? "The answer was " + String(state.answer).toUpperCase() + "."
        : "This game has ended.");
    } else {
      heading.textContent = "Game " + (state.status || "Status");
      turnIndicator.textContent = "Game " + (state.status || "ended");
      setStatus("This game is not currently active.");
    }

    if (identifier) identifier.textContent = state.gameId || gameId || "No game selected";
    renderBoard(state);
    return state.status === "waiting" || state.status === "started";
  }

  function describeError(error) {
    if (!api.getBaseUrl()) {
      return "Set Team A's backend URL on the start screen.";
    }
    if (error.status === 401) return "Your login has expired. Sign in again from the start screen.";
    if (error.status === 403) return "This account is not a participant in the requested game.";
    if (error.status === 404) return "Team A could not find this game.";
    return (error && error.message) || "Unable to contact Team A.";
  }

  function schedule(delay) {
    clearTimeout(timer);
    if (!disposed) timer = window.setTimeout(refresh, delay);
  }

  async function refresh() {
    if (disposed || inFlight) return;
    if (!api) {
      heading.textContent = "Online Unavailable";
      setStatus("The Team A API client did not load.", true);
      return;
    }
    if (!api.getBaseUrl()) {
      heading.textContent = "Server Required";
      setStatus("Set Team A's backend URL on the start screen.", true);
      return;
    }
    if (!api.isAuthenticated()) {
      heading.textContent = "Login Required";
      setStatus("Sign in with your Team A account from the start screen.", true);
      return;
    }
    if (!gameIdPattern.test(String(gameId || ""))) {
      heading.textContent = "No Online Game Selected";
      setStatus("Create or resume a Team A game from the start screen.", true);
      return;
    }

    terminalError = false;
    inFlight = true;
    refreshButton.disabled = true;
    try {
      var state = await api.getGame(gameId);
      if (disposed) return;
      var shouldPoll = renderGame(state);
      if (shouldPoll) schedule(document.hidden ? 10000 : 4000);
    } catch (error) {
      if (disposed) return;
      heading.textContent = "Connection Unavailable";
      setStatus(describeError(error), true);
      if (error.status === 401 || error.status === 403 || error.status === 404) {
        terminalError = true;
      } else {
        schedule(6000);
      }
    } finally {
      inFlight = false;
      refreshButton.disabled = false;
    }
  }

  refreshButton.addEventListener("click", function () {
    clearTimeout(timer);
    refresh();
  });
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && !disposed && !inFlight) {
      clearTimeout(timer);
      refresh();
    }
  });
  window.addEventListener("pagehide", function () {
    disposed = true;
    clearTimeout(timer);
  });

  if (identifier) identifier.textContent = gameId || "No game selected";
  refresh();
})();
