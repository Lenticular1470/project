const mongoose = require("mongoose");

const periodSchema = new mongoose.Schema(
    {
        periodNumber: {
            type: Number,
            required: true,
            min: 1
        },
        subject: {
            type: String,
            required: true,
            trim: true
        }
    },
    { _id: false }
);

const daySchema = new mongoose.Schema(
    {
        day: {
            type: String,
            required: true,
            enum: [
                "Monday",
                "Tuesday",
                "Wednesday",
                "Thursday",
                "Friday",
                "Saturday",
                "Sunday"
            ]
        },
        periods: {
            type: [periodSchema],
            default: []
        }
    },
    { _id: false }
);

const timetableSchema = new mongoose.Schema(
    {
        rollNumber: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },
        startDate: {
            type: Date,
            required: true
        },
        endDate: {
            type: Date,
            required: true
        },
        months: {
            type: Number,
            required: true,
            min: 1
        },
        schedule: {
            type: [daySchema],
            required: true
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Timetable", timetableSchema);