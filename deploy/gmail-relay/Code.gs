/**
 * EduManage mail relay: sends the server's emails (account details for
 * teachers, students and parents) from YOUR Gmail account.
 *
 * Why: free hosts such as Render block the mail ports Gmail's SMTP uses. This
 * script runs on Google's side, under your account, and the server reaches it
 * over plain HTTPS. Free; a personal Gmail account can send about 100 emails a
 * day this way.
 *
 * Setup: see README.md next to this file. Change SECRET below to a long random
 * text and give the same text to the server as GMAIL_SCRIPT_SECRET.
 */
const SECRET = 'CHANGE-ME-to-a-long-random-text';

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (!SECRET || SECRET.indexOf('CHANGE-ME') === 0 || data.secret !== SECRET) return answer({ ok: false, error: 'not allowed' });
    if (!data.to || !data.subject) return answer({ ok: false, error: 'to and subject are required' });
    GmailApp.sendEmail(data.to, data.subject, data.text || '', {
      htmlBody: data.html || undefined,
      name: data.name || undefined,
    });
    return answer({ ok: true });
  } catch (err) {
    return answer({ ok: false, error: String(err) });
  }
}

/** Opening the script's address in a browser: shows that it is deployed (sends nothing). */
function doGet() {
  return answer({ ok: true, relay: 'EduManage', remainingToday: MailApp.getRemainingDailyQuota() });
}

function answer(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
