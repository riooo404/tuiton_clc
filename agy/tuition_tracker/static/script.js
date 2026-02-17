const subjects = [
    "Marathi", "Hindi", "Computer", "Maths",
    "English Literature", "English Language",
    "Physics", "Chemistry", "Biology",
    "History", "Geography"
];

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

document.addEventListener('DOMContentLoaded', () => {
    initSchedule();
    initCalculators();
    initPerformance();
    fetchTuitionData();
});

function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.getElementById(sectionId).classList.add('active');

    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelector(`button[onclick="showSection('${sectionId}')"]`).classList.add('active');
}

// Tuition Tracker Logic
function initSchedule() {
    const container = document.querySelector('.weekly-schedule');
    days.forEach(day => {
        const dayCol = document.createElement('div');
        dayCol.className = 'day-column';
        dayCol.innerHTML = `<div class="day-header">${day}</div><div class="classes-list" id="day-${day}"></div>`;
        container.appendChild(dayCol);
    });
}

async function fetchTuitionData() {
    try {
        const response = await fetch('/api/tuition');
        const data = await response.json();

        // Clear existing classes
        document.querySelectorAll('.classes-list').forEach(el => el.innerHTML = '');

        data.forEach(cls => {
            const dayContainer = document.getElementById(`day-${cls.day}`);
            if (dayContainer) {
                const card = document.createElement('div');
                card.className = 'class-card';
                card.innerHTML = `
                    <h4>${cls.subject}</h4>
                    <p>${cls.time}</p>
                    <button class="delete-btn" onclick="deleteClass(${cls.id})">×</button>
                `;
                dayContainer.appendChild(card);
            }
        });
    } catch (err) {
        console.error('Failed to fetch tuition data', err);
    }
}

async function addClass() {
    const day = document.getElementById('daySelect').value;
    const time = document.getElementById('timeInput').value;
    const subject = document.getElementById('subjectSelect').value;

    if (!time) {
        alert("Please enter a time");
        return;
    }

    try {
        await fetch('/api/tuition', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ day, time, subject })
        });
        document.getElementById('timeInput').value = ''; // Clear input
        fetchTuitionData();
    } catch (err) {
        console.error('Error adding class', err);
    }
}

async function deleteClass(id) {
    if (!confirm("Are you sure you want to remove this class?")) return;
    try {
        await fetch(`/api/tuition?id=${id}`, { method: 'DELETE' });
        fetchTuitionData();
    } catch (err) {
        console.error('Error deleting class', err);
    }
}

// Calculators Logic
function initCalculators() {
    const container = document.getElementById('subjectCheckboxes');
    subjects.forEach(sub => {
        const div = document.createElement('div');
        div.className = 'checkbox-item';
        div.innerHTML = `
            <input type="checkbox" id="cb-${sub}" value="${sub}">
            <label for="cb-${sub}">${sub}</label>
        `;
        container.appendChild(div);
    });
}

function calculatePercentage() {
    const checked = Array.from(document.querySelectorAll('#subjectCheckboxes input:checked'));
    if (checked.length === 0) {
        alert("Please select at least one subject");
        return;
    }

    const obtainedExam = parseFloat(document.getElementById('examMarks').value);
    const obtainedTerm = parseFloat(document.getElementById('termMarks').value);

    if (isNaN(obtainedExam) || isNaN(obtainedTerm)) {
        alert("Please enter valid obtained marks");
        return;
    }

    const count = checked.length;
    // Assuming standard pattern: 80 marks for Exam + 20 marks for Terminal = 100 per subject
    const maxExam = count * 80;
    const maxTerm = count * 20;
    const totalMax = maxExam + maxTerm;

    const totalObtained = obtainedExam + obtainedTerm;
    const percentage = (totalObtained / totalMax) * 100;

    const resBox = document.getElementById('percentageResult');
    resBox.style.display = 'block';
    resBox.innerHTML = `
        <strong>Selected:</strong> ${checked.map(c => c.value).join(', ')}<br>
        <strong>Total Obtained:</strong> ${totalObtained} / ${totalMax}<br>
        <strong>Percentage:</strong> ${percentage.toFixed(2)}%
    `;
}

function addTerminalInput() {
    const div = document.createElement('input');
    div.type = 'number';
    div.className = 'term-input';
    div.placeholder = 'Marks (out of 40)';
    document.getElementById('terminalInputs').appendChild(div);
}

function calculateTerminalAvg() {
    const inputs = document.querySelectorAll('.term-input');
    let sum = 0;
    let count = 0;

    inputs.forEach(input => {
        const val = parseFloat(input.value);
        if (!isNaN(val)) {
            sum += val;
            count++;
        }
    });

    if (count === 0) {
        alert("Please enter marks");
        return;
    }

    const avg = sum / count;
    const resBox = document.getElementById('terminalResult');
    resBox.style.display = 'block';
    resBox.innerHTML = `Average: ${avg.toFixed(2)} / 40`;
}

// Performance Chart
let chartInstance = null;
let subjectMarks = {};

function initPerformance() {
    // Populate select
    const select = document.getElementById('graphSubjectSelect');
    subjects.forEach(sub => {
        const opt = document.createElement('option');
        opt.value = sub;
        opt.innerText = sub;
        select.appendChild(opt);
    });

    // Load saved marks
    fetch('/api/marks')
        .then(res => res.json())
        .then(data => {
            subjectMarks = data;
            renderChart();
        });
}

function updateGraphMarks() {
    const subject = document.getElementById('graphSubjectSelect').value;
    const marks = parseFloat(document.getElementById('graphMarksInput').value);

    if (isNaN(marks) || marks < 0 || marks > 100) {
        alert("Please enter valid marks (0-100)");
        return;
    }

    subjectMarks[subject] = marks;

    // Save to backend
    fetch('/api/marks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subjectMarks)
    });

    document.getElementById('graphMarksInput').value = '';
    renderChart();
}

function renderChart() {
    const ctx = document.getElementById('performanceChart').getContext('2d');

    // Prepare data
    // Ensure order matches constant `subjects` array for consistency
    const dataValues = subjects.map(sub => subjectMarks[sub] || 0);
    const colors = dataValues.map(val => val < 40 ? '#ef4444' : (val < 70 ? '#f59e0b' : '#10b981'));

    if (chartInstance) {
        chartInstance.destroy();
    }

    chartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: subjects,
            datasets: [{
                label: 'Performance (%)',
                data: dataValues,
                backgroundColor: colors,
                borderRadius: 6,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });
}
