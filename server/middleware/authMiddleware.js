const User = require("../models/User");

exports.requireAuth = async (req, res, next) => {
    try {
        if (!req.session?.userId) {
            return res.status(401).json({
                message: "Please login first"
            });
        }

        const user = await User.findById(
            req.session.userId
        ).select("-password");

        if (!user || !user.isActive) {
            return res.status(401).json({
                message: "Account unavailable"
            });
        }

       if (
    req.session.sessionVersion !==
    (user.sessionVersion ?? 0)
) {
    return req.session.destroy(() => {
        res.clearCookie("shopverse.sid");

        res.status(401).json({
            message: "Session expired. Please login again"
        });
    });
}

req.user = user;
next();

    } catch (error) {
        res.status(500).json({
            message: "Authentication failed"
        });
    }
};

exports.requireAdmin = (req, res, next) => {

    if (req.user?.role !== "admin") {
        return res.status(403).json({
            message: "Admin access required"
        });
    }

    next();
};