# Nov Pax · Fuchsia Mint

A living theme for T3 Code. A pixel-art solarpunk valley sits behind liquid-glass panels, with fuchsia and mint accents. The sky follows the real sun, moon, stars and weather where you are. It ships with both light and dark modes.

- **Light + dark**: one theme with both palettes. It follows T3's appearance setting.
- **Real sky**: sunrise, sunset, moon phase, meteor showers, eclipses and harvest moons on their real dates, plus live weather (rain, storms, fog, snow, wind).
- **Liquid glass**: the composer, messages, header and cards bend the scene behind them.
- **A sidebar that sorts itself**: failed threads pin to the top in coral, threads that need you pulse in mint, running agents get a green shelf, and settled threads go to the Graveyard. The footer becomes a single eight-slot dock.
- **Agents in the valley**: a storm rolls in when a run fails, a rainbow comes out when everything is done, and villagers walk out while agents work.

## Install

Unzip into your T3 user data folder, so `themes/` and `nov-pax-sky/` land beside your other T3 data:

- Windows: `%USERPROFILE%\.t3\userdata`
- macOS / Linux: `~/.t3/userdata`

Then pick **Nov Pax · Fuchsia Mint** in T3's theme settings. It shows a clear afternoon.

## Make the sky live (optional)

The sky clock redraws the scene from the real sky and weather. It needs [Node.js](https://nodejs.org) 22 or newer, plus Edge or Chrome to draw the scenery once per season.

1. Copy `nov-pax-sky/config.example.json` to `nov-pax-sky/config.json` and set your latitude and longitude. Weather comes from [Open-Meteo](https://open-meteo.com), which is free and needs no key.
2. Run it once: `node ~/.t3/userdata/nov-pax-sky/tick.mjs`. T3 picks up the change live.
3. Run it every 2 minutes:
   - **Windows** (PowerShell):
     ```powershell
     $a = New-ScheduledTaskAction -Execute wscript.exe -Argument "`"$env:USERPROFILE\.t3\userdata\nov-pax-sky\run-hidden.vbs`""
     $t = New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Minutes 2)
     $s = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -MultipleInstances IgnoreNew
     Register-ScheduledTask -TaskName 'Nov Pax Sky Clock' -Action $a -Trigger $t -Settings $s
     ```
     To remove it: `Unregister-ScheduledTask -TaskName 'Nov Pax Sky Clock' -Confirm:$false`
   - **macOS / Linux** (`crontab -e`):
     ```
     */2 * * * * node ~/.t3/userdata/nov-pax-sky/tick.mjs
     ```
     If Chrome or Edge isn't in a standard location, set `NOVPAX_BROWSER` to its path.

To preview another moment without touching your theme, run `node tick.mjs --at 2026-12-14T02:30:00-05:00 --html preview.html`. Add `--wx '{"code":95}'` for a thunderstorm or `--lat`/`--lng` for another place.

## Remove

Switch T3 back to any built-in theme. Delete `themes/nov-pax-fuchsia-mint*` and `nov-pax-sky/`, and remove the scheduled task or cron line if you added one.

## Notes

- T3 caps theme CSS at 100,000 characters. On the busiest scenes (stormy, cloudy dusks) the clock drops a few critters to stay under it.
- To tweak the panels, edit `themes/nov-pax-fuchsia-mint-src/views.css` and run `node build.js` in that folder. The next tick picks it up too.
- Tested on Windows. The macOS and Linux steps follow the same code paths but haven't been run there yet.
