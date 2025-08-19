# Email Sending SaaS

A complete email sending Software-as-a-Service (SaaS) application with API key authentication, email templates, and usage tracking.

## Features

- 🔑 API Key Authentication
- 📧 Send Emails via API
- 📝 Email Templates with Variables
- 📊 Usage Tracking and Rate Limiting
- 🧑‍💼 Admin Dashboard
- 📎 Attachment Support

## Structure

```
email-sending-app-starter/
  server/
    app.js         # Main server code
    package.json   # Dependencies and scripts
    .env           # Environment configuration
    data/          # Data storage (auto-created)
  frontend/
    index.html     # Simple send form
    admin.html     # Admin dashboard
    app.js         # Frontend JavaScript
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

Edit `.env` as needed. For MailHog, defaults work.

Make sure to set an `ADMIN_TOKEN` for creating new API users.

### 3) Install & run the server

```bash
cd server
npm install
npm run dev    # or: npm start
```

Server will start at http://localhost:5001

### 4) Open the frontend

- Regular users: Open `frontend/index.html` in your browser
- Administrators: Open `frontend/admin.html` in your browser

Default API key for testing: `0123456789abcdef0123456789abcdef`

### 5) Test sending an email

Fill the form and submit. If using MailHog, check http://localhost:8025 for the message.

## Environment (.env)

```
PORT=5001
NODE_ENV=development

# CORS (comma-separated list)
ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000,file://,*

# SMTP settings
SMTP_HOST=localhost
SMTP_PORT=1025
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=

# Default From
FROM_EMAIL="Demo Sender <no-reply@example.local>"

# Admin token for API key management
ADMIN_TOKEN=admin-secret-token-123
```

## API Documentation

### Authentication

All API requests require an API key provided in the `X-API-Key` header:

```
X-API-Key: your-api-key-here
```

### Endpoints

#### `GET /api/health`

Check if the server and SMTP connection are working.

#### `POST /api/send`

Send an email.

Request body:

```json
{
  "to": [
    {
      "email": "recipient@example.com",
      "name": "Recipient Name" // optional
    }
  ],
  "subject": "Email Subject",
  "html": "<h1>HTML Content</h1>", // optional if text or templateId is provided
  "text": "Plain text content", // optional if html or templateId is provided
  "from": {
    // optional, falls back to default
    "email": "sender@example.com",
    "name": "Sender Name" // optional
  },
  "templateId": "welcome", // optional, use a predefined template
  "templateData": {
    // optional, variables for the template
    "name": "John",
    "company": "ACME Inc"
  },
  "headers": {
    // optional
    "X-Custom-Header": "value"
  },
  "attachments": [
    // optional
    {
      "filename": "document.pdf",
      "contentBase64": "base64-encoded-content",
      "contentType": "application/pdf" // optional
    }
  ]
}
```

#### `GET /api/templates`

Get a list of available email templates.

#### `GET /api/templates/:id`

Get a specific email template by ID.

#### `POST /api/templates`

Create or update an email template.

#### `GET /api/account`

Get information about your account, including usage and limits.

## Production Notes

- Use a real SMTP (SendGrid, SES, Mailgun, Postmark, Gmail SMTP for light usage).
- Set `ALLOWED_ORIGINS` to your real domains.
- Consider a queue (BullMQ/RabbitMQ) for high volume.
- Replace the file-based storage with a proper database.
- Add DKIM/SPF/DMARC on your sending domain for deliverability.
- Use a more secure authentication mechanism for admin operations.

## License

MIT
