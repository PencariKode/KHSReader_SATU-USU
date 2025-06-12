const summaryGrid = document.getElementById("summaryGrid");
const courseList = document.getElementById("courseList");
const academicGrid = document.getElementById("academicGrid");
const surveyPill = document.getElementById("surveyPill");
const surveyState = document.getElementById("surveyState");
const connectionLabel = document.getElementById("connectionLabel");
const courseCount = document.getElementById("courseCount");
const statusPanel = document.getElementById("statusPanel");

function escapeHtml(value = "") {
	return String(value)
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#39;");
}

function createSummaryCard(label, value) {
	return `
		<article class="summary-card">
			<div class="label">${escapeHtml(label)}</div>
			<div class="value">${escapeHtml(value)}</div>
		</article>
	`;
}

function createDetailItem(label, value) {
	return `
		<div class="detail-item">
			<span class="label">${escapeHtml(label)}</span>
			<span class="value">${escapeHtml(value)}</span>
		</div>
	`;
}

function renderEmptyState(container, message) {
	container.innerHTML = `<div class="empty-state">${escapeHtml(message)}</div>`;
}

function renderPayload(payload) {
	if (!payload?.rawData?.data) {
		connectionLabel.textContent = "Menunggu data dari halaman SATU USU";
		surveyState.textContent = "Buka halaman KHS untuk menerima data dari Server";
		surveyPill.textContent = "Offline";
		summaryGrid.innerHTML = [
			createSummaryCard("NIM", "-"),
			createSummaryCard("Nama", "-"),
			createSummaryCard("Semester", "-"),
			createSummaryCard("Status", "Belum ada data")
		].join("");
		renderEmptyState(courseList, "Tidak ada data nilai yang bisa ditampilkan.");
		academicGrid.innerHTML = "";
		courseCount.textContent = "0 matakuliah";
		return;
	}

	const rawData = payload.rawData.data;
	const courseClasses = Array.isArray(rawData.course_classes) ? rawData.course_classes : [];
	const totalCredits = rawData.total_credits_taken ?? "-";
	const gpa = rawData.gpa ?? "-";
	const cgpa = rawData.cgpa ?? "-";
	statusPanel.style.display = "none";

	connectionLabel.textContent = `${payload.nama} • ${payload.nim}`;

	summaryGrid.innerHTML = [
		createSummaryCard("NIM", payload.nim || "-"),
		createSummaryCard("Nama", payload.nama || "-"),
		createSummaryCard("Semester", payload.semester || "-"),
		createSummaryCard("Total SKS", `${totalCredits}`)
	].join("");

	courseCount.textContent = `${courseClasses.length} matakuliah`;

	if (courseClasses.length === 0) {
		renderEmptyState(courseList, "Tidak ada mata kuliah di data terakhir.");
	} else {
		courseList.innerHTML = courseClasses.map((kelas) => {
			const score = kelas.final_score ?? "N/A";
			const grade = kelas.grade_code ?? "N/A";
			const credits = kelas.credits ?? "-";
			const lecturers = Array.isArray(kelas.lecturers) ? kelas.lecturers : [];

			// Cek apakah ada lecturer yang belum survey (evaluation_status = 0)
			const needsSurvey = lecturers.some(l => l.evaluation_status === 0);
			const unsurveyed = lecturers.filter(l => l.evaluation_status === 0);

			let surveyButtonsHtml = "";
			if (needsSurvey && unsurveyed.length > 0) {
				const lecturer = unsurveyed[0];
				const semesterId = rawData.semester_id;
				const classId = kelas.class_id;
				const lecturerId = lecturer.user_id;

				const surveiUrl = `https://satu.usu.ac.id/mahasiswa/survei/evaluasi-dosen-mengajar/${semesterId}/isi-survei?lecturer=${lecturerId}&classId=${classId}`;

				surveyButtonsHtml = `
					<div class="course-buttons">
						<button class="btn-survey" data-survey-url="${escapeHtml(surveiUrl)}" title="Nilai belum muncul karena survei belum diisi!">Isi Survei</button>
					</div>
				`;
			}

			return `
				<article class="course-item">
						<div class="course-info">
							<div class="course-name"><span>[${escapeHtml(kelas.course_code || "-")}]</span> ${escapeHtml(kelas.course_name || "-")}</div>
						</div>
						<div class="grade-box">
							<strong class="${grade != "N/A" ? '' : 'grade-value-none'}">${needsSurvey && unsurveyed.length > 0 ? surveyButtonsHtml : grade != "N/A" ? `${escapeHtml(grade)} (${escapeHtml(score)})` : "Nilai belum keluar"}</strong>
							<span>${escapeHtml(String(credits))} SKS</span>
						</div>
					</article>
					`;
		}).join("");
	}

	academicGrid.innerHTML = [
		createDetailItem("Program Studi", rawData.major_name || "-"),
		createDetailItem("Fakultas", rawData.faculty_name || "-"),
		createDetailItem("Dosen PA", rawData.academic_supervisor?.full_name || "-"),
		createDetailItem("IPK", cgpa),
		createDetailItem("IPS", gpa),
		createDetailItem("Status Proses", rawData.process?.approved ? "Disetujui" : "Belum disetujui")
	].join("");
}

async function loadLatestPayload() {
	try {
		const result = await chrome.storage.local.get("latestStudyCardPayload");
		renderPayload(result.latestStudyCardPayload);
	} catch (error) {
		connectionLabel.textContent = "Gagal memuat data";
		surveyState.textContent = "Storage extension tidak dapat diakses";
		surveyPill.textContent = "Error";
		renderEmptyState(courseList, "Tidak bisa membaca data dari storage.");
		academicGrid.innerHTML = "";
		summaryGrid.innerHTML = "";
		courseCount.textContent = "0 matakuliah";
		console.error("Gagal memuat payload terakhir:", error);
	}
}

chrome.storage.onChanged.addListener((changes, areaName) => {
	if (areaName === "local" && changes.latestStudyCardPayload) {
		renderPayload(changes.latestStudyCardPayload.newValue);
	}
});

// Event delegation: handle survey button clicks (CSP-compliant)
courseList.addEventListener("click", (event) => {
	const btn = event.target.closest(".btn-survey");
	if (btn && btn.dataset.surveyUrl) {
		chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
			const activeTab = tabs?.[0];
			if (activeTab?.id != null) {
				chrome.scripting.executeScript({
					target: { tabId: activeTab.id },
					func: (destinationUrl) => {
						window.location.assign(destinationUrl);
					},
					args: [btn.dataset.surveyUrl]
				});
				chrome.runtime.reload();
			}
		});
	}
});

document.addEventListener("DOMContentLoaded", loadLatestPayload);