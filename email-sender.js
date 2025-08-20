// SMTP Email Sender - Multiple Options
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import readline from 'readline';
import { promisify } from 'util';

// Load environment variables
dotenv.config();

// Create readline interface
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});
const question = promisify(rl.question).bind(rl);

async function main() {
  console.log('===== Email Sender =====');
  console.log('1. Send using Ethereal Email (testing only)');
  console.log('2. Send using configured SMTP server from .env');
  console.log('3. Send using Gmail SMTP');
  console.log('4. Send using custom SMTP server');
  console.log('5. Exit');
  
  const choice = await question('\nEnter your choice (1-5): ');
  
  switch (choice) {
    case '1':
      await sendEtherealEmail();
      break;
    case '2':
      await sendConfiguredEmail();
      break;
    case '3':
      await sendGmailEmail();
      break;
    case '4':
      await sendCustomEmail();
      break;
    case '5':
      console.log('Exiting...');
      rl.close();
      return;
    default:
      console.log('Invalid choice. Please try again.');
      rl.close();
      return main();
  }
  
  rl.close();
}

async function sendEtherealEmail() {
  try {
    // Create test account
    console.log('Creating Ethereal test account...');
    const testAccount = await nodemailer.createTestAccount();
    
    // Create transporter
    const transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass
      }
    });
    
    // Email options
    const to = await question('Enter recipient email: ');
    const subject = await question('Enter subject: ');
    const text = await question('Enter email text: ');
    
    // Send email
    const info = await transporter.sendMail({
      from: `"Test Sender" <${testAccount.user}>`,
      to,
      subject,
      text,
      html: `<p>${text}</p>`
    });
    
    console.log('Email sent successfully!');
    console.log('Message ID:', info.messageId);
    console.log('Preview URL:', nodemailer.getTestMessageUrl(info));
  } catch (error) {
    console.error('Error sending email:', error);
  }
}

async function sendConfiguredEmail() {
  try {
    // Create transporter using settings from .env
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: String(process.env.SMTP_SECURE || "false") === "true",
      auth: process.env.SMTP_USER || process.env.SMTP_PASS
        ? {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          }
        : undefined,
    });
    
    // Verify connection
    await transporter.verify();
    console.log('SMTP connection verified with configured server!');
    console.log(`Using SMTP server: ${process.env.SMTP_HOST}:${process.env.SMTP_PORT}`);
    
    // Email options
    const to = await question('Enter recipient email: ');
    const subject = await question('Enter subject: ');
    const text = await question('Enter email text: ');
    
    const fromEmail = process.env.SMTP_USER || 'no-reply@example.com';
    const fromName = await question(`Enter sender name (default: "Sender"): `) || 'Sender';
    
    // Send email
    const info = await transporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to,
      subject,
      text,
      html: `<p>${text}</p>`
    });
    
    console.log('Email sent successfully!');
    console.log('Message ID:', info.messageId);
  } catch (error) {
    console.error('Error sending email:', error);
    console.log('Check your .env file for correct SMTP settings.');
  }
}

async function sendGmailEmail() {
  try {
    const email = await question('Enter your Gmail address: ');
    const appPassword = await question('Enter your Gmail app password (not your regular password): ');
    
    // Create transporter
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: {
        user: email,
        pass: appPassword
      }
    });
    
    // Verify connection
    await transporter.verify();
    console.log('Gmail SMTP connection verified!');
    
    // Email options
    const to = await question('Enter recipient email: ');
    const subject = await question('Enter subject: ');
    const text = await question('Enter email text: ');
    
    // Send email
    const info = await transporter.sendMail({
      from: `"Sender" <${email}>`,
      to,
      subject,
      text,
      html: `<p>${text}</p>`
    });
    
    console.log('Email sent successfully!');
    console.log('Message ID:', info.messageId);
  } catch (error) {
    console.error('Error sending email:', error);
  }
}

async function sendCustomEmail() {
  try {
    const host = await question('Enter SMTP server host: ');
    const port = await question('Enter SMTP server port (usually 25, 465, or 587): ');
    const secure = (await question('Use secure connection? (y/n): ')).toLowerCase() === 'y';
    const user = await question('Enter SMTP username: ');
    const pass = await question('Enter SMTP password: ');
    
    // Create transporter
    const transporter = nodemailer.createTransport({
      host,
      port: parseInt(port),
      secure,
      auth: {
        user,
        pass
      }
    });
    
    // Verify connection
    await transporter.verify();
    console.log('SMTP connection verified!');
    
    // Email options
    const from = await question('Enter sender email: ');
    const fromName = await question('Enter sender name: ');
    const to = await question('Enter recipient email: ');
    const subject = await question('Enter subject: ');
    const text = await question('Enter email text: ');
    
    // Send email
    const info = await transporter.sendMail({
      from: `"${fromName}" <${from}>`,
      to,
      subject,
      text,
      html: `<p>${text}</p>`
    });
    
    console.log('Email sent successfully!');
    console.log('Message ID:', info.messageId);
  } catch (error) {
    console.error('Error sending email:', error);
  }
}

// Run the main function
main().catch(console.error);
