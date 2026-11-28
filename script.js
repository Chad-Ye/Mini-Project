"use strict";

// These arrays and variables keep track of the loaded courses.
let courses = [];
let selectedCourse = null;

const fileInput = document.getElementById("fileInput");
const errorMessage = document.getElementById("errorMessage");
const courseList = document.getElementById("courseList");
const courseDetails = document.getElementById("courseDetails");

const departmentFilter = document.getElementById("departmentFilter");
const levelFilter = document.getElementById("levelFilter");
const creditsFilter = document.getElementById("creditsFilter");
const instructorFilter = document.getElementById("instructorFilter");
const sortSelect = document.getElementById("sortSelect");

// A Course object holds the information from one JSON entry.
class Course {
    constructor(data) {
        this.id = typeof data.id === "string" ? data.id : "";
        this.title = typeof data.title === "string" ? data.title : "";
        this.department = typeof data.department === "string" ? data.department : "";
        this.level = typeof data.level === "number" && Number.isFinite(data.level) ? data.level : null;
        this.credits = typeof data.credits === "number" && Number.isFinite(data.credits) ? data.credits : null;
        this.instructor = typeof data.instructor === "string" ? data.instructor : "";
        this.description = typeof data.description === "string" ? data.description : "";
        this.semester = typeof data.semester === "string" ? data.semester : "";
    }

    // Display the same placeholder for all missing fields.
    getValue(field) {
        const value = this[field];
        return value === null || value === "" ? "Not available" : String(value);
    }

    getDetails() {
        return [
            ["Title", this.getValue("title")],
            ["Department", this.getValue("department")],
            ["Level", this.getValue("level")],
            ["Credits", this.getValue("credits")],
            ["Instructor", this.getValue("instructor")],
            ["Semester", this.getValue("semester")],
            ["Description", this.getValue("description")]
        ];
    }
}

// Read the file that the user chooses, instead of loading one automatically.
fileInput.addEventListener("change", function () {
    const file = fileInput.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function () {
        try {
            const data = JSON.parse(reader.result);
            if (!Array.isArray(data)) {
                throw new Error("The file must contain a list of courses.");
            }

            // Only objects can be converted into Course instances.
            const validData = data.filter(function (item) {
                return item !== null && typeof item === "object" && !Array.isArray(item);
            });
            if (validData.length === 0) {
                throw new Error("No valid course entries were found.");
            }

            courses = validData.map(function (item) {
                return new Course(item);
            });
            selectedCourse = null;
            errorMessage.textContent = "";
            resetMenus();
            fillFilters();
            updateList();
        } catch (error) {
            courses = [];
            selectedCourse = null;
            resetMenus();
            courseList.replaceChildren();
            courseDetails.textContent = "No course selected.";
            errorMessage.textContent = "Invalid JSON file format. " + error.message;
        }
    };

    reader.onerror = function () {
        errorMessage.textContent = "There was a problem reading this file.";
    };
    reader.readAsText(file);
});

// Clear old filter choices when another file is uploaded.
function resetMenus() {
    const filters = [departmentFilter, levelFilter, creditsFilter, instructorFilter];
    filters.forEach(function (menu) {
        menu.replaceChildren(new Option("All", "All"));
    });
    sortSelect.value = "none";
}

function fillFilters() {
    addOptions(departmentFilter, "department");
    addOptions(levelFilter, "level");
    addOptions(creditsFilter, "credits");
    addOptions(instructorFilter, "instructor");
}

// Dropdown values come from the JSON file, not a fixed list.
function addOptions(menu, property) {
    const values = courses.map(function (course) {
        return course[property];
    }).filter(function (value) {
        return value !== "" && value !== null;
    });

    const uniqueValues = [...new Set(values)];
    uniqueValues.sort(function (a, b) {
        if (typeof a === "number" && typeof b === "number") return a - b;
        return String(a).localeCompare(String(b));
    });

    uniqueValues.forEach(function (value) {
        menu.add(new Option(String(value), String(value)));
    });
}

// All four conditions must match. The assignment requires array.filter().
function getFilteredCourses() {
    return courses.filter(function (course) {
        return (departmentFilter.value === "All" || course.department === departmentFilter.value) &&
            (levelFilter.value === "All" || String(course.level) === levelFilter.value) &&
            (creditsFilter.value === "All" || String(course.credits) === creditsFilter.value) &&
            (instructorFilter.value === "All" || course.instructor === instructorFilter.value);
    });
}

// Convert a semester into a number so years and seasons sort correctly.
function semesterNumber(text) {
    const match = /^(Winter|Spring|Summer|Fall) (\d{4})$/.exec(text);
    if (!match) return null;

    const seasons = { Winter: 1, Spring: 2, Summer: 3, Fall: 4 };
    return Number(match[2]) * 4 + seasons[match[1]];
}

function getSortedCourses(list) {
    const sorted = [...list];
    const choice = sortSelect.value;

    // The assignment requires array.sort().
    sorted.sort(function (a, b) {
        if (choice === "idAsc") return a.id.localeCompare(b.id);
        if (choice === "idDesc") return b.id.localeCompare(a.id);
        if (choice === "titleAsc") return a.title.localeCompare(b.title);
        if (choice === "titleDesc") return b.title.localeCompare(a.title);

        if (choice === "semesterAsc" || choice === "semesterDesc") {
            const first = semesterNumber(a.semester);
            const second = semesterNumber(b.semester);

            // Missing semesters always go at the end.
            if (first === null && second === null) return 0;
            if (first === null) return 1;
            if (second === null) return -1;
            return choice === "semesterAsc" ? first - second : second - first;
        }
        return 0;
    });
    return sorted;
}

function updateList() {
    const visibleCourses = getSortedCourses(getFilteredCourses());
    courseList.replaceChildren();

    if (visibleCourses.length === 0) {
        courseList.textContent = "No matching courses found.";
    }

    visibleCourses.forEach(function (course) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "courseButton";
        button.textContent = course.getValue("id");

        if (course === selectedCourse) button.classList.add("selected");

        button.addEventListener("click", function () {
            selectedCourse = course;
            showDetails(course);
            updateList();
        });
        courseList.appendChild(button);
    });

    // Hide details if the selected course no longer matches the filters.
    if (!visibleCourses.includes(selectedCourse)) {
        selectedCourse = null;
        courseDetails.textContent = "Select a course to view its details.";
    }
}

function showDetails(course) {
    courseDetails.replaceChildren();

    const heading = document.createElement("h2");
    heading.textContent = course.getValue("id");
    courseDetails.appendChild(heading);

    course.getDetails().forEach(function (detail) {
        const paragraph = document.createElement("p");
        const label = document.createElement("strong");
        label.textContent = detail[0] + ": ";
        paragraph.appendChild(label);
        paragraph.appendChild(document.createTextNode(detail[1]));
        courseDetails.appendChild(paragraph);
    });
}

// Update the list whenever a user changes a filter or sorting option.
[departmentFilter, levelFilter, creditsFilter, instructorFilter, sortSelect].forEach(function (menu) {
    menu.addEventListener("change", updateList);
});
