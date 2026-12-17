const mongoose = require("mongoose");

const subjectSchema = new mongoose.Schema(
    {
        rollNumber: {
            type: String,
            required: true,
            trim: true
        },
        name: {
            type: String,
            required: true,
            trim: true
        },
        normalizedName: {
            type: String,
            required: true,
            trim: true
        },
        held: {
            type: Number,
            required: true,
            min: 1
        },
        attended: {
            type: Number,
            required: true,
            min: 0
        }
    },
    { timestamps: true }
);

subjectSchema.index(
    { rollNumber: 1, normalizedName: 1 },
    { unique: true }
);

module.exports = mongoose.model("Subject", subjectSchema);
