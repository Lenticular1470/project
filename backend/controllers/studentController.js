
const Student = require("../models/Student");

const addStudent = async (req, res, next) => {
    try {
        const { rollNumber, name, department } = req.body;

        if (!rollNumber || !name || !department) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        const existingStudent = await Student.findOne({
            rollNumber,
            isDeleted: false
        });

        if (existingStudent) {
            return res.status(409).json({
                message: "Student already exists"
            });
        }

        const student = await Student.create({
            rollNumber,
            name,
            department
        });

        res.status(201).json({
            message: "Student added successfully",
            student
        });

    } catch (error) {
        next(error);
    }
};

const getStudentByRollNumber = async (req, res, next) => {
    try {
        const student = await Student.findOne({
            rollNumber: req.params.rollNumber,
            isDeleted: false
        });

        if (!student) {
            return res.status(404).json({
                message: "Student not found"
            });
        }

        res.status(200).json({
            message: "Student found",
            student
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    addStudent,
    getStudentByRollNumber
};
