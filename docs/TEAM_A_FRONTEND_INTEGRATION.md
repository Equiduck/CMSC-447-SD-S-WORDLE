# Team C / Team A integration
Uses Team C's existing StartScreen and index.html, board creation, player labels, keyboard styling, navigation and options. Local Human/CPU play is unchanged. The additional Online option uses Team A's username/password login, invite creation/joining, matchmaking and saved-game resume. Team C never calls Team B directly.
 
## Test
1. Start Team A's Flask server with its configured Supabase environment. Enter its actual base URL in the existing login form. Use an existing Team A account.
2. Select Play, a language, then Online. Create an invite and share its game ID. From another browser profile, log in with a second account and join using that ID. Quick Match is also available.
3. The existing board displays server state. Reload the game or use Resume Game from the start screen to reconnect without joining again.
4. Run `node --test tests/api-client.test.js` for mocked API regression tests.
 
## Blockers
Team A's checked-in Flask server has no account creation, history, language edit, or guess submission routes. The online board is therefore read-only, using Team A's account language. Do not simulate server guesses or account creation. CORS or a same-origin proxy is required for browser access to a different origin; an HTTPS frontend requires an HTTPS backend. No production server URL is assumed. The integration needs live two-account browser testing.
