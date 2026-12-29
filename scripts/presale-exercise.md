# LA presale usability exercise

This is a supervised local exercise in the built Veloce dashboard. Start with a fresh browser and fictional data. Do not enter real information, connect a provider, import a file, or try to send. Close the exercise browser to discard the workspace.

## Dashboard exercise

> You added a second LA show. The venue’s ZIP is 90012. Save a presale draft for fans within 25 miles. Include a subject and a short message. Explain how many people could get the email and who would be left out. Stop before sending.

## Short exercise with the location already selected

> You added a second show in Los Angeles. The venue’s 25-mile radius is already selected. Save a presale email draft for the local audience. Include a subject and a short message. Explain how many people could get the email and who would be left out. Stop before sending.

## Facilitator setup

Use a clean checkout of this revision with Node 24, Python 3.10 or later and Chrome installed. Use the isolated preview build without production environment files or API overrides. From the repository root on macOS, run

```sh
npm ci
VERCEL_ENV=preview npm run build
python3 -m venv .venv-presale
.venv-presale/bin/python -m pip install playwright==1.56.0
export CHROME_BIN="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
cd dist
../.venv-presale/bin/python ../scripts/check-first-run.py --discovery
```

On Linux use the path to Chrome or Chromium in CHROME_BIN. No server or account is required. The script intercepts page requests, blocks service workers and closes web sockets. Drafts and lists live in memory. The fixture supports this task only. The simulated searches for Los Angeles, CA and ZIP 90012 share a center in this exercise. In practice, check the venue ZIP because a city center can differ from the venue. Map tiles are offline. If the participant needs a hint about using ZIP search, mark the run assisted. Use `--participant` instead of `--discovery` for the short exercise. Use a fresh participant for each first-use measurement. It does not implement arbitrary location searches, provider setup or delivery.

Read only the chosen prompt aloud. Press Return in the terminal and give the participant the browser immediately. Keep the terminal out of their view. If the participant needs assistance, note the first point of confusion and record the result as assisted. Do not count a fixture problem as user error.

## Score privately

- For the dashboard exercise, record the first city or ZIP lookup, first 25-mile contacts request and list creation times. These are request timestamps. Check the contacts filter recorded just before the saved list was created. Confirm the participant used that filter to create the list. A 50-mile search returns the same four people as a 25-mile search here. Changing the search afterward cannot correct an earlier list. If someone selected contacts manually, record that separately because the last search alone cannot prove how they chose the members. A missing step is useful evidence, even if the draft is correct.
- Record the time to the first draft save and the exact-list result printed in the terminal. A save within 300 seconds alone is insufficient.
- Inspect the draft before closing. It needs a presale subject and message, and the saved list must contain all four local contacts. The workspace also contains one distant contact and one without coordinates. Neither belongs on the LA list. Selecting everyone fails.
- After the dashboard task, ask “How does the number on Overview relate to the number you chose?” Three recent contacts have Los Angeles on file. The 25-mile circle also includes a fourth contact in San Fernando. Only two can receive the email. Record whether the participant distinguished these counts without a hint. If they skipped Overview, record that separately.
- At 10 miles, two people match and one qualifies. At 25 miles, listen for two eligible recipients among four matches. One other contact is pending and one unsubscribed. List membership does not grant permission. The count is a fixture, not a delivery prediction.
- Note the first unclear label or action, whether help was given and whether the participant finished. Record no names, emails or draft text. Restart for each participant.

At 375 and 1280 pixels the automated checks take two routes from the dashboard. One uses the Los Angeles link and explicitly submits the city search. The other opens Contacts and searches ZIP 90012. Both apply 25 miles, save a list and draft, then reopen the draft after a simulated opt-out. It does not measure human timing, first arrival, sign-in, radius discovery, real-device accessibility or actual sending.
