
document.addEventListener('DOMContentLoaded', function () {
    const subtitles = document.getElementById('subtitles');
    const container = document.getElementById('transcript');
    const videoOverlay = document.getElementById('video-overlay');
    videoOverlay.appendChild(subtitles);
    const track = videoOverlay.textTracks[0];
    console.log("track: ", track);
    const cues = track.cues;
    console.log("cues: ", cues);

    track.mode = 'hidden';


    for (let i = 0; i < cues.length; i++) {
        const cue = cues[i];
        const captionDiv = document.createElement('div');
        captionDiv.classList.add('caption');
        captionDiv.textContent = cue.text;
        captionDiv.dataset.startTime = cue.startTime;
        captionsContainer.appendChild(captionDiv);

        captionDiv.addEventListener('click', function() {
            videoOverlay.currentTime = cue.startTime;
        })
    }

});