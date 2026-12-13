const { sendResetOTP } = require("../services/emailService"); const { sendOTP } = require("../services/emailService");

const {
    generateOTP,
    hashOTP
} = require("../utils/generateOTP");
const User = require("../models/User");
const argon2 = require("argon2");
const { validationResult } = require("express-validator");

exports.register = async (req, res) => {
    try {
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.status(400).json({
                message: errors.array()[0].msg
            });
        }

        const { name, email, password } = req.body;

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(409).json({
                message: "Registration could not be completed"
            });
        }

        const hashedPassword = await argon2.hash(password, {
            type: argon2.argon2id,
            memoryCost: 19456,
            timeCost: 2,
            parallelism: 1
        });

        await User.create({
            name,
            email,
            password: hashedPassword
        });

        return res.status(201).json({
            message: "Registration successful"
        });

    } catch (error) {
        console.error("Registration error:", error.name);

        return res.status(error.code === 11000 ? 409 : 500).json({
            message: "Registration could not be completed"
        });
    }
};
exports.login = async (req, res) => {
    req.session.userId = user._id.toString();
    req.session.sessionVersion = user.sessionVersion ?? 0;
    try {
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.status(400).json({
                message: "Invalid login details"
            });
        }

        const { email, password } = req.body;

        const user = await User.findOne({ email })
            .select("+password");

        if (!user || !user.isActive) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const validPassword = await argon2.verify(
            user.password,
            password
        );

        if (!validPassword) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        if (!user.isEmailVerified) {
            return res.status(403).json({
                message: "Email verification required"
            });
        }

        if (user.isTwoFactorEnabled) {
            return res.status(403).json({
                message: "Two-factor authentication required"
            });
        }

        req.session.regenerate(error => {
            if (error) {
                return res.status(500).json({
                    message: "Login failed"
                });
            }

            req.session.userId = user._id.toString();

            req.session.save(error => {
                if (error) {
                    return res.status(500).json({
                        message: "Login failed"
                    });
                }

                res.json({
                    message: "Login successful",
                    user: {
                        id: user._id,
                        name: user.name,
                        email: user.email,
                        role: user.role
                    }
                });
            });
        });

    } catch (error) {
        res.status(500).json({
            message: "Login failed"
        });
    }
};

