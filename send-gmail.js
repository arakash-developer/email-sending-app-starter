// Script to send an email using Gmail SMTP
import nodemailer from 'nodemailer';
import readline from 'readline';
import { promisify } from 'util';

// Create readline interface for user input
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});
const question = promisify(rl.question).bind(rl);

async function sendGmailEmail() {
  try {
    console.log('=== Send Email using Gmail SMTP ===');
    console.log('Note: You need a Gmail account and an App Password');
    console.log('To create an App Password:');
    console.log('1. Go to your Google Account > Security');
    console.log('2. Under "Signing in to Google", select 2-Step Verification');
    console.log('3. At the bottom of the page, select App passwords');
    console.log('4. Create a new App Password for "Mail" and "Other (Custom name)"\n');
    
    const email = await question('Enter your Gmail address: ');
    const appPassword = await question('Enter your Gmail App Password: ');
    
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
    console.log('\nVerifying SMTP connection...');
    await transporter.verify();
    console.log('SMTP connection verified successfully!');
    
    // Send email
    console.log('Sending email to arakash.developer@gmail.com...');
    const info = await transporter.sendMail({
      from: `"${email}" <${email}>`,
      to: 'arakash.developer@gmail.com',
      subject: 'Hello from Gmail SMTP',
      text: 'Hii',
      html: '<p>Hii</p>'
    });
    
    console.log('Email sent successfully!');
    console.log('Message ID:', info.messageId);
  } catch (error) {
    console.error('Error sending email:', error);
  } finally {
    rl.close();
  }
}

sendGmailEmail();
