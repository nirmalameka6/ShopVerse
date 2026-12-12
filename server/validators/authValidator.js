const { body } = require("express-validator");

exports.registerValidator = [
    body("name")
        .isString()
        .bail()
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage("Enter a valid name"),

    body("email")
        .isString()
        .bail()
        .trim()
        .isEmail()
        .withMessage("Enter a valid email")
        .normalizeEmail(),

    body("password")
        .isString()
        .bail()
        .isLength({ min: 15, max: 128 })
        .withMessage("Password must contain 15 to 128 characters")
];

exports.loginValidator = [
    body("email")
        .isString()
        .bail()
        .trim()
        .isEmail()
        .normalizeEmail(),

    body("password")
        .isString()
        .bail()
        .isLength({ min: 1, max: 128 })
];