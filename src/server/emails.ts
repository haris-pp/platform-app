// Email texts. Kept short and plain so they display well in every mail app.

function layout(title: string, body: string, buttonText: string, url: string) {
  return `<!doctype html>
<html><body style="margin:0;background:#fcfaf8;font-family:Arial,Helvetica,sans-serif;color:#1c2024">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e8e4df;border-radius:12px">
<tr><td style="padding:32px">
<p style="margin:0 0 24px;font-size:14px;font-weight:bold;letter-spacing:2px;color:#cc4e00">FINKHOZ PLATFORM</p>
<h1 style="margin:0 0 16px;font-size:22px">${title}</h1>
<p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#484848">${body}</p>
<a href="${url}" style="display:inline-block;background:#f76b15;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:8px">${buttonText}</a>
<p style="margin:24px 0 0;font-size:13px;line-height:1.6;color:#6b6b6b">If the button does not work, copy this link into your browser:<br>
<span style="word-break:break-all">${url}</span></p>
</td></tr></table>
<p style="margin:16px 0 0;font-size:12px;color:#8a8a8a">You received this email because of an action on platform.finkhoz.com. If it wasn't you, ignore it.</p>
</td></tr></table></body></html>`
}

function escape(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}

export function verifyEmail(name: string, url: string) {
  return {
    subject: 'Verify your email for the Finkhoz Platform',
    html: layout(
      `Hi ${escape(name)}, please verify your email`,
      'Click the button below to confirm your email address. The link is valid for 1 hour.',
      'Verify email',
      url,
    ),
    text: `Hi ${name},\n\nConfirm your email address for the Finkhoz Platform:\n${url}\n\nThe link is valid for 1 hour.`,
  }
}

export function resetPassword(name: string, url: string) {
  return {
    subject: 'Reset your Finkhoz Platform password',
    html: layout(
      `Hi ${escape(name)}, reset your password`,
      'Click the button below to choose a new password. The link is valid for 1 hour.',
      'Choose a new password',
      url,
    ),
    text: `Hi ${name},\n\nChoose a new password for the Finkhoz Platform:\n${url}\n\nThe link is valid for 1 hour.`,
  }
}

export function accountApproved(name: string, url: string) {
  return {
    subject: 'Your Finkhoz Platform account is approved',
    html: layout(
      `Hi ${escape(name)}, your account is approved`,
      'You can now create projects, API keys and add the IP addresses of your servers.',
      'Open the dashboard',
      url,
    ),
    text: `Hi ${name},\n\nYour Finkhoz Platform account is approved. You can now create projects, API keys and add your server IPs:\n${url}`,
  }
}

export function ipReviewed(name: string, ip: string, approved: boolean, url: string) {
  const verdict = approved ? 'approved' : 'not approved'
  return {
    subject: `IP address ${ip} ${verdict}`,
    html: layout(
      `Hi ${escape(name)}, IP ${escape(ip)} was ${verdict}`,
      approved
        ? 'API calls from this address are now accepted (within a few seconds).'
        : 'API calls from this address will not be accepted. Contact Finkhoz if you think this is a mistake.',
      'Open the dashboard',
      url,
    ),
    text: `Hi ${name},\n\nIP address ${ip} was ${verdict}.\n${url}`,
  }
}