exports.logout = (req, res) => {

    req.session.destroy(error => {

        if (error) {
            return res.status(500).json({
                message: "Logout failed"
            });
        }

        res.clearCookie("shopverse.sid");

        res.json({
            message: "Logout successful"
        });
    });
};
exports.requestEmailOTP = async (req, res) => {
    try {
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.status(400).json({
                message: "Invalid email address"
            });
        }

        const { email } = req.body;

        const user = await User.findOne({ email });

        const response = {
            message: "If eligible, a verification code will be sent."
        };

        if (!user || user.isEmailVerified || !user.isActive) {
            return res.json(response);
        }

        const otp = generateOTP();
        const otpHash = hashOTP(user._id.toString(), otp);

        const now = new Date();

        const updated = await User.findOneAndUpdate(
            {
                _id: user._id,
                isEmailVerified: false,
                isActive: true,

                $or: [
                    { emailOTPSentAt: { $exists: false } },
                    {
                        emailOTPSentAt: {
                            $lte: new Date(Date.now() - 60000)
                        }
                    }
                ]
            },
            {
                $set: {
                    emailOTPHash: otpHash,
                    emailOTPExpires: new Date(Date.now() + 300000),
                    emailOTPAttempts: 0,
                    emailOTPSentAt: now
                }
            }
        );

        if (!updated) {
            return res.json(response);
        }

        await sendOTP(user.email, otp);

        return res.json(response);

    } catch (error) {
        console.error("OTP delivery error:", error.name);

        return res.status(500).json({
            message: "Unable to process verification request"
        });
    }
};
exports.verifyEmailOTP = async (req, res) => {
    try {
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.status(400).json({
                message: "Invalid verification details"
            });
        }

        const { email, otp } = req.body;

        const user = await User.findOne({
            email,
            isActive: true,
            isEmailVerified: false
        });

        const invalidResponse = {
            message: "Invalid or expired verification code"
        };

        if (!user) {
            return res.status(400).json(invalidResponse);
        }

        const otpHash = hashOTP(user._id.toString(), otp);

        const filter = {
            _id: user._id,
            isActive: true,
            isEmailVerified: false,
            emailOTPExpires: { $gt: new Date() },
            emailOTPAttempts: { $lt: 5 }
        };

        const verified = await User.findOneAndUpdate(
            {
                ...filter,
                emailOTPHash: otpHash
            },
            {
                $set: {
                    isEmailVerified: true,
                    emailOTPAttempts: 0
                },

                $unset: {
                    emailOTPHash: "",
                    emailOTPExpires: ""
                }
            }
        );

        if (!verified) {

            await User.updateOne(
                {
                    ...filter,
                    emailOTPHash: {
                        $exists: true,
                        $ne: otpHash
                    }
                },
                {
                    $inc: {
                        emailOTPAttempts: 1
                    }
                }
            );

            return res.status(400).json(invalidResponse);
        }

        return res.json({
            message: "Email verified successfully"
        });

    } catch (error) {
        return res.status(500).json({
            message: "Email verification failed"
        });
    }
};
exports.forgotPassword = async (req, res) => {
    try {
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.status(400).json({
                message: "Invalid email address"
            });
        }

        const { email } = req.body;

        const response = {
            message: "If eligible, a password reset code will be sent."
        };

        const user = await User.findOne({
            email,
            isActive: true,
            isEmailVerified: true
        });

        if (!user) {
            return res.json(response);
        }

        const otp = generateOTP();

        const otpHash = hashOTP(
            `reset:${user._id}`,
            otp
        );

        const updated = await User.findOneAndUpdate(
            {
                _id: user._id,
                isActive: true,
                isEmailVerified: true,

                $or: [
                    { resetOTPSentAt: { $exists: false } },
                    {
                        resetOTPSentAt: {
                            $lte: new Date(Date.now() - 60000)
                        }
                    }
                ]
            },
            {
                $set: {
                    resetOTPHash: otpHash,
                    resetOTPExpires: new Date(Date.now() + 300000),
                    resetOTPAttempts: 0,
                    resetOTPSentAt: new Date()
                }
            }
        );

        if (updated) {
            await sendResetOTP(user.email, otp);
        }

        return res.json(response);

    } catch (error) {
        console.error("Password reset email error:", error.name);

        return res.json({
            message: "If eligible, a password reset code will be sent."
        });
    }
};
exports.resetPassword = async (req, res) => {
    try {
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.status(400).json({
                message: "Invalid password reset details"
            });
        }

        const { email, otp, newPassword } = req.body;

        const user = await User.findOne({
            email,
            isActive: true,
            isEmailVerified: true
        });

        const invalidResponse = {
            message: "Invalid or expired reset code"
        };

        if (!user) {
            return res.status(400).json(invalidResponse);
        }

        const otpHash = hashOTP(
            `reset:${user._id}`,
            otp
        );

        const filter = {
            _id: user._id,
            isActive: true,
            isEmailVerified: true,
            resetOTPExpires: { $gt: new Date() },
            resetOTPAttempts: { $lt: 5 }
        };

        const validOTP = await User.exists({
            ...filter,
            resetOTPHash: otpHash
        });

        if (!validOTP) {

            await User.updateOne(
                {
                    ...filter,
                    resetOTPHash: {
                        $exists: true,
                        $ne: otpHash
                    }
                },
                {
                    $inc: { resetOTPAttempts: 1 }
                }
            );

            return res.status(400).json(invalidResponse);
        }

        const hashedPassword = await argon2.hash(
            newPassword,
            {
                type: argon2.argon2id,
                memoryCost: 19456,
                timeCost: 2,
                parallelism: 1
            }
        );

        const updated = await User.findOneAndUpdate(
            {
                ...filter,
                resetOTPExpires: { $gt: new Date() },
                resetOTPHash: otpHash
            },
            {
                $set: {
                    password: hashedPassword,
                    resetOTPAttempts: 0
                },

                $inc: {
                    sessionVersion: 1
                },

                $unset: {
                    resetOTPHash: "",
                    resetOTPExpires: ""
                }
            }
        );

        if (!updated) {
            return res.status(400).json(invalidResponse);
        }

        return res.json({
            message: "Password reset successful. Please login again."
        });

    } catch (error) {
        return res.status(500).json({
            message: "Password reset failed"
        });
    }
};