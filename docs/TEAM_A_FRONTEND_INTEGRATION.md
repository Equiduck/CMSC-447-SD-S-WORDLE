# Team A endpoint handshake

The existing frontend login and sign-out functions use `WordleApi`. The Play → language → Invite a Friend option reuses the existing popup and buttons for creating, joining, checking and cancelling invitations. There are no parallel game screens, renderers, or input handlers. Human and CPU modes retain their original local behavior.

## Setup
Serve the frontend over HTTP(S). Open the start screen, then configure Team A's actual base URL once in the browser developer console: `WordleApi.configure("http://127.0.0.1:5000")` for a local Flask server, or the team's confirmed deployed URL. Log in using an existing Team A username and password. The server must permit the frontend origin (CORS) or be served through a same-origin proxy. Never send real credentials to an untrusted server or an insecure remote HTTP URL.

## Endpoint tests
The API client exposes `createGame()`, `joinGame(id)`, `getGame(id)`, `cancelGame(id)`, `joinMatchmaking()`, `getMatchmaking()`, `leaveMatchmaking()` and `resumeGame()` for integration testing using two signed-in browser profiles. Invitation controls call the create/join/get/cancel methods directly. Matchmaking and resume remain available programmatically. No online game is routed into local gameplay. To test invitations, log in with two accounts in separate browser profiles, create an invite in one, paste its ID and join in the other, then select Check Status on the first. Do not create a real match unless you intend to test it; cancel the invitation or leave the queue afterward where applicable.

Run `node --test tests/api-client.test.js` for mock contract tests.

## Blockers
Team A's checked-in Flask code still lacks registration, guess submission, history and language-edit routes. Signup retains the original form and validation but reports that registration is unavailable rather than pretending success. No production base URL or live server access has been confirmed. Online gameplay is not claimed or simulated.
