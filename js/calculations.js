
function getPercentage(held, attended) {
    if (held === 0) return 0;
    return (attended / held) * 100;
}

function getStatus(percentage) {
    if (percentage >= 75) return "Safe";
    else if (percentage >= 65) return "Condonation";
    else return "Detained";
}

function getClassesToAttend(held, attended) {
    let percentage = getPercentage(held, attended);
    if (percentage >= 75) return 0;
    return Math.ceil((0.75 * held - attended) / 0.25);
}

function getClassesToSkip(held, attended) {
    let percentage = getPercentage(held, attended);
    if (percentage < 75) return 0;
    let skipped = Math.floor(attended / 0.75 - held);
    return Math.max(0, skipped);
}

function getOverallAttendance(subjects) {
    let totalHeld = 0;
    let totalAttended = 0;

    for (let subject of subjects) {
        totalHeld += subject.held;
        totalAttended += subject.attended;
    }

    let percentage = 0;
    if (totalHeld > 0) {
        percentage = (totalAttended / totalHeld) * 100;
    }

    return {
        held: totalHeld,
        attended: totalAttended,
        percentage: percentage
    };
}
