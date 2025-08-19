
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import morgan from "morgan";
import dotenv from "dotenv";
import nodemailer from "nodemailer";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// --- Middleware ---
app.use(helmet());
app.use(express.json({ limit: "1mb" }));
app.use(morgan("tiny"));

// CORS with origin whitelist
const allowed = (process.env.ALLOWED_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean);
app.use(cors({
  origin: function (origin, cb) {
    // Allow requests with no origin (like curl or file:// opened index.html)
    if (!origin) return cb(null, true);
    if (allowed.includes(origin) || allowed.includes("*")) return cb(null, true);
    return cb(new Error("Not allowed by CORS: " + origin));
  }
}));

// Basic rate limit (IP-based). Consider per-tenant in production.
const limiter = rateLimit({ windowMs: 60 * 1000, max: 60 });
app.use(limiter);

// --- Validation schema ---
const emailAddress = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(200).optional()
});

const sendSchema = z.object({
  to: z.array(emailAddress).min(1),
  subject: z.string().min(1).max(998),
  html: z.string().optional(),
  text: z.string().optional(),
  from: emailAddress.optional(),
  headers: z.record(z.string().min(1), z.string()).optional(),
  attachments: z.array(z.object({
    filename: z.string(),
    contentBase64: z.string(),
    contentType: z.string().optional()
  })).optional()
}).refine((d) => d.html || d.text, { message: "Provide html or text" });

// --- SMTP Transport ---
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: String(process.env.SMTP_SECURE || "false") === "true",
  auth: (process.env.SMTP_USER || process.env.SMTP_PASS) ? {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  } : undefined
});

app.get("/api/health", async (req, res) => {
  try {
    await transporter.verify();
    res.json({ ok: true, smtp: "ok" });
  } catch (e) {
    res.status(500).json({ ok: false, error: e?.message || String(e) });
  }
});

app.post("/api/send", async (req, res) => {
  const parsed = sendSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ ok: false, error: parsed.error.flatten() });
  }
  const data = parsed.data;
  const messageId = uuidv4();

  try {
    const fromHeader = data.from
      ? (data.from.name ? `${data.from.name} <${data.from.email}>` : data.from.email)
      : (process.env.FROM_EMAIL || "No Reply <no-reply@example.local>");

    const info = await transporter.sendMail({
      messageId,
      from: fromHeader,
      to: data.to.map(t => t.name ? `${t.name} <${t.email}>` : t.email).join(","),
      subject: data.subject,
      html: data.html,
      text: data.text,
      headers: data.headers,
      attachments: (data.attachments || []).map(a => ({
        filename: a.filename,
        content: Buffer.from(a.contentBase64, "base64"),
        contentType: a.contentType
      }))
    });

    res.json({ ok: true, id: messageId, envelope: info.envelope, response: info.response });
  } catch (err) {
    res.status(500).json({ ok: false, id: messageId, error: err?.message || String(err) });
  }
});

app.listen(PORT, () => {
  console.log(`Email API listening on :${PORT}`);
});
