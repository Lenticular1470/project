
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
const startServer = async () => {
    await connectDB();

    app.listen(process.env.PORT || 5000, () => {
        console.log("Server running on port 5000");
    });
};

startServer();
