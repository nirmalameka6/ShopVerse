require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const helmet = require("helmet");
const path = require("path");
const session = require("express-session");

const mongoModule = require("connect-mongo");
const MongoStore =
    mongoModule.MongoStore || mongoModule.default || mongoModule;

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");

const app = express();

app.use(helmet());
app.use(express.json({ limit: "100kb" }));

app.use(express.static(
    path.join(__dirname, "../client")
));

app.get("/api/health", (req, res) => {
    res.json({
        status: "success",
        message: "ShopVerse API is running"
    });
});

async function start() {

    await connectDB();

    if (!process.env.SESSION_SECRET ||
        process.env.SESSION_SECRET.length < 64) {
        throw new Error("Configure SESSION_SECRET in .env");
    }

    app.use(session({
        name: "shopverse.sid",
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,

        store: MongoStore.create({
            client: mongoose.connection.getClient(),
            dbName: "shopverse",
            collectionName: "sessions"
        }),

        cookie: {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            maxAge: 24 * 60 * 60 * 1000
        }
    }));

    app.use("/api/auth", authRoutes);

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}

start().catch(error => {
    console.error("Startup failed:", error.name);
    process.exit(1);
});