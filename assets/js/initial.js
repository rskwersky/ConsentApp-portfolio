document.addEventListener("DOMContentLoaded", () => {
  let video = document.getElementById("video-box");
  video.muted = true;

  async function recording() {
    const stream = await navigator.mediaDevices
      .getUserMedia({
        video: true,
        audio: false,
      })
      .then((stream) => {
        video.srcObject = stream;
        video.play();

        const mediaRecorder = new MediaRecorder(stream, {
          mimeType: "video/webm",
        });

        recordButton = document.getElementById("record-button");
        let recording = false;
        let recordedChunks = [];
        recordButton.addEventListener("click", () => {
          if (recording) {
            mediaRecorder.stop();
            recordButton.classList.add("record-button-stopped");
            recordButton.classList.remove("record-button-fading");
            recordButton.innerHTML = "Record again";
          } else {
            recordedChunks = [];
            video.srcObject = stream;
            video.play()
            mediaRecorder.start();
            recordButton.classList.remove("record-button-stopped");
            recordButton.classList.add("record-button-fading");
            recordButton.innerHTML = "Recording...";
          }
          recording = !recording;
        });

        mediaRecorder.addEventListener("dataavailable", event => {
            if (event.data.size > 0) {
                recordedChunks.push(event.data);
            } 
        });
        mediaRecorder.addEventListener("stop", () => {
            const blob = new Blob(recordedChunks, {type: "video/webm"});
            const url = URL.createObjectURL(blob);
            document.getElementById("record-button-save").hidden = false;
            video.srcObject = null;
            video.src = url;
            video.loop = true;
            video.play();
        });
    });
  }
  recording();
});
