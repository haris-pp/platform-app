// Sends emails over SMTP.
// Development: Mailpit catches every email (open http://localhost:8025).
// Production: Amazon SES SMTP settings in the server .env.

import nodemailer from 'nodemailer'

import { env } from '#/server/env'

const transport = nodemailer.createTransport({
  host: env.smtpHost,
  port: env.smtpPort,
  secure: env.smtpSecure,
  auth: env.smtpUser ? { user: env.smtpUser, pass: env.smtpPass } : undefined,
})

export async function sendMail(to: string, subject: string, html: string, text: string) {
  try {
    await transport.sendMail({ from: env.mailFrom, to, subject, html, text })
  } catch (err) {
    // Log without the email body: it contains one-time links.
    console.error(`email "${subject}" to ${to} failed:`, (err as Error).message)
    throw err
  }
}
