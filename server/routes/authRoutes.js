const {
    forgotPassword,
    resetPassword
} = require("../controllers/authController");
const { body } = require("express-validator");

const {
    requestEmailOTP,
    verifyEmailOTP
} = require("../controllers/authController");
const express = require("express");
const { rateLimit } = require("express-rate-limit");

const {
    register,
    login,
    logout
} = require("../controllers/authController");

const {
    registerValidator,
    loginValidator
} = require("../validators/authValidator");

const {
    requireAuth
} = require("../middleware/authMiddleware");

const router = express.Router();

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    message: {
        message: "Too many requests. Try again later."
    }
});

router.post("/register",
    authLimiter,
    registerValidator,
    register
);

router.post("/login",
    authLimiter,
    loginValidator,
    login
);

router.post("/logout", requireAuth, logout);

router.get("/me", requireAuth, (req, res) => {
    res.json({
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role
    });
});
const otpLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,

    message: {
        message: "Too many verification requests. Try again later."
    }
});

router.post(
    "/send-otp",
    otpLimiter,

    body("email")
        .isString()
        .bail()
        .trim()
        .isEmail()
        .normalizeEmail(),

    requestEmailOTP
);

router.post(
    "/verify-otp",
    otpLimiter,

    [
        body("email")
            .isString()
            .bail()
            .trim()
            .isEmail()
            .normalizeEmail(),

        body("otp")
            .isString()
            .matches(/^\d{6}$/)
    ],

    verifyEmailOTP
);
router.post(
    "/forgot-password",
    otpLimiter,

    body("email")
        .isString()
        .bail()
        .trim()
        .isEmail()
        .normalizeEmail(),

    forgotPassword
);

router.post(
    "/reset-password",
    otpLimiter,

    [
        body("email")
            .isString()
            .bail()
            .trim()
            .isEmail()
            .normalizeEmail(),

        body("otp")
            .isString()
            .matches(/^\d{6}$/),

        body("newPassword")
            .isString()
            .bail()
            .isLength({ min: 15, max: 128 })
    ],

    resetPassword
);
module.exports = router;