const nodemailer = require("nodemailer");

const BRAND_COLOR = "#2563eb"; // Modern blue theme
const BRAND_NAME = "Sule Platform";
const EMAIL_FROM_NAME = "Verification from Sule";

const createTransporter = () => {
  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD,
    },
  });
};

const emailWrapper = (title, content) => `
  <div style="font-family: 'Segoe UI', Roboto, Arial, sans-serif; background-color: #f3f4f6; padding: 40px 0;">
    <div style="max-width: 640px; margin: auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 5px 25px rgba(0, 0, 0, 0.08);">
      
      <!-- Title -->
      <div style="padding: 25px 30px; border-bottom: 1px solid #e5e7eb; text-align: center;">
        <h2 style="color: ${BRAND_COLOR}; margin: 0; font-size: 20px;">${title}</h2>
      </div>
      
      <!-- Body Content -->
      <div style="padding: 30px; color: #374151; line-height: 1.7; font-size: 15px;">
        ${content}
      </div>
      
      <!-- Footer -->
      <div style="background: #f9fafb; padding: 16px; text-align: center; font-size: 13px; color: #6b7280;">
        <p style="margin: 0;">© ${new Date().getFullYear()} ${BRAND_NAME}. All rights reserved.</p>
      </div>
    </div>
  </div>
`;

const sendEmail = async ({ to, subject, html }) => {
  const transporter = createTransporter();
  const mailOptions = {
    from: `"${EMAIL_FROM_NAME}" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html,
  };
  await transporter.sendMail(mailOptions);
};

// Blue‑themed OTP Email
const sendOTPEmail = async (to, otp, type) => {
  const html = emailWrapper(
    "Your Verification Code",
    `
      <p style="text-align:center;">Use the following code to verify your account:</p>
      <div style="background-color: #eff6ff; padding: 22px; text-align: center; border-radius: 10px; border: 1px dashed ${BRAND_COLOR}; margin: 15px 0;">
        <h1 style="color: ${BRAND_COLOR}; font-size: 36px; letter-spacing: 6px; margin: 0;">${otp}</h1>
      </div>
      <p style="text-align:center; margin-top: 10px; color: #374151;">
        This code is valid for <strong>3 minutes</strong>.<br/>
        Please keep it confidential.
      </p>
    `
  );
  return sendEmail({
    to,
    subject: type === "forgot-password" ? "Password Reset Verification" : "Verification from Sule Platform",
    html,
  });
};

module.exports = { sendOTPEmail };
