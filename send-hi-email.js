// Script to send an email to arakash.developer@gmail.com
import nodemailer from 'nodemailer';

async function sendEmail() {
  try {
    // Create a test account (Ethereal Email)
    console.log('Creating test account...');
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
    
    // Send email
    console.log('Sending email to arakash.developer@gmail.com...');
    const info = await transporter.sendMail({
      from: '"Email Sender" <sender@example.com>',
      to: 'arakash.developer@gmail.com',
      subject: 'Hello from Node.js',
      text: 'Hii',
      html: '<p>Hii</p>'
    });
    
    console.log('Email sent successfully!');
    console.log('Message ID:', info.messageId);
    console.log('Preview URL:', nodemailer.getTestMessageUrl(info));
    console.log('\nNote: This is a test email using Ethereal Email. The recipient won\'t actually receive it,');
    console.log('but you can view what the email would look like at the Preview URL above.');
  } catch (error) {
    console.error('Error sending email:', error);
  }
}

sendEmail();
