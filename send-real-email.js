// Script to send a real email to arakash.developer@gmail.com using configured SMTP
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

async function sendRealEmail() {
  try {
    // Create transporter using settings from .env
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: String(process.env.SMTP_SECURE || "false") === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      }
    });
    
    // Verify connection
    console.log('Verifying SMTP connection...');
    await transporter.verify();
    console.log('SMTP connection verified successfully!');
    
    // Send email
    console.log('Sending real email to arakash.developer@gmail.com...');
    const info = await transporter.sendMail({
      from: `"${process.env.SMTP_USER}" <${process.env.SMTP_USER}>`,
      to: 'arakash.developer@gmail.com',
      subject: 'Hello from SMTP Server',
      text: 'Hii',
      html: '<p>Hii</p>'
    });
    
    console.log('Email sent successfully!');
    console.log('Message ID:', info.messageId);
  } catch (error) {
    console.error('Error sending email:', error);
    console.log('\nIf you see a connection error, the SMTP server may be unavailable or the credentials may be incorrect.');
    console.log('You can use the Ethereal test script (send-hi-email.js) to test without a real SMTP server.');
  }
}

sendRealEmail();
