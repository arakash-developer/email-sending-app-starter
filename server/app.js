import cors from "cors";
import crypto from "crypto";
import dotenv from "dotenv";
import express from "express";
import rateLimit from "express-rate-limit";
import fs from "fs/promises";
import helmet from "helmet";
import morgan from "morgan";
import nodemailer from "nodemailer";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { z } from "zod";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// --- Middleware ---
app.use(helmet());
app.use(express.json({ limit: "1mb" }));
app.use(morgan("tiny"));

// CORS with origin whitelist
const allowed = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
app.use(
  cors({
    origin: function (origin, cb) {
      // Allow requests with no origin (like curl or file:// opened index.html)
      if (!origin) return cb(null, true);
      if (allowed.includes(origin) || allowed.includes("*"))
        return cb(null, true);
      return cb(new Error("Not allowed by CORS: " + origin));
    },
  })
);

// Basic rate limit (IP-based). Consider per-tenant in production.
const limiter = rateLimit({ windowMs: 60 * 1000, max: 60 });
app.use(limiter);

// API Key Authentication middleware
const authenticateApiKey = async (req, res, next) => {
  const apiKey = req.headers["x-api-key"];

  if (!apiKey) {
    return res.status(401).json({ ok: false, error: "API key is required" });
  }

  try {
    // In a real app, this would check against a database
    // For demo, we'll use a simple in-memory storage or file
    const apiKeys = await getApiKeys();
    const user = apiKeys.find((user) => user.apiKey === apiKey);

    if (!user) {
      return res.status(401).json({ ok: false, error: "Invalid API key" });
    }

    // Add user data to request object
    req.user = user;

    // Check if user exceeded their daily limit
    if (user.usageToday >= user.dailyLimit) {
      return res.status(429).json({
        ok: false,
        error: "Daily email limit exceeded",
        limit: user.dailyLimit,
        usage: user.usageToday,
      });
    }

    next();
  } catch (error) {
    console.error("Authentication error:", error);
    return res.status(500).json({ ok: false, error: "Authentication error" });
  }
};

// In-memory storage (replace with database in production)
let apiKeysCache = null;

// Get API keys (in a real app, this would be from a database)
async function getApiKeys() {
  if (apiKeysCache) return apiKeysCache;

  try {
    // Try to read from file
    const dataDir = path.join(process.cwd(), "data");
    await fs.mkdir(dataDir, { recursive: true });
    const filePath = path.join(dataDir, "apiKeys.json");

    try {
      const data = await fs.readFile(filePath, "utf8");
      apiKeysCache = JSON.parse(data);
    } catch (err) {
      // If file doesn't exist or is invalid, create default data
      apiKeysCache = [
        {
          id: "1",
          name: "Demo User",
          email: "demo@example.com",
          apiKey: "0123456789abcdef0123456789abcdef",
          dailyLimit: 100,
          usageToday: 0,
          lastResetDate: new Date().toISOString().split("T")[0],
        },
      ];
      await fs.writeFile(filePath, JSON.stringify(apiKeysCache, null, 2));
    }

    // Reset usage counters if needed
    const today = new Date().toISOString().split("T")[0];
    let needsUpdate = false;

    apiKeysCache = apiKeysCache.map((user) => {
      if (user.lastResetDate !== today) {
        needsUpdate = true;
        return {
          ...user,
          usageToday: 0,
          lastResetDate: today,
        };
      }
      return user;
    });

    if (needsUpdate) {
      await fs.writeFile(filePath, JSON.stringify(apiKeysCache, null, 2));
    }

    return apiKeysCache;
  } catch (error) {
    console.error("Error getting API keys:", error);
    return [];
  }
}

// Update API key usage
async function updateApiKeyUsage(userId) {
  try {
    const apiKeys = await getApiKeys();
    const userIndex = apiKeys.findIndex((u) => u.id === userId);

    if (userIndex >= 0) {
      apiKeys[userIndex].usageToday += 1;

      const filePath = path.join(process.cwd(), "data", "apiKeys.json");
      await fs.writeFile(filePath, JSON.stringify(apiKeys, null, 2));
      apiKeysCache = apiKeys;
    }
  } catch (error) {
    console.error("Error updating API key usage:", error);
  }
}

// --- Validation schema ---
const emailAddress = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(200).optional(),
});

