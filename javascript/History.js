const monthYearElement = document.getElementById('month-year');
const datesElement = document.getElementById('calendar-dates');
const prevButton = document.getElementById('prev-month');
const nextButton = document.getElementById('next-month');
const calendarElement = document.getElementById('calendar');
const calendarReturnButton = document.getElementById('calendarReturn');
const gameHistory = document.getElementById('gameHistoryPopup')

let currentDate = new Date();

function updateCalendar() {

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDay = new Date(year, month, 0);
  const lastDay = new Date(year, month + 1, 0);
  const totalDays = lastDay.getDate();
  const firstDayIndex = firstDay.getDay();
  const lastDayIndex = lastDay.getDay();

  const monthYearString = currentDate.toLocaleString('default', {month: 'long', year: 'numeric'});
  monthYearElement.textContent = monthYearString;

  let datesHTML = '';

  for (let i = firstDayIndex; i > 0; i--) {
    const previousDate = new Date(year, month, 0 - i + 1);
    datesHTML += `<div class="date inactive" data-date="${previousDate.toDateString()}">${previousDate.getDate()}</div>`;
  }

  for (let i = 1; i <= totalDays; i++) {
    const date = new Date(year, month, i);
    const activeClass = date.toDateString() === new Date().toDateString() ? 'active' : '';
    datesHTML += `<div class="date ${activeClass}" data-date="${date.toDateString()}">${i}</div>`;
  }

  for (let i = 1; i <= 7 - lastDayIndex; i++) {
    const nextDate = new Date(year, month + 1, i);
    datesHTML += `<div class="date inactive" data-date="${nextDate.toDateString()}">${nextDate.getDate()}</div>`;
  }

  datesElement.innerHTML = datesHTML;
}

prevButton.addEventListener("click", () => {
    currentDate.setMonth(currentDate.getMonth() - 1);
    updateCalendar();
})

nextButton.addEventListener("click", () => {
    currentDate.setMonth(currentDate.getMonth() + 1);
    updateCalendar();
})

const delay = ms => new Promise(res => setTimeout(res, ms));
const calendarToggle = async() => {
    calendarElement.classList.toggle('active');
    calendarReturnButton.classList.toggle('active');
    gameHistory.classList.toggle('active');
}

let historyRequest = 0;
datesElement.addEventListener('click', async (event) => {
    const date = event.target.closest("[data-date]");
    if (!date || !datesElement.contains(date)) return;
    calendarToggle();
    const generation = ++historyRequest;
    const output = gameHistory.querySelector("p");
    const session = WordleApi.getSession();
    if (!WordleApi.isAuthenticated()) {
        output.textContent = "Sign in to see your game history.";
        return;
    }
    output.textContent = "Loading game history...";
    try {
        const history = await WordleApi.getHistory();
        if (generation !== historyRequest || WordleApi.getSession()?.user_id !== session.user_id) return;
        const games = history.games.filter(game => new Date(game.created_at).toDateString() === date.dataset.date);
        output.textContent = games.length ? "" : "No games played on this date.";
        games.forEach(game => {
            const entry = document.createElement("span");
            entry.textContent = new Date(game.created_at).toLocaleTimeString([], {hour: "2-digit", minute: "2-digit"}) +
                " — " + (game.result || game.status) + " (" + (game.guesses || []).length + " guesses)";
            output.append(entry, document.createElement("br"));
        });
    } catch (error) {
        if (generation === historyRequest) output.textContent = error.message;
    }
});
calendarReturnButton.addEventListener('click', () => {
    historyRequest++;
    calendarToggle();
});

updateCalendar();

//Create variables for popup
const container = document.querySelector('.container');
const popup = document.querySelector('.optionsPopup');
const playButton = document.getElementById('optionsButton');
const exitButton = document.getElementById('optionsExitButton');
const OPTION_KEYS = {
    darkMode: "shared-wordle-dark-mode",
    highContrast: "shared-wordle-high-contrast"
};

function readOption(key) {
    try {
        return localStorage.getItem(key);
    } catch (error) {
        return null;
    }
}

function saveOption(key, enabled) {
    try {
        localStorage.setItem(key, enabled ? "true" : "false");
    } catch (error) {
        //Keep the option active for this page if storage is unavailable.
    }
}

//Allow popup to appear
const toggle = () => {
    container.classList.toggle('active');
    popup.classList.toggle('active');
    calendarReturnButton.classList.toggle('blur');
    gameHistory.classList.toggle('blur');
};

//Let button presses function
playButton.addEventListener('click', toggle);
exitButton.addEventListener('click', toggle);

//Function to activate dark mode when checked
function darkMode() {
    var checkbox = document.getElementById("darkTheme");
    document.documentElement.dataset.theme = checkbox.checked ? "dark" : "light";

    if (checkbox.checked == true) {
        document.body.classList.add("dark-mode");
    }
    else {
        document.body.classList.remove("dark-mode");
    }

    saveOption(OPTION_KEYS.darkMode, checkbox.checked);
}

//Function to activate high contrast mode when checked
function highContrastMode() {
    var checkbox = document.getElementById("highContrast");

    if (checkbox.checked == true) {
        document.body.classList.add("high-contrast-mode");
    }
    else {
        document.body.classList.remove("high-contrast-mode");
    }

    saveOption(OPTION_KEYS.highContrast, checkbox.checked);
}

var savedDarkMode = readOption(OPTION_KEYS.darkMode);
var savedHighContrast = readOption(OPTION_KEYS.highContrast);

if (savedDarkMode !== null) {
    document.getElementById("darkTheme").checked = savedDarkMode === "true";
    darkMode();
}
if (savedHighContrast !== null) {
    document.getElementById("highContrast").checked = savedHighContrast === "true";
    highContrastMode();
}

//Sign out button
const signoutButton = document.getElementById('signout');

if (localStorage.getItem("triggered") == "true") {
  signoutButton.classList.toggle('active');
}

function signoutFunction(event) {
  WordleApi.clearSession();
  signoutButton.classList.remove('active');
  localStorage.setItem('triggered', 'false');
}

//info button
const infoButton = document.getElementById('infoButton');
const infoExit = document.getElementById('infoExit')
const infoPopup = document.querySelector('.infoPopup')

function openInfo() {
    if (!container.classList.contains("active")){
        container.classList.toggle('active');
        infoPopup.classList.toggle('active');
    };
}

function closeInfo() {
    if (container.classList.contains("active")){
        container.classList.toggle('active');
        infoPopup.classList.toggle('active');
    };
}

signoutButton.addEventListener('click', signoutFunction);
infoButton.addEventListener('click', openInfo);
infoExit.addEventListener('click', closeInfo);
