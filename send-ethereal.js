// Direct script to send an email using nodemailer (ES modules version)
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

async function sendEmailDirect() {
  try {
    // Create a test account for testing (ethereal email)
    const testAccount = await nodemailer.createTestAccount();
    console.log('Test account created:', testAccount.user);

    // Create transporter using the test account
    const transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass
      }
    });

    // Message options
    const mailOptions = {
      from: '"Test Sender" <sender@example.com>',
      to: 'recipient@example.com', // Replace with your recipient email
      subject: 'Direct SMTP Test Email',
      html: '<h1>Hello!</h1><p>This is a direct test email using nodemailer.</p>',
      text: 'Hello! This is a direct test email using nodemailer.'
    };

    // Send email
    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent successfully!');
    console.log('Message ID:', info.messageId);
    
    // Preview URL only works with ethereal email
    console.log('Preview URL:', nodemailer.getTestMessageUrl(info));
  } catch (error) {
    console.error('Error sending email:', error);
  }
}

// Run the function
sendEmailDirect();
