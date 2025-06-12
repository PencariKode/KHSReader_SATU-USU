const randomMinInput = document.getElementById("randomMin");
const randomMaxInput = document.getElementById("randomMax");
const noteInput = document.getElementById("noteInput");
const runButton = document.getElementById("runButton");
const submitButton = document.getElementById("submitButton");
const statusText = document.getElementById("statusText");

const MODE_LABELS = {
    right: "Rata kanan",
    left: "Rata kiri",
    random: "Random"
};

function getSelectedMode() {
    return document.querySelector('input[name="surveyMode"]:checked')?.value ?? "right";
}

function getClampedInteger(value, minimum, maximum, fallback) {
    const parsedValue = Number.parseInt(String(value), 10);
    if (Number.isNaN(parsedValue)) {
        return fallback;
    }

    return Math.min(maximum, Math.max(minimum, parsedValue));
}

function normalizeRange() {
    let minimum = getClampedInteger(randomMinInput.value, 1, 4, 1);
    let maximum = getClampedInteger(randomMaxInput.value, 1, 4, 4);

    if (minimum > maximum) {
        [minimum, maximum] = [maximum, minimum];
    }

    randomMinInput.value = String(minimum);
    randomMaxInput.value = String(maximum);

    return { minimum, maximum };
}

function updateModeLabel() {
    const mode = getSelectedMode();
	const isRandom = mode === "random";
	rangeControls.hidden = !isRandom;
	randomMinInput.disabled = !isRandom;
	randomMaxInput.disabled = !isRandom;
}

function updateSubmitState() {
    const hasContent = noteInput.value.trim().length > 0;
    submitButton.disabled = !hasContent;
    submitButton.setAttribute("aria-disabled", String(!hasContent));
}

function setStatus(message) {
    statusText.textContent = message;
}


function runAutomationInPage(mode, minimum, maximum, noteText) {
	const radioGroups = document.querySelectorAll('.ant-radio-group');

	for (const group of radioGroups) {
		let rate = 0;

		if (mode === "right") {
			rate = 4;
		} else if (mode === "left") {
			rate = 1;
		} else if (mode === "random") {
			rate = Math.floor(Math.random() * (maximum - minimum + 1)) + minimum;
		}

		const input = group.querySelector(`input[value="${rate}"]`);
		if (input) {
			input.click();
		}
	}

	const pageTextarea = document.querySelector("textarea");
	const pageSubmitButton = document.querySelector('.ant-btn[type="submit"]');

	if (noteText.trim().length > 0) {
        pageTextarea.value = noteText;
        pageTextarea.dispatchEvent(new Event("input", { bubbles: true }));
		if (pageSubmitButton) {
			pageSubmitButton.focus();
		}
	} else if (pageTextarea) {
		pageTextarea.focus();
		pageTextarea.scrollIntoView({ block: "center", behavior: "smooth" });
	}
}

async function runSurveyAutomation() {
    const mode = getSelectedMode();
    const { minimum, maximum } = normalizeRange();
    const noteText = noteInput.value;

    setStatus("Menjalankan automasi di tab survei aktif...");

    try {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!activeTab?.id) {
            setStatus("Tab aktif tidak ditemukan.");
            return;
        }

        await chrome.scripting.executeScript({
            target: { tabId: activeTab.id },
            func: runAutomationInPage,
            args: [mode, minimum, maximum, noteText]
        });

        if (noteText.trim().length > 0) {
            setStatus("Radio terisi. Fokus diarahkan ke tombol submit halaman.");
        } else {
            setStatus("Radio terisi. Fokus diarahkan ke textarea halaman untuk isi komentar.");
        }
    } catch (error) {
        console.error("Gagal menjalankan automasi survei:", error);
        setStatus("Gagal menjalankan automasi survei.");
    }
}

async function submitSurveyFromPopup() {
    const noteText = noteInput.value.trim();
    if (!noteText) {
        updateSubmitState();
        return;
    }

    runButton.click();

    setStatus("Mengklik tombol submit di halaman survei...");

    try {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!activeTab?.id) {
            setStatus("Tab aktif tidak ditemukan.");
            return;
        }

        await chrome.scripting.executeScript({
            target: { tabId: activeTab.id },
            func: () => {
                const submitButton = document.querySelector('.ant-btn[type="submit"]');
                if (submitButton) {
                    submitButton.click();
                }
            }
        });

        setStatus("Tombol submit di halaman survei sudah diklik.");
    } catch (error) {
        console.error("Gagal klik submit survei:", error);
        setStatus("Gagal mengklik submit di halaman survei.");
    }
}

const rangeControls = document.getElementById("rangeControls");

document.querySelectorAll('input[name="surveyMode"]').forEach((radioInput) => {
    radioInput.addEventListener("change", updateModeLabel);
});

randomMinInput.addEventListener("change", normalizeRange);
randomMaxInput.addEventListener("change", normalizeRange);

randomMinInput.addEventListener("input", updateModeLabel);
randomMaxInput.addEventListener("input", updateModeLabel);
noteInput.addEventListener("input", updateSubmitState);
runButton.addEventListener("click", runSurveyAutomation);
submitButton.addEventListener("click", submitSurveyFromPopup);

normalizeRange();
updateModeLabel();
updateSubmitState();
