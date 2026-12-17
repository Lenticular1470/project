
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.send("Attendance Tracker Backend is running!");
});
app.use("/api/v1/students", require("./routes/studentRoutes"));
app.use(
    "/api/v1/timetable",
    require("./routes/timetableRouters")
);
app.use("/api/v1/predict", require("./routes/predictRoutes"));

app.use((req, res) => {
    res.status(404).json({
        message: "Route not found"
    });
});

app.use((error, req, res, next) => {
    console.error(error);

    if (error instanceof require("multer").MulterError) {
        return res.status(400).json({
            message: error.message
        });
    }

    if (error.code === 11000) {
        return res.status(409).json({
            message: "A record with this value already exists"
        });
    }

    if (
        error.name === "ValidationError" ||
        error.name === "CastError"
    ) {
        return res.status(400).json({
            message: error.message
        });
    }

    res.status(error.status || 500).json({
        message: error.status ? error.message : "Internal server error"
    });
});

const startServer = async () => {
    await connectDB();

    const port = process.env.PORT || 5000;

    app.listen(port, () => {
        console.log(`Server running on port ${port}`);
    });
};

if (require.main === module) {
    startServer();
}

module.exports = app;
