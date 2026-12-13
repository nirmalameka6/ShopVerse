const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: Number(process.env.SMTP_PORT) === 465,

    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});

exports.sendOTP = async (email, otp) => {

    await transporter.sendMail({
        from: `"ShopVerse" <${process.env.SMTP_USER}>`,
        to: email,
        subject: "ShopVerse - Email Verification",

        text: `Your verification code is ${otp}.
This code expires in 5 minutes.
Do not share this code with anyone.`,

        html: `
            <div style="font-family:Arial;padding:25px">
                <h1 style="color:#2563eb">ShopVerse</h1>
                <h2>Verify Your Email</h2>
                <p>Thank you for registering with ShopVerse.</p>
                <p>Your verification code is:</p>
                <h1 style="letter-spacing:8px;color:#2563eb">
                    ${otp}
                </h1>
                <p>This OTP expires in 5 minutes.</p>
                <p>Never share your verification code.</p>
            </div>
        `
    });
};exports.sendResetOTP = async (email, otp) => {

    await transporter.sendMail({
        from: `"ShopVerse" <${process.env.SMTP_USER}>`,
        to: email,
        subject: "ShopVerse - Password Reset",

        text: `Your password reset code is ${otp}.
This code expires in 5 minutes.
Never share this code.`,

        html: `
            <div style="font-family:Arial;padding:25px">
                <h1 style="color:#2563eb">ShopVerse</h1>
                <h2>Reset Your Password</h2>

                <p>Your password reset code is:</p>

                <h1 style="color:#2563eb;letter-spacing:8px">
                    ${otp}
                </h1>

                <p>This code expires in 5 minutes.</p>

                <p>If you did not request a password reset,
                   ignore this email.</p>

                <p>Never share your verification code.</p>
            </div>
        `
    });
};