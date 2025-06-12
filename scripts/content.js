// (async function () {
//     const URL_NOW = ((window.location.href).split("/mahasiswa")[1]) || "";

//     if (URL_NOW.includes("isi-survei")) surveiFunc(URL_NOW);
//     else mainFunc(URL_NOW);


// })();


// function mainFunc(urlNow = "") {

// }

// function surveiFunc(urlNow = "") {
//     const urlParam = Object.fromEntries((new URLSearchParams(window.location.search)).entries());
// }

(function () {
    console.log("[EXT] content.js aktif");
    const script = document.createElement('script');
    // gunakan path yang sesuai dengan struktur extension
    script.src = chrome.runtime.getURL('scripts/apiSatuUsu.js');
    script.onload = () => script.remove(); // Bersihkan setelah inject
    (document.head || document.documentElement).appendChild(script);

    window.addEventListener("message", function (event) {
        if (event.source !== window) return;
        if (event.data?.direction === "to-extension") {
            console.log("[EXT] Menerima postMessage dari injected.js:", event.data.payload);
            try {
                chrome.runtime.sendMessage({
                    from: "cek-nilai",
                    data: event.data.payload
                });
            } catch (error) {
                console.error("[EXT] Gagal mengirim pesan ke background:", error);
            }
        }
    });
})();