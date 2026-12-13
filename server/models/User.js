const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({

    // Basic user details
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    password: {
        type: String,
        required: true,
        select: false
    },

    // Role-based access control
    role: {
        type: String,
        enum: ["customer", "admin"],
        default: "customer"
    },

    // Account verification and security
    isEmailVerified: {
        type: Boolean,
        default: false
    },

    isPhoneVerified: {
        type: Boolean,
        default: false
    },

    isTwoFactorEnabled: {
        type: Boolean,
        default: false
    },

    isActive: {
        type: Boolean,
        default: true
    },

    // Email OTP verification
    emailOTPHash: {
        type: String,
        select: false
    },

    emailOTPExpires: {
        type: Date
    },

    emailOTPAttempts: {
        type: Number,
        default: 0
    },

    emailOTPSentAt: {
        type: Date
    },

    // Forgot and reset password
    resetOTPHash: {
        type: String,
        select: false
    },

    resetOTPExpires: {
        type: Date
    },

    resetOTPAttempts: {
        type: Number,
        default: 0
    },

    resetOTPSentAt: {
        type: Date
    },

    // Session invalidation
    sessionVersion: {
        type: Number,
        default: 0
    }

}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);