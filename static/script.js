const lines = [
    { id: "brand", text: "BriefReady" },
    { id: "tagline", text: "AI Project Intelligence" }
];

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

async function typeText(id, text) {
    const element = document.getElementById(id);
    if (!element) return;
    element.innerHTML = "";

    for (const letter of text) {
        const span = document.createElement("span");
        span.textContent = letter === " " ? "\u00A0" : letter;
        element.appendChild(span);
        await delay(95);
    }
}

async function startAnimation() {
    await typeText("brand", "BriefReady");
    await delay(400);
    await typeText("tagline", "AI Project Intelligence");
    await delay(300);

    document.getElementById("homeSubtitle")?.classList.add("visible");
    document.getElementById("homeActions")?.classList.add("visible");
}

function enterWorkspace() {
    const homeScreen = document.getElementById("homeScreen");
    const appShell = document.getElementById("appShell");

    homeScreen.classList.add("fade-out");
    setTimeout(() => {
        homeScreen.classList.add("hidden");
        appShell.classList.remove("hidden");
        showInputPage();
    }, 500);
}

function goHome() {
    const homeScreen = document.getElementById("homeScreen");
    const appShell = document.getElementById("appShell");

    appShell.classList.add("hidden");
    homeScreen.classList.remove("hidden", "fade-out");
}

