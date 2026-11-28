import nodemailer from "nodemailer";
import { env } from "../config/env.js";
const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        type: "OAuth2",
        user: env.EMAIL_USER,
        clientId: env.CLIENT_ID,
        clientSecret: env.CLIENT_SECRET,
        refreshToken: env.REFRESH_TOKEN,
    },
});
// Verify the connection configuration
transporter.verify()
    .then(() => console.log("Email server is ready to send messages"))
    .catch((error) => console.error("Error connecting to email server:", error));
// Function to send email
const sendEmail = async (to, subject, text, html) => {
    try {
        const info = await transporter.sendMail({
            from: `"Your Name" <${env.EMAIL_USER}>`, // sender address
            to, // list of receivers
            subject, // Subject line
            text, // plain text body
            html, // html body
        });
        console.log("Message sent: %s", info.messageId);
        console.log("Preview URL: %s", nodemailer.getTestMessageUrl(info));
    }
    catch (error) {
        console.error("Error sending email:", error);
    }
};
const sendRegistrationEmail = async (userEmail, name) => {
    const subject = "Welcome to Backend Ledger";
    const text = `Hello ${name}, \n\n we are excieted to have you onboard on this journery`;
    const html = `<p> Hello ${name}.</p> <p> Thank you for registering</p>`;
    await sendEmail(userEmail, subject, text, html);
};
async function sendTransactionEmail(userEmail, name, amount, toAccount) {
    const subject = "Transaction successful";
    const text = `Hello ${name},\n\n Your transaction of $${amount} to account ${toAccount} was sucessfull`;
    const html = `<p>Hello ${name},</p><p>Your transaction of $${amount} to account ${toAccount} was successfull`;
    await sendEmail(userEmail, subject, text, html);
}
async function sendTransactionFailureEmail(userEmail, name, amount, toAccount) {
    const subject = "Transaction Failed";
    const text = `Hello ${name},\n\n Your transaction of $${amount} to account ${toAccount} failed`;
    const html = `<p>Hello ${name},</p><p>Your transaction of $${amount} to account ${toAccount} failed`;
    await sendEmail(userEmail, subject, text, html);
}
export { sendRegistrationEmail, sendTransactionEmail, sendTransactionFailureEmail, };
//# sourceMappingURL=email.service.js.map