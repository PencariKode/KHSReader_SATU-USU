function getPopupByUrl(url = "") {
    try {
        const parsedUrl = new URL(url);

        const isMahasiswaPage = parsedUrl.pathname.includes("/mahasiswa");
        const isSurveiPage = parsedUrl.pathname.includes("isi-survei");

        if (isMahasiswaPage && isSurveiPage) {
            return "popup/survei/popup.html";
        }

        return "popup/popup.html";
    } catch (error) {
        return "popup/popup.html";
    }
}

async function saveLatestStudyCardPayload(payload) {
    try {
        await chrome.storage.local.set({
            latestStudyCardPayload: payload,
            latestStudyCardPayloadUpdatedAt: Date.now()
        });
    } catch (error) {
        console.error("Gagal menyimpan payload study card:", error);
    }
}

async function updatePopup(tabId) {
    try {
        const tab = await chrome.tabs.get(tabId);

        const popup = getPopupByUrl(tab.url);

        await chrome.action.setPopup({
            tabId,
            popup
        });
    } catch (error) {
        console.error("Gagal update popup:", error);
    }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.from !== "cek-nilai" || !message?.data) {
        return;
    }

    saveLatestStudyCardPayload(message.data)
        .finally(() => {
            sendResponse({ ok: true });
        });

    if (sender?.tab?.id) {
        updatePopup(sender.tab.id);
    }

    return true;
});

chrome.tabs.onActivated.addListener((activeInfo) => {
    updatePopup(activeInfo.tabId);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
    if (changeInfo.url || changeInfo.status === "complete") {
        updatePopup(tabId);
    }
});