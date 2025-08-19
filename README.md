
# Email Sending App (Full Starter)

A minimal, production‑friendly starter to send emails via your own backend (Express + Nodemailer) with a simple HTML form frontend.

## Features
- Express API: `POST /api/send` to send emails
- Validation with Zod
- CORS with origin whitelist
- Basic rate limiting & security headers
- Environment-based SMTP (works with any provider)
- MailHog support for local testing

## Structure
```
email-sending-app-starter/
  server/
    src/
      app.js
    .env.example
    package.json
  frontend/
    index.html
    app.js
```

## Quick Start

### 1) SMTP for Local Dev (MailHog - recommended)
Run MailHog locally (captures emails in a web UI):

- **Docker**:
  ```bash
  docker run -d --name mailhog -p 1025:1025 -p 8025:8025 mailhog/mailhog
  ```
  SMTP: `localhost:1025`, Web UI: http://localhost:8025

### 2) Configure the server
Copy `.env.example` to `.env` and update values:

```bash
cd server
cp .env.example .env
```

Edit `.env` as needed. For MailHog, defaults work.

### 3) Install & run the server
```bash
cd server
npm install
npm run dev    # or: npm start
```
Server will start at http://localhost:5000

### 4) Open the frontend
Simply open `frontend/index.html` in your browser (or serve it via any static server).
By default it POSTs to `http://localhost:5000/api/send`.

### 5) Test a send
Fill the form and submit. If using MailHog, check http://localhost:8025 for the message.

## Environment (.env)
```
PORT=5000
NODE_ENV=development

# CORS (comma-separated list)
ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000,file://

# SMTP settings
SMTP_HOST=localhost
SMTP_PORT=1025
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=

# Default From
FROM_EMAIL="Demo Sender <no-reply@example.local>"
```

## Production Notes
- Use a real SMTP (SendGrid, SES, Mailgun, Postmark, Gmail SMTP for light usage).
- Set `ALLOWED_ORIGINS` to your real domains.
- Consider a queue (BullMQ/RabbitMQ) for high volume.
- Add DKIM/SPF/DMARC on your sending domain for deliverability.
- Never expose SMTP credentials to the frontend—credentials stay on the server.

## API
`POST /api/send`

Request JSON:
```json
{
  "to": [{"email":"user@example.com", "name":"User"}],
  "subject": "Hello",
  "html": "<h1>Hi</h1>",
  "text": "Hi",
  "from": {"email":"no-reply@example.com","name":"Your App"},
  "headers": {"X-Campaign":"welcome"},
  "attachments": [{
    "filename":"readme.txt",
    "contentBase64":"SGVsbG8h",
    "contentType":"text/plain"
  }]
}
```

Response:
```json
{ "ok": true, "id": "message-id-uuid" }
```

## License
MIT
