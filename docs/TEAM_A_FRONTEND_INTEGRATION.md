# Team A frontend integration

The existing frontend login and sign-out functions use `WordleApi`. The start screen includes a user-facing Server settings dialog for Team A's backend URL.

## Implemented

- Quick Match polling and queue cancellation through `POST`, `GET`, and `DELETE /games/match`.
- Resume Game through the saved game ID or Team A matchmaking recovery.
- Invite creation, joining, status polling, and cancellation.
- Automatic entry into the online game when an invitation starts.
- A read-only online game page that renders players, guesses, feedback, current turn, status, and the final answer from authenticated `GET /games/<id>` polling.
- User-facing server configuration, signed-in account status, and start-screen sign-out.
- Existing CPU and local modes remain separate.

Team A has not supplied an online guess endpoint, so online keyboard submission remains disabled. The frontend does not simulate server guesses.

## Setup

1. Serve the frontend through HTTP(S).
2. Open Server settings and enter Team A's local or deployed backend URL.
3. Sign in with an existing Team A username and password.
4. Select Play, a language, and Human (Online), or choose Invite a Friend.

Team A must allow the frontend origin through CORS, or both applications must be served from one origin. Never configure a remote backend over insecure HTTP or send real credentials to an untrusted server.

## Tests

Run `node --test tests/api-client.test.js` for API contract tests. With two signed-in browser profiles, create an invite in one profile and join it from the other. The host should enter the online game automatically after polling detects that the guest joined.

## Remaining Team A dependencies

- `POST /games/<id>/guess` for authoritative online guesses and feedback.
- `POST /users` for account registration.
- History and aggregate statistics endpoints.
- A language-preference update endpoint.
- A production base URL with CORS enabled.
