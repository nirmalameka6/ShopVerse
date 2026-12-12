const crypto = require("crypto");

exports.generateOTP = () => {
    return crypto.randomInt(100000, 1000000).toString();
};

exports.hashOTP = (userId, otp) => {

    if (!process.env.OTP_SECRET) {
        throw new Error("OTP_SECRET is missing");
    }

    return crypto.createHmac(
        "sha256",
        process.env.OTP_SECRET
    )
    .update(`${userId}:${otp}`)
    .digest("hex");
};