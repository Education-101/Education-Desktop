# Gmail relay (Google Apps Script)

Lets the online server send email **from your Gmail** even though Render's free
plan blocks the mail ports. The script runs under your Google account; the
server calls it over HTTPS with a shared secret.

## Set up (once, about 5 minutes)

1. Open <https://script.google.com> signed in with the Gmail account that should send
   the emails, and click **New project**. Name it `EduManage mail relay`.
2. Replace everything in `Code.gs` with the contents of [`Code.gs`](Code.gs).
3. Change the `SECRET` line to a long random text (for example 40 letters and digits).
   Keep it: the server needs the same text.
4. Click **Deploy → New deployment**, choose the type **Web app**, and set
   - *Execute as*: **Me**
   - *Who has access*: **Anyone**

   then **Deploy**. Google asks you to authorise the script to send email as you:
   allow it (on "Google hasn't verified this app", click *Advanced → Go to … (unsafe)*;
   it is your own script).
5. Copy the **Web app URL** (it ends with `/exec`).

Opening that URL in a browser shows `{"ok":true,"relay":"EduManage",...}` and how
many emails you can still send today.

## Server settings

| Setting | Value |
|---|---|
| `GMAIL_SCRIPT_URL` | the Web app URL from step 5 |
| `GMAIL_SCRIPT_SECRET` | the secret from step 3 |
| `MAIL_FROM` | `EduManage <your-address@gmail.com>` (the name shown as sender) |

## Notes

- A personal Gmail account can send about **100 emails a day** through Apps Script
  (Google Workspace accounts: 1,500).
- If you change the script, use **Deploy → Manage deployments → Edit → New version**
  so the same URL keeps working.
- Never put the secret in the repository; it only goes into the script and the
  server's settings.