function showInputPage() {
    const appShell = document.getElementById("appShell");
    appShell.classList.remove("bg-page-2");
    appShell.classList.add("bg-page-1");

    document.getElementById("inputView").classList.remove("hidden");
    document.getElementById("resultsView").classList.add("hidden");
    document.getElementById("topbarBackBtn")?.classList.add("hidden");
    document.getElementById("pageIndicator").textContent = "Step 1 of 2 · Input";
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function showResultsPage() {
    const appShell = document.getElementById("appShell");
    appShell.classList.remove("bg-page-1");
    appShell.classList.add("bg-page-2");

    document.getElementById("inputView").classList.add("hidden");
    document.getElementById("resultsView").classList.remove("hidden");
    document.getElementById("topbarBackBtn")?.classList.remove("hidden");
    document.getElementById("pageIndicator").textContent = "Step 2 of 2 · Intelligence Report";
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function goBackToInput() {
    showInputPage();
}

function startFreshRequest() {
    const textarea = document.getElementById("projectRequest");
    const charCount = document.getElementById("charCount");
    if (textarea) textarea.value = "";
    if (charCount) charCount.textContent = "0 characters";
    showInputPage();
}

function newAnalysis() {
    goBackToInput();
}

document.addEventListener("DOMContentLoaded", () => {
    startAnimation();

    const textarea = document.getElementById("projectRequest");
    const charCount = document.getElementById("charCount");

    if (textarea && charCount) {
        textarea.addEventListener("input", () => {
            charCount.textContent = `${textarea.value.length} characters`;
        });
    }
});

async function analyseProject() {
    const input = document.getElementById("projectRequest").value.trim();
    const loading = document.getElementById("loading");
    const errorBox = document.getElementById("errorMessage");
    const btn = document.getElementById("analyseBtn");

    errorBox.classList.add("hidden");

    if (input.length < 15) {
        errorBox.textContent = "Please enter a project request containing at least 15 characters.";
        errorBox.classList.remove("hidden");
        return;
    }

    loading.classList.remove("hidden");
    btn.disabled = true;

    try {
        const response = await fetch("/api/analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ project_request: input })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Failed to analyse request.");
        }

        renderResults(data);
        showResultsPage();
    } catch (err) {
        errorBox.textContent = err.message;
        errorBox.classList.remove("hidden");
    } finally {
        loading.classList.add("hidden");
        btn.disabled = false;
    }
}

function renderResults(data) {
    const analysis = data.analysis || {};
    const brief = analysis.project_brief || {};

    document.getElementById("reportTimestamp").textContent =
        new Date().toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
    document.getElementById("reportProjectTitle").textContent =
        brief.project_title && brief.project_title !== "To be confirmed"
            ? brief.project_title
            : "Project Requirement Intelligence Report";
    document.getElementById("summary").textContent = analysis.summary || "";
    document.getElementById("originalText").textContent = data.original_request || "";

    const confirmed = analysis.confirmed || [];
    const unclear = analysis.unclear || [];
    const missing = analysis.missing || [];
    const vague = analysis.vague_words || [];

    document.getElementById("confirmedCount").textContent = confirmed.length;
    document.getElementById("unclearCount").textContent = unclear.length;
    document.getElementById("missingCount").textContent = missing.length;
    document.getElementById("vagueCount").textContent = vague.length;

    document.getElementById("confirmedList").innerHTML = confirmed.length
        ? confirmed.map(item => `
            <div class="finding-item">
                <strong>${escapeHtml(item.requirement)}</strong>
                ${item.evidence ? `<span class="evidence-chip">"${escapeHtml(item.evidence)}"</span>` : ""}
            </div>
        `).join("")
        : `<p class="finding-meta">No explicitly confirmed requirements found.</p>`;

    document.getElementById("unclearList").innerHTML = unclear.length
        ? unclear.map(item => `
            <div class="finding-item">
                <strong>${escapeHtml(item.requirement)}</strong>
                <div class="finding-meta">${escapeHtml(item.reason || "")}</div>
                ${item.evidence ? `<span class="evidence-chip">"${escapeHtml(item.evidence)}"</span>` : ""}
            </div>
        `).join("")
        : `<p class="finding-meta">No unclear requirements detected.</p>`;

    document.getElementById("missingList").innerHTML = missing.length
        ? missing.map(item => `
            <div class="finding-item">
                <strong>${escapeHtml(item.requirement)}</strong>
                <div class="finding-meta">${escapeHtml(item.reason || "")}</div>
            </div>
        `).join("")
        : `<p class="finding-meta">No major missing details flagged.</p>`;

    document.getElementById("vagueList").innerHTML = vague.length
        ? vague.map(item => `
            <div class="finding-item">
                <strong>"${escapeHtml(item.word)}"</strong>
                <div class="finding-meta">${escapeHtml(item.clarification || "")}</div>
                ${item.evidence ? `<span class="evidence-chip">"${escapeHtml(item.evidence)}"</span>` : ""}
            </div>
        `).join("")
        : `<p class="finding-meta">No vague buzzwords detected.</p>`;

    const formatList = arr => (arr && arr.length)
        ? `<ul>${arr.map(x => `<li>${escapeHtml(x)}</li>`).join("")}</ul>`
        : `<p>To be confirmed</p>`;

    document.getElementById("briefOutput").innerHTML = `
        <div class="brief-section">
            <h4>Project Title</h4>
            <p>${escapeHtml(brief.project_title || "To be confirmed")}</p>
        </div>
        <div class="brief-section">
            <h4>Objective</h4>
            <p>${escapeHtml(brief.objective || "To be confirmed")}</p>
        </div>
        <div class="brief-section">
            <h4>Confirmed Scope</h4>
            ${formatList(brief.scope)}
        </div>
        <div class="brief-section">
            <h4>Timeline</h4>
            <p>${escapeHtml(brief.timeline || "To be confirmed")}</p>
        </div>
        <div class="brief-section">
            <h4>Constraints</h4>
            ${formatList(brief.constraints)}
        </div>
        <div class="brief-section">
            <h4>Acceptance Criteria</h4>
            ${formatList(brief.acceptance_criteria)}
        </div>
    `;

    const deliverables = analysis.deliverables || [];
    document.getElementById("deliverablesList").innerHTML = deliverables.length
        ? deliverables.map(d => `
            <div class="finding-item">
                <strong>${escapeHtml(d.item)}</strong>
                <div class="finding-meta">Status: ${escapeHtml(d.status || "To be confirmed")}</div>
            </div>
        `).join("")
        : `<p class="finding-meta">No deliverables specified.</p>`;

    const questions = analysis.client_questions || [];
    document.getElementById("questionsList").innerHTML = questions.length
        ? questions.map(q => `
            <div class="finding-item">
                <span class="priority-pill">${escapeHtml(q.priority || "Medium")} Priority</span>
                <strong>${escapeHtml(q.question)}</strong>
            </div>
        `).join("")
        : `<p class="finding-meta">No client clarification questions generated.</p>`;
}

function copyBrief() {
    const briefText = document.getElementById("briefOutput").innerText;
    navigator.clipboard.writeText(briefText).then(() => {
        alert("Project brief copied to clipboard!");
    });
}

function downloadReport() {
    const title = document.getElementById("reportProjectTitle").innerText;
    const summary = document.getElementById("summary").innerText;
    const original = document.getElementById("originalText").innerText;
    const brief = document.getElementById("briefOutput").innerText;

    const content = [
        "BRIEFREADY — AI PROJECT INTELLIGENCE REPORT",
        "===========================================",
        `PROJECT: ${title}`,
        `SUMMARY: ${summary}`,
        "",
        "ORIGINAL REQUEST:",
        original,
        "",
        "GENERATED PROJECT BRIEF:",
        brief
    ].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "BriefReady_Project_Report.txt";
    link.click();
}

function escapeHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}