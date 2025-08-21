"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.acceptConfirmationWithdrawRequest = exports.sendWithdrawRequestedEmail = exports.acceptConfirmationDepositRequest = exports.sendDepositRequestedEmail = exports.sendEmail = exports.generateUserId = void 0;
const user_model_1 = require("./user.model");
const nodemailer_1 = __importDefault(require("nodemailer"));
const findLastUserId = () => __awaiter(void 0, void 0, void 0, function* () {
    const lastuser = yield user_model_1.User.findOne({ role: "user" })
        .sort({ createdAt: -1 })
        .lean();
    return lastuser === null || lastuser === void 0 ? void 0 : lastuser.userId;
});
const generateUserId = (payload) => __awaiter(void 0, void 0, void 0, function* () {
    let currentId = "0000"; // Set a default starting value
    const lastStudentId = yield findLastUserId();
    let fname = payload.firstName.toLowerCase(); // Convert to lowercase to avoid case sensitivity issues
    let lname = payload.lastName.toLowerCase(); // Convert to lowercase to avoid case sensitivity issues
    // Limit first name and last name to first 3 and last 3 characters, respectively
    fname = fname.substring(0, 3);
    lname = lname.substring(Math.max(0, lname.length - 3));
    let lastNumber = 0; // Initialize lastNumber to handle NaN case
    if (lastStudentId) {
        const lastIdSubstring = lastStudentId.substring(fname.length + lname.length); // Get the numeric part
        lastNumber = parseInt(lastIdSubstring, 10);
    }
    // If lastNumber is NaN or not a number, default it to 0
    if (isNaN(lastNumber)) {
        lastNumber = 0;
    }
    const nextNumber = lastNumber + 1;
    currentId = nextNumber.toString().padStart(4, "0");
    return `${fname}${lname}${currentId}`;
});
exports.generateUserId = generateUserId;
// Configure Nodemailer with your SMTP settings
// const transporter = nodemailer.createTransport({
//   host: "mail.qatarappliancefix.com", // Your domain’s SMTP server
//   port: 465, // Port for SSL
//   secure: true, // Use SSL since port 465 is for SSL
//   auth: {
//     user: "trxgold@qatarappliancefix.com", // Your email address
//     pass: "d)%^lfAirloB", // Your email account password
//   },
// });
// Configure Nodemailer with your SMTP settings new
const transporter = nodemailer_1.default.createTransport({
    host: "mail.qatarappliancefix.com", // Your domain’s SMTP server
    port: 465, // Port for SSL
    secure: true, // Use SSL since port 465 is for SSL
    auth: {
        user: "trxgold@qatarappliancefix.com", // Your email address
        pass: "d)%^lfAirloB", // Your email account password
    },
});
// Function to send an email
const sendEmail = (code, email) => __awaiter(void 0, void 0, void 0, function* () {
    const mailOptions = {
        from: '"Trx Gold" <trxgold@qatarappliancefix.com>', // Sender address
        to: email, // Recipient email address
        subject: "Email Verify", // Subject line
        html: `
       <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
  <!-- Show the logo image -->
  <div style="text-align: center; margin-bottom: 10px;">
    <img src="https://i.ibb.co/427CNYf/logo-main.png" alt="Trx Gold Logo" style="max-width: 200px;" />
  </div>
  
  <h2 style="color: #0066cc; text-align: center;">Your Verification Code</h2>
  <p>Hi there,</p>
  <p>Thank you for registering with <strong>Trx Gold</strong>. To complete your registration, please use the verification code below:</p>
  <p style="font-size: 18px; font-weight: bold; text-align: center; color: #000;">${code}</p>
  <p>Please note that this code is valid for 30 minutes.</p>
  <p>If you did not request this code, please ignore this email.</p>
  <p>Best regards,<br><strong>Trx Gold Team</strong><br></p>
  
  <!-- Call-to-action button -->
  <div style="text-align: center; margin-top: 20px;">
    <a href="https://trx-gold.com/auth/verify-email" style="background-color: #0066cc; color: #fff; padding: 10px 20px; text-decoration: none; border-radius: 4px;">Visit Our Website</a>
  </div>
  
  <p style="font-size: 12px; color: #999; text-align: center; margin-top: 20px;">&copy; 2024 Trx Gold. All rights reserved.</p>
</div>

    `, // HTML body for the email
    };
    try {
        yield transporter.sendMail(mailOptions);
    }
    catch (error) {
        console.error("Error sending email:", error);
        throw new Error("Failed to send email");
    }
});
exports.sendEmail = sendEmail;
const sendDepositRequestedEmail = (name, email, depositAmount) => __awaiter(void 0, void 0, void 0, function* () {
    const mailOptions = {
        from: '"Trx Gold" <trxgold@qatarappliancefix.com>', // Sender address
        to: "trxgold6@gmail.com", // Admin email
        subject: "New Deposit Request - Trx Gold", // Subject line
        html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px; background-color: #f9f9f9;">
        <!-- Show the logo image -->
        <div style="text-align: center; margin-bottom: 20px;">
          <img src="https://i.ibb.co/427CNYf/logo-main.png" alt="Trx Gold Logo" style="max-width: 200px;" />
        </div>

        <h2 style="color: #FF9211; text-align: center; font-size: 24px;">New Deposit Request</h2>
        <p>Hello Admin,</p>
        <p>You have received a new deposit request from <strong>${name}  </strong>. And email is <strong>${email}  </strong></p>
        <div style="background-color: #FFCD10; border-radius: 6px; padding: 15px; margin: 20px 0; text-align: center;">
          <p style="font-size: 20px; margin: 0; color: #333;"><strong>Deposit Amount: </strong>${depositAmount} USD</p>
        </div>

        <p>Please log in to the admin dashboard to review and process this request.</p>

        <p>Best regards,<br><strong>Trx Gold Team</strong></p>

        <!-- Call-to-action button -->
        <div style="text-align: center; margin-top: 20px;">
          <a href="https://trx-gold.com/dashboard" style="background-color: #FF9211; color: #fff; padding: 12px 25px; text-decoration: none; border-radius: 4px; font-size: 16px;">Go to Dashboard</a>
        </div>
        
        <p style="font-size: 12px; color: #999; text-align: center; margin-top: 20px;">&copy; 2024 Trx Gold. All rights reserved.</p>
      </div>
    `, // HTML body for the email
    };
    try {
        yield transporter.sendMail(mailOptions);
    }
    catch (error) {
        console.error("Error sending email:", error);
        throw new Error("Failed to send email");
    }
});
exports.sendDepositRequestedEmail = sendDepositRequestedEmail;
const acceptConfirmationDepositRequest = (approvalStatus, name, email, depositAmount, totalDepositWithProfit) => __awaiter(void 0, void 0, void 0, function* () {
    const mailOptions = {
        from: '"Trx Gold" <trxgold@qatarappliancefix.com>', // Sender address
        to: email, // Recipient email address
        subject: `Deposit ${approvalStatus} - Trx Gold`, // Dynamic subject line based on approval status
        html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px; background-color: #f9f9f9;">
    <!-- Logo section -->
    <div style="text-align: center; margin-bottom: 20px;">
      <img src="https://i.ibb.co/427CNYf/logo-main.png" alt="Trx Gold Logo" style="max-width: 200px;" />
    </div>

    <!-- Main header -->
    <h2 style="color: #FF9211; text-align: center; font-size: 24px;">Deposit Status: ${approvalStatus}</h2>

    <!-- Personalized greeting -->
    <p>Hi <strong>${name}</strong>,</p>

    <!-- Status-based message -->
    ${approvalStatus === "active"
            ? `<p>Great news! Your deposit of <strong>${depositAmount} USD</strong> has been <strong>approved and activated</strong>. You will start receiving 10% profit every month, which you can withdraw at any time. After 10 months, you’ll have earned a total profit of 100%!</p>`
            : approvalStatus === "pending"
                ? `<p>Your deposit of <strong>${depositAmount} USD</strong> is currently <strong>pending approval</strong>. Once approved, you will begin earning 10% profit monthly, with the option to withdraw at any time.</p>`
                : approvalStatus === "rejected"
                    ? `<p>We regret to inform you that your deposit of <strong>${depositAmount} USD</strong> has been <strong>rejected</strong>. If you believe this is an error, please contact our support team for further assistance.</p>`
                    : approvalStatus === "deactivate"
                        ? `<p>Your deposit of <strong>${depositAmount} USD</strong> has been <strong>deactivated</strong>. Please log in to your account for further details, or contact us if you need assistance.</p>`
                        : ""}

    <!-- Profit and total deposit section (only if active) -->
    ${approvalStatus === "active"
            ? `<div style="background-color: #FFCD10; border-radius: 6px; padding: 15px; margin: 20px 0; text-align: center;">
          <p style="font-size: 20px; margin: 0; color: #333;">
            <strong>Total Deposit With Profit:</strong> ${totalDepositWithProfit} USD
          </p>
        </div>`
            : ""}

    <!-- Final call to action -->
    <p>If you have any questions or would like to review your deposit details, please log in to your dashboard by clicking the link below:</p>

    <div style="text-align: center; margin-top: 20px;">
      <a href="https://trx-gold.com/dashboard" style="background-color: #FF9211; color: #fff; padding: 12px 25px; text-decoration: none; border-radius: 4px; font-size: 16px;">Go to Dashboard</a>
    </div>

    <!-- Signature -->
    <p>Best regards,<br><strong>Trx Gold Team</strong></p>

    <!-- Footer -->
    <p style="font-size: 12px; color: #999; text-align: center; margin-top: 20px;">&copy; 2024 Trx Gold. All rights reserved.</p>
</div>

    `,
    };
    try {
        yield transporter.sendMail(mailOptions);
    }
    catch (error) {
        console.error("Error sending email:", error);
        throw new Error("Failed to send email");
    }
});
exports.acceptConfirmationDepositRequest = acceptConfirmationDepositRequest;
const sendWithdrawRequestedEmail = (name, email, withdrawAmount) => __awaiter(void 0, void 0, void 0, function* () {
    const mailOptions = {
        from: '"Trx Gold" <trxgold@qatarappliancefix.com>', // Sender address
        to: "trxgold6@gmail.com", // Admin email
        subject: "New Withdrawal Request - Trx Gold", // Subject line
        html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px; background-color: #f9f9f9;">
        <!-- Show the logo image -->
        <div style="text-align: center; margin-bottom: 20px;">
          <img src="https://i.ibb.co/427CNYf/logo-main.png" alt="Trx Gold Logo" style="max-width: 200px;" />
        </div>

        <h2 style="color: #FF9211; text-align: center; font-size: 24px;">New Withdrawal Request</h2>
        <p>Hello Admin,</p>
        <p>You have received a new withdrawal request from <strong>${name}</strong>. The user's email is <strong>${email}</strong>.</p>
        <div style="background-color: #FFCD10; border-radius: 6px; padding: 15px; margin: 20px 0; text-align: center;">
          <p style="font-size: 20px; margin: 0; color: #333;"><strong>Withdrawal Amount: </strong>${withdrawAmount} USD</p>
        </div>

        <p>Please log in to the admin dashboard to review and process this withdrawal request.</p>

        <p>Best regards,<br><strong>Trx Gold Team</strong></p>

        <!-- Call-to-action button -->
        <div style="text-align: center; margin-top: 20px;">
          <a href="https://trx-gold.com/dashboard" style="background-color: #FF9211; color: #fff; padding: 12px 25px; text-decoration: none; border-radius: 4px; font-size: 16px;">Go to Dashboard</a>
        </div>
        
        <p style="font-size: 12px; color: #999; text-align: center; margin-top: 20px;">&copy; 2024 Trx Gold. All rights reserved.</p>
      </div>
    `, // HTML body for the email
    };
    try {
        yield transporter.sendMail(mailOptions);
    }
    catch (error) {
        console.error("Error sending email:", error);
        throw new Error("Failed to send email");
    }
});
exports.sendWithdrawRequestedEmail = sendWithdrawRequestedEmail;
const acceptConfirmationWithdrawRequest = (approvalStatus, name, email, withdrawAmount) => __awaiter(void 0, void 0, void 0, function* () {
    const mailOptions = {
        from: '"Trx Gold" <trxgold@qatarappliancefix.com>', // Sender address
        to: email, // Recipient email address
        subject: `Withdrawal ${approvalStatus.charAt(0).toUpperCase() + approvalStatus.slice(1)} - Trx Gold`, // Dynamic subject line
        html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px; background-color: #f9f9f9;">
        <!-- Logo section -->
        <div style="text-align: center; margin-bottom: 20px;">
          <img src="https://i.ibb.co/427CNYf/logo-main.png" alt="Trx Gold Logo" style="max-width: 200px;" />
        </div>

        <!-- Main header -->
        <h2 style="color: #FF9211; text-align: center; font-size: 24px;">Withdrawal Status: ${approvalStatus.charAt(0).toUpperCase() + approvalStatus.slice(1)}</h2>

        <!-- Personalized greeting -->
        <p>Hi <strong>${name}</strong>,</p>

        <!-- Status-based message -->
        ${approvalStatus === "approved"
            ? `<p>Good news! Your withdrawal request of <strong>${withdrawAmount} USD</strong> has been <strong>approved</strong>. The amount will be processed and transferred to your account shortly.</p>`
            : approvalStatus === "pending"
                ? `<p>Your withdrawal request of <strong>${withdrawAmount} USD</strong> is currently <strong>pending approval</strong>. You will be notified once it is processed.</p>`
                : approvalStatus === "rejected"
                    ? `<p>We regret to inform you that your withdrawal request of <strong>${withdrawAmount} USD</strong> has been <strong>rejected</strong>. Please contact our support team for further assistance if you have any questions.</p>`
                    : ""}

        <!-- Final call to action -->
        <p>If you have any questions or would like to review your withdrawal details, please log in to your dashboard by clicking the link below:</p>

        <div style="text-align: center; margin-top: 20px;">
          <a href="https://trx-gold.com/dashboard" style="background-color: #FF9211; color: #fff; padding: 12px 25px; text-decoration: none; border-radius: 4px; font-size: 16px;">Go to Dashboard</a>
        </div>

        <!-- Signature -->
        <p>Best regards,<br><strong>Trx Gold Team</strong></p>

        <!-- Footer -->
        <p style="font-size: 12px; color: #999; text-align: center; margin-top: 20px;">&copy; 2024 Trx Gold. All rights reserved.</p>
      </div>
    `,
    };
    try {
        const info = yield transporter.sendMail(mailOptions);
        console.log("Email sent: " + info.response);
    }
    catch (error) {
        console.error("Error sending email:", error);
        throw new Error("Failed to send email");
    }
});
exports.acceptConfirmationWithdrawRequest = acceptConfirmationWithdrawRequest;
