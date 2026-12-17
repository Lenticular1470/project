
function validateSubject(name, held, attended, subjects, currentId) {
    if (name.trim() === "") {
        return "Please enter a subject name.";
    }

    if (!Number.isInteger(held) || held <= 0) {
        return "Classes held must be greater than 0.";
    }

    if (!Number.isInteger(attended) || attended < 0) {
        return "Classes attended must be 0 or more.";
    }

    if (attended > held) {
        return "Attended classes cannot exceed classes held.";
    }

    for (let subject of subjects) {
        let sameName = subject.name.toLowerCase() === name.trim().toLowerCase();
        let differentSubject = subject.id !== currentId;

        if (sameName && differentSubject) {
            return "This subject already exists.";
        }
    }

    return "";
}