const sendSchema = z
  .object({
    to: z.array(emailAddress).min(1),
    subject: z.string().min(1).max(998),
    html: z.string().optional(),
    text: z.string().optional(),
    from: emailAddress.optional(),
    headers: z.record(z.string().min(1), z.string()).optional(),
    attachments: z
      .array(
        z.object({
          filename: z.string(),
          contentBase64: z.string(),
          contentType: z.string().optional(),
        })
      )
      .optional(),
    templateId: z.string().optional(),
    templateData: z.record(z.string(), z.any()).optional(),
  })
  .refine((d) => d.html || d.text || d.templateId, {
    message: "Provide html, text, or templateId",
  });

// --- Email Templates ---
async function getEmailTemplates() {
  try {
    const dataDir = path.join(process.cwd(), "data");
    await fs.mkdir(dataDir, { recursive: true });
    const filePath = path.join(dataDir, "emailTemplates.json");

    try {
      const data = await fs.readFile(filePath, "utf8");
      return JSON.parse(data);
    } catch (err) {
      // If file doesn't exist or is invalid, create default templates
      const defaultTemplates = {
        welcome: {
          id: "welcome",
          name: "Welcome Email",
          subject: "Welcome to {{company}}!",
          html: "<h1>Welcome to {{company}}!</h1><p>Hello {{name}},</p><p>Thank you for signing up. We are excited to have you!</p>",
          text: "Welcome to {{company}}!\n\nHello {{name}},\n\nThank you for signing up. We are excited to have you!",
        },
        "password-reset": {
          id: "password-reset",
          name: "Password Reset",
          subject: "Password Reset Request",
          html: '<h1>Password Reset</h1><p>Hello {{name}},</p><p>Click the link below to reset your password:</p><p><a href="{{resetLink}}">Reset Password</a></p>',
          text: "Password Reset\n\nHello {{name}},\n\nClick the link below to reset your password:\n\n{{resetLink}}",
        },
        invoice: {
          id: "invoice",
          name: "Invoice",
          subject: "Invoice #{{invoiceNumber}}",
          html: "<h1>Invoice #{{invoiceNumber}}</h1><p>Hello {{name}},</p><p>Your invoice for {{amount}} is due on {{dueDate}}.</p>",
          text: "Invoice #{{invoiceNumber}}\n\nHello {{name}},\n\nYour invoice for {{amount}} is due on {{dueDate}}.",
        },
      };

      await fs.writeFile(filePath, JSON.stringify(defaultTemplates, null, 2));
      return defaultTemplates;
    }
  } catch (error) {
    console.error("Error getting email templates:", error);
    return {};
  }
}

// Process template with data
function processTemplate(template, data) {
  let { subject, html, text } = template;

  // Replace variables in the subject, HTML, and text
  Object.entries(data || {}).forEach(([key, value]) => {
    const regex = new RegExp(`{{${key}}}`, "g");
    if (subject) subject = subject.replace(regex, value);
    if (html) html = html.replace(regex, value);
    if (text) text = text.replace(regex, value);
  });

  return { subject, html, text };
}

// --- SMTP Transport ---
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: String(process.env.SMTP_SECURE || "false") === "true",
  auth:
    process.env.SMTP_USER || process.env.SMTP_PASS
      ? {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        }
      : undefined,
});

app.get("/api/health", async (req, res) => {
  try {
    await transporter.verify();
    res.json({ ok: true, smtp: "ok" });
  } catch (e) {
    res.status(500).json({ ok: false, error: e?.message || String(e) });
  }
});

// API Routes
app.post("/api/send", authenticateApiKey, async (req, res) => {
  const parsed = sendSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ ok: false, error: parsed.error.flatten() });
  }
  const data = parsed.data;
  const messageId = uuidv4();

  try {
    let { subject, html, text } = data;

    // Process template if templateId is provided
    if (data.templateId) {
      const templates = await getEmailTemplates();
      const template = templates[data.templateId];

      if (!template) {
        return res.status(400).json({
          ok: false,
          error: `Template with id '${data.templateId}' not found`,
        });
      }

      const processed = processTemplate(template, data.templateData || {});
      subject = processed.subject || subject;
      html = processed.html || html;
      text = processed.text || text;
    }

    const fromHeader = data.from
      ? data.from.name
        ? `${data.from.name} <${data.from.email}>`
        : data.from.email
      : process.env.FROM_EMAIL || "No Reply <no-reply@example.local>";

    const info = await transporter.sendMail({
      messageId,
      from: fromHeader,
      to: data.to
        .map((t) => (t.name ? `${t.name} <${t.email}>` : t.email))
        .join(","),
      subject: subject,
      html: html,
      text: text,
      headers: data.headers,
      attachments: (data.attachments || []).map((a) => ({
        filename: a.filename,
        content: Buffer.from(a.contentBase64, "base64"),
        contentType: a.contentType,
      })),
    });

    // Update API key usage
    await updateApiKeyUsage(req.user.id);

    res.json({
      ok: true,
      messageId,
      accepted: info.accepted,
      rejected: info.rejected,
    });
  } catch (e) {
    console.error("Email sending error:", e);
    res.status(500).json({
      ok: false,
      error: e?.message || String(e),
    });
  }
});

