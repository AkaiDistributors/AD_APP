# AKAI DISTRIBUTORS app 5.1 (Titan watches)

One installable app for phones and computers, with **13 sections**. Each inner page of your old websites is its own section, with its own link. Who sees what depends on who signs in:

| Person | Sections on their home screen |
|---|---|
| Dealer | My service status, My target |
| Salesman | Sales, Confirmation, Product showcase, New service entry, Service query, Target vs achievement, My target |
| ABM | ABM target |
| Office | Sales, Confirmation, Product showcase, Spare match, Allocation match, SDB match, New service entry, Service query, Target vs achievement, Address labels |
| Admin | All 13, plus the Admin console |

The section logic is your original code. All data goes to the **same Google Sheets through the same Apps Scripts**, so your old websites keep working as a fallback.

## What changed in 5.1

* **Sign-in for everyone (dealer, salesman, ABM, office, admin):** phone number + their own code. If both match a row in **People**, their name appears. Then:
  * Password filled in the sheet → they type it.
  * Password cell empty → they make their own, and it is written into the sheet.
* **Devices allowed** column in People: 1, 2, 3… or empty for any number. **Devices signed in** counts them by itself, and the **Devices** tab lists each phone or computer (delete a row to sign it out).
* **Sheet lock:** `apps-script/AKAI_Lock.gs` hides every tab of the HUB sheet behind a password (AD#2027_MAIN).
* **New links** for the Sales, Match, Service and Labels sheets.
* **Labels:** a *Printer adjustment* (up/down, left/right in 0.5 mm steps) and a *Print a test page* button, for A4 sheets of 16 labels (99.1 × 33.9 mm).
* **Watch animation** redrawn and smoother (60 frames a second, 90 KB).
* Works on older phones (Chrome 58+ / Safari 11+), and tries again by itself when the sheet is busy.

## What changed in 5.0

* **New look** in soft sage and white:
  * white rounded cards and one green for actions and status;
  * small coloured icons, list rows with arrows, and a bottom tab bar on phones;
  * DM Sans throughout.
* **Opening:** a white card with an animated watch (a 6-second loop, 55 KB), **AKAI DISTRIBUTORS** and **Authorised dealer**. After 2 seconds the sign-in form opens under it.
* **Home:**
  * "Good morning" or similar, then the person's name and their initials in a circle. The circle's dot shows online or offline, and tapping it opens the account.
  * A green status card: last sync time with *Sync now* for staff, or today's date with *Refresh* for dealers and the ABM.
  * Their sections as a list, then the send lists (staff only), and *Get the app*.
* **No more autofill for salesmen:** Sales, Product showcase, Target vs achievement and My target open empty, so they choose or type themselves. Dealers still get their code in My target, and the ABM still gets their name in ABM target.
* **Sign-in fix:** the cursor no longer jumps back to the first field while someone is typing the password.

Everything from 4.0 stays:
* the two-step sign-in (common code, then the person's own account in the HUB sheet);
* the account panel with *Change password* and *Sign out*;
* the role homes and section order;
* the new names *Sales* and *Confirmation*;
* offline saving and sync.

---

## 1. Set up the HUB Google Sheet (needed for accounts)

The steps are at the top of `apps-script/AKAI_Hub.gs`:

1. Open your *AKAI Hub* Google Sheet → Extensions → Apps Script.
2. Replace the main file with `AKAI_Hub.gs` and click Save.
3. Click **+** → Script, name it `AKAI_Lock`, paste `AKAI_Lock.gs`, and click Save.
4. Run `setup`. Allow access when Google asks.
   * If you used version 5.0, `setup` moves every account and password into **People** and keeps everyone signed in. The old tabs are renamed *Old Accounts* and *Old Admins*; you can delete them later.
   * Your admin row is moved too, but it has no phone or code yet. **Type your phone number and a code into your row** before you next sign in.
5. Deploy → Manage deployments → pencil → Version: *New version* → Deploy. The `/exec` link stays the same.
   (First time ever: Deploy → New deployment → Web app, *Execute as: Me*, *Who has access: Anyone*, then paste the `/exec` link into `HUB: ""` in `config.js`.)

Until the HUB link is set, the app works the old way: an access code alone signs in.

## 2. Put it online (GitHub Pages)

1. Open your repository on github.com, for example `AKAIDISTRIBUTORS_APP`.
2. Click **Add file → Upload files**. Then **drag** everything inside this folder from your computer onto the page, folders included: `core`, `modules`, `icons`, `fonts`, `apps-script` and the files beside them. Click Commit. Drag them rather than using *choose your files*, because that picker can't select folders and the app can't start without them. If a file is missing, the app names it on screen.
3. Check before moving on: the repository's front page lists `index.html` and the `core` folder side by side, not inside another folder.
4. Go to **Settings → Pages**, set Branch `main` and folder `/ (root)`, then click Save. The first time, the link is ready in 1 to 2 minutes.

`VERSION` in `config.js` is 5.0.0, so phones that already have the app show "A new version of the app is ready" with an *Update now* button.

## 3. Admin console

* **Sheet links:** the Apps Script link for each Google Sheet, with a *Check link* button.
* **Sections:** switch on or off, rename, change group or order, copy a section's own link, and give one section a different Google Sheet.
* **Access codes:** the common codes (code, name, role, active). Switch a code off to stop new sign-ins with it. People who are already signed in are blocked from the **Accounts** tab instead.
* **Roles:** tick which sections each role gets (admin, office, sales, abm, dealer).
* **Lists:** service dealers, sales executives, complaint options, job offer number, brand rows, and the challan bill offset.
* **Speed and offline:** how long lists are kept, how long to wait for a slow sheet, and how many sections stay open.
* **Backup:** download what is on this device, or a complete `config.js` built from the current settings.

## 4. Managing people (in the HUB sheet)

* **New person:** add a row in **People** with Name, Phone, Work (Dealer, Sales, ABM, Office or Admin) and Their code. Give them their code.
* **Password:** type one yourself, or leave it empty and they make their own at first sign-in.
* **Forgot password:** clear their Password cell. They make a new one at their next sign-in.
* **Devices:** type a number in *Devices allowed* (empty = any number). If you lower it, the devices used longest ago are signed out the next time they open. Devices not opened for 60 days are removed by themselves.
* **Block someone:** set *Active* to `NO`. The next time their app opens online, it signs them out.
* **Common codes (optional):** in **Access**, a person can type the common code of their kind instead of their own code.
* **Sign-in log:** every sign-in, new password, sign-out and wrong try.
* **Lock:** opening the sheet on a computer locks it and asks for the lock password. Use the *Lock* menu to unlock, lock now or change the password. It relocks itself after 20 minutes.

## 5. Install like an app

* **Windows / Mac:** in Chrome or Edge, click the install icon in the address bar, or the **Install app** button in the top bar.
* **Android:** tap **Install** on the home screen card, or Chrome's ⋮ menu → *Install app*.
* **iPhone:** in Safari, tap Share → *Add to Home Screen*.

## 6. Offline and speed

* Lists open instantly from the device and refresh in the background. The last result of every lookup is kept for when there is no internet.
* An entry submitted with no internet is saved on the device. It is sent automatically, in order, when the internet returns. *Waiting to send* on the home screen shows it.
* Up to 6 sections stay open, so switching between them is instant.
* Signing in needs internet. After that the app works offline until you sign out.

## 7. Please know

* Passwords are visible in the **People** tab, as you asked. Don't share the HUB sheet, and ask people not to reuse a banking or email password.
* The sheet lock stops people looking at your screen or phone. Anyone you share the sheet with as an editor can still show hidden tabs or download a copy, so share it with nobody. The Google Sheets phone app runs no scripts, so it shows no password box (the tabs stay hidden while locked).
* Your Apps Script links are open to anyone who has the link, just as with the old websites. The sign-in protects the app.
* *My service status* looks up by **SRF number**, so it can't open with the dealer code filled in. If your service sheet script can search by dealer code, that can be added.
* A challan made offline shows "Delivery No: PENDING (offline)". The real number appears in *Sent to Google Sheets* after it syncs.
* Font: DM Sans is a free font under the SIL Open Font License; the licence file is in the `fonts` folder.
