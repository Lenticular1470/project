
let subjects = loadSubjects();
let subjectModal;

function byId(id) {
    return document.getElementById(id);
}

function getStatusClass(status) {
    if (status === "Safe") return "success";
    if (status === "Condonation") return "warning";
    return "danger";
}

function renderSummary() {
    let overall = getOverallAttendance(subjects);
    let safe = 0;
    let condonation = 0;
    let detained = 0;

    for (let subject of subjects) {
        let status = getStatus(getPercentage(subject.held, subject.attended));

        if (status === "Safe") safe++;
        else if (status === "Condonation") condonation++;
        else detained++;
    }

    byId("overallValue").textContent = overall.percentage.toFixed(2) + "%";
    byId("overallNote").textContent = overall.attended + " / " + overall.held + " classes";
    byId("safeValue").textContent = safe;
    byId("condonationValue").textContent = condonation;
    byId("detainedValue").textContent = detained;
}

function renderSubjects() {
    let table = byId("subjectTableBody");
    table.innerHTML = "";

    byId("emptyMessage").hidden = subjects.length > 0;

    for (let subject of subjects) {
        let percentage = getPercentage(subject.held, subject.attended);
        let status = getStatus(percentage);
        let statusClass = getStatusClass(status);
        let recommendation = "";

        if (status === "Safe") {
            recommendation = "Can skip " + getClassesToSkip(subject.held, subject.attended) + " classes";
        } else {
            recommendation = "Attend next " + getClassesToAttend(subject.held, subject.attended) + " classes";
        }

        let row = document.createElement("tr");

        let nameCell = document.createElement("td");
        nameCell.textContent = subject.name;

        let heldCell = document.createElement("td");
        heldCell.textContent = subject.held;

        let attendedCell = document.createElement("td");
        attendedCell.textContent = subject.attended;

        let percentageCell = document.createElement("td");
        percentageCell.textContent = percentage.toFixed(2) + "%";

        let statusCell = document.createElement("td");
        let badge = document.createElement("span");
        badge.className = "badge text-bg-" + statusClass;
        badge.textContent = status;
        statusCell.appendChild(badge);

        let recommendationCell = document.createElement("td");
        recommendationCell.textContent = recommendation;

        let actionCell = document.createElement("td");

        let editButton = document.createElement("button");
        editButton.className = "btn btn-sm btn-primary me-2";
        editButton.textContent = "Edit";
        editButton.onclick = function() {
            openEditForm(subject.id);
        };

        let deleteButton = document.createElement("button");
        deleteButton.className = "btn btn-sm btn-danger";
        deleteButton.textContent = "Delete";
        deleteButton.onclick = function() {
            deleteSubject(subject.id);
        };

        actionCell.appendChild(editButton);
        actionCell.appendChild(deleteButton);

        row.appendChild(nameCell);
        row.appendChild(heldCell);
        row.appendChild(attendedCell);
        row.appendChild(percentageCell);
        row.appendChild(statusCell);
        row.appendChild(recommendationCell);
        row.appendChild(actionCell);

        table.appendChild(row);
    }
}

function renderSubjectOptions() {
    let select = byId("whatIfSubject");
    select.innerHTML = "";

    for (let subject of subjects) {
        let option = document.createElement("option");
        option.value = subject.id;
        option.textContent = subject.name;
        select.appendChild(option);
    }

    if (subjects.length === 0) {
        let option = document.createElement("option");
        option.textContent = "No subjects available";
        select.appendChild(option);
    }
}

function renderApp() {
    renderSummary();
    renderSubjects();
    renderSubjectOptions();
    updateSimulation();
}

function openAddForm() {
    byId("subjectForm").reset();
    byId("subjectId").value = "";
    byId("modalTitle").textContent = "Add Subject";
    byId("formError").hidden = true;
    subjectModal.show();
}

function openEditForm(id) {
    let subject = subjects.find(item => item.id === id);

    if (!subject) return;

    byId("subjectId").value = subject.id;
    byId("subjectName").value = subject.name;
    byId("classesHeld").value = subject.held;
    byId("classesAttended").value = subject.attended;
    byId("modalTitle").textContent = "Edit Subject";
    byId("formError").hidden = true;

    subjectModal.show();
}

function saveSubject(event) {
    event.preventDefault();

    let id = byId("subjectId").value;
    let name = byId("subjectName").value.trim();
    let held = Number(byId("classesHeld").value);
    let attended = Number(byId("classesAttended").value);
    let currentId = id === "" ? null : Number(id);

    let error = validateSubject(name, held, attended, subjects, currentId);

    if (error !== "") {
        byId("formError").textContent = error;
        byId("formError").hidden = false;
        return;
    }

    if (currentId === null) {
        let newId = Date.now();

        subjects.push({
            id: newId,
            name: name,
            held: held,
            attended: attended
        });
    } else {
        let subject = subjects.find(item => item.id === currentId);

        subject.name = name;
        subject.held = held;
        subject.attended = attended;
    }

    saveSubjects(subjects);
    renderApp();
    subjectModal.hide();
}

function deleteSubject(id) {
    let confirmDelete = confirm("Are you sure you want to delete this subject?");

    if (!confirmDelete) return;

    subjects = subjects.filter(subject => subject.id !== id);

    saveSubjects(subjects);
    renderApp();
}

function updateSimulation() {
    let id = Number(byId("whatIfSubject").value);
    let skip = Number(byId("skipCount").value);
    let subject = subjects.find(item => item.id === id);

    if (!subject) {
        byId("projectedValue").textContent = "--";
        byId("projectedStatus").textContent = "Select a subject.";
        byId("simulationMessage").textContent = "";
        return;
    }

    if (!Number.isInteger(skip) || skip < 0) {
        byId("projectedValue").textContent = "--";
        byId("projectedStatus").textContent = "Enter a valid number.";
        byId("simulationMessage").textContent = "";
        return;
    }

    let projected = getPercentage(subject.held + skip, subject.attended);
    let status = getStatus(projected);

    byId("projectedValue").textContent = projected.toFixed(2) + "%";
    byId("projectedStatus").textContent = status;
    byId("simulationMessage").textContent =
        "After skipping " + skip + " classes, your attendance will be " + status + ".";
}

// function resetData() {
//     let confirmReset = confirm("Do you want to reset all attendance data?");

//     if (!confirmReset) return;

//     subjects = sampleSubjects.map(subject => ({...subject}));
//     saveSubjects(subjects);
//     renderApp();
// }

function resetData() {
    let confirmReset = confirm("Do you want to delete all attendance records?");

    if (!confirmReset) return;

    subjects = [];
    saveSubjects(subjects);
    renderApp();
}


// document.addEventListener("DOMContentLoaded", function() {
//     subjectModal = new bootstrap.Modal(byId("subjectModal"));

//     byId("addButton").addEventListener("click", openAddForm);
//     byId("resetButton").addEventListener("click", resetData);
//     byId("subjectForm").addEventListener("submit", saveSubject);
//     byId("whatIfSubject").addEventListener("change", updateSimulation);
//     byId("skipCount").addEventListener("input", updateSimulation);

//     saveSubjects(subjects);
//     renderApp();
// });


document.addEventListener("DOMContentLoaded", function() {
    subjectModal = new bootstrap.Modal(byId("subjectModal"));

    byId("addButton").addEventListener("click", openAddForm);
    byId("resetButton").addEventListener("click", resetData);
    byId("subjectForm").addEventListener("submit", saveSubject);
    byId("whatIfSubject").addEventListener("change", updateSimulation);
    byId("skipCount").addEventListener("input", updateSimulation);

    renderApp();
});