// Get available templates
app.get("/api/templates", authenticateApiKey, async (req, res) => {
  try {
    const templates = await getEmailTemplates();

    // Return template metadata without full HTML/text content
    const templateMetadata = Object.values(templates).map(
      ({ id, name, subject }) => ({
        id,
        name,
        subject,
      })
    );

    res.json({ ok: true, templates: templateMetadata });
  } catch (e) {
    console.error("Template error:", e);
    res.status(500).json({
      ok: false,
      error: e?.message || String(e),
    });
  }
});

// Get a specific template
app.get("/api/templates/:id", authenticateApiKey, async (req, res) => {
  try {
    const templates = await getEmailTemplates();
    const template = templates[req.params.id];

    if (!template) {
      return res.status(404).json({
        ok: false,
        error: `Template with id '${req.params.id}' not found`,
      });
    }

    res.json({ ok: true, template });
  } catch (e) {
    console.error("Template error:", e);
    res.status(500).json({
      ok: false,
      error: e?.message || String(e),
    });
  }
});

// Create/update a template
app.post("/api/templates", authenticateApiKey, async (req, res) => {
  try {
    const templateSchema = z
      .object({
        id: z.string().min(1),
        name: z.string().min(1),
        subject: z.string().min(1),
        html: z.string().optional(),
        text: z.string().optional(),
      })
      .refine((data) => data.html || data.text, {
        message: "At least one of 'html' or 'text' must be provided",
      });

    const parsed = templateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ ok: false, error: parsed.error.flatten() });
    }

    const template = parsed.data;
    const templates = await getEmailTemplates();

    templates[template.id] = template;

    const dataDir = path.join(process.cwd(), "data");
    await fs.mkdir(dataDir, { recursive: true });
    const filePath = path.join(dataDir, "emailTemplates.json");
    await fs.writeFile(filePath, JSON.stringify(templates, null, 2));

    res.json({ ok: true, template });
  } catch (e) {
    console.error("Template error:", e);
    res.status(500).json({
      ok: false,
      error: e?.message || String(e),
    });
  }
});

// Get API key info
app.get("/api/account", authenticateApiKey, async (req, res) => {
  try {
    const { apiKey, ...userInfo } = req.user;

    res.json({
      ok: true,
      user: userInfo,
    });
  } catch (e) {
    console.error("Account error:", e);
    res.status(500).json({
      ok: false,
      error: e?.message || String(e),
    });
  }
});

// Generate a new API key (admin only in a real app)
app.post("/api/keys", async (req, res) => {
  try {
    // This would have proper authentication in a real app
    // Here, we'll use a simple admin token for demo
    const adminToken = req.headers["x-admin-token"];

    if (adminToken !== process.env.ADMIN_TOKEN) {
      return res.status(401).json({ ok: false, error: "Unauthorized" });
    }

    const userSchema = z.object({
      name: z.string().min(1),
      email: z.string().email(),
      dailyLimit: z.number().int().positive().default(100),
    });

    const parsed = userSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ ok: false, error: parsed.error.flatten() });
    }

    const userData = parsed.data;
    const apiKey = crypto.randomBytes(16).toString("hex");
    const today = new Date().toISOString().split("T")[0];

    const apiKeys = await getApiKeys();
    const newUser = {
      id: uuidv4(),
      name: userData.name,
      email: userData.email,
      apiKey,
      dailyLimit: userData.dailyLimit,
      usageToday: 0,
      lastResetDate: today,
    };

    apiKeys.push(newUser);

    const filePath = path.join(process.cwd(), "data", "apiKeys.json");
    await fs.writeFile(filePath, JSON.stringify(apiKeys, null, 2));
    apiKeysCache = apiKeys;

    // Don't return the API key in the response for security
    const { apiKey: newApiKey, ...userInfo } = newUser;

    res.json({
      ok: true,
      user: userInfo,
      apiKey: newApiKey, // Only return the API key once when generated
    });
  } catch (e) {
    console.error("API key generation error:", e);
    res.status(500).json({
      ok: false,
      error: e?.message || String(e),
    });
  }
});

// Serve static frontend in production
if (process.env.NODE_ENV === "production") {
  // Serve static files
  app.use(express.static("../frontend"));

  // For any routes not matched, send the index.html
  app.get("*", (req, res) => {
    res.sendFile("index.html", { root: "../frontend" });
  });
}

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
