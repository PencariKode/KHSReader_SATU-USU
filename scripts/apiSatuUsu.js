(function () {
  const origOpen = XMLHttpRequest.prototype.open;
  const origSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (method, url, async, user, password) {
    this._url = url;
    return origOpen.apply(this, arguments);
  };

  XMLHttpRequest.prototype.send = function (body) {
    this.addEventListener("load", function () {
      if (this._url && this._url.includes("/api/study-card/semester/")) {

        try {

          const response = JSON.parse(this.responseText);
          if (response?.status !== "success") throw new Error("Response status is not success");
          const data = response.data;
          let isAllNull = true;
          const listNilai = data.course_classes.map(kelas => {
            if (kelas.final_score !== null && kelas.grade_code !== null) isAllNull = false;
            return {
              kode_matkul: kelas.course_code,
              nama_matkul: kelas.course_name,
              sks: kelas.credits,
              nilai_angka: kelas.final_score || "N/A",
              nilai_huruf: kelas.grade_code || "N/A",
              lecturers: kelas.lecturers
            }
          });

          const hasil = {
            nim: data.nim,
            nama: data.name,
            semester: data.semester_name,
            isAllNull,
            listNilai,
            rawData: response
          }
          
          // console.log("[INJECTED] Mengirim postMessage ke content script");
          window.postMessage({
            direction: "to-extension",
            payload: hasil
          }, "*");
        } catch (e) {
          console.error("Error processing response:", e);
        }

      }
    });

    return origSend.apply(this, arguments);
  };
})();
