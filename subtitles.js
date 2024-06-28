// assets/js/subtitles.js

function parseSRT(data) {
    const pattern = /(\d+)\s+(\d{2}:\d{2}:\d{2}\.\d{3}) --> (\d{2}:\d{2}:\d{2}\.\d{3})\s+([\s\S]*?)(?=\n+\d+\n+\d{2}:\d{2}:\d{2}\.\d{3} -->|\n*$)/gm;
    let matches;
    let result = [];

    while ((matches = pattern.exec(data)) !== null) {
        result.push({
            id: matches[1],
            startTime: matches[2],
            endTime: matches[3],
            text: matches[4].replace('\n', '<br>')
        });
    }
    return result;
}

function timeStringToSeconds(timeString) {
    const parts = timeString.split(':');
    const secondsParts = parts[2].split('.');
    return parseInt(parts[0], 10) * 3600 + parseInt(parts[1], 10) * 60 + parseInt(secondsParts[0], 10) + parseInt(secondsParts[1], 10) / 1000;
}

function scrollToHighlighted() {
    const highlighted = document.querySelector('.caption.highlight');
    if (highlighted) {
        highlighted.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const video = document.getElementById('video-overlay');
    const transcriptBox = document.getElementById('transcript-box');
    const subtitles = document.getElementById('subtitles');

    fetch(subtitles.src)
        .then(response => response.text())
        .then(data => {
            const captions = parseSRT(data);
            captions.forEach(caption => {
                const span = document.createElement('span');
                span.innerHTML = caption.text;
                span.dataset.startTime = timeStringToSeconds(caption.startTime);
                span.classList.add('caption');
                span.addEventListener('click', () => {
                    video.currentTime = span.dataset.startTime;
                    video.play();
                });
                transcriptBox.appendChild(span);
            });

            video.addEventListener('timeupdate', () => {
                const currentTime = video.currentTime;
                captions.forEach((caption, index) => {
                    const captionElement = transcriptBox.children[index];
                    const startTime = timeStringToSeconds(caption.startTime);
                    const endTime = timeStringToSeconds(caption.endTime);
                    if (currentTime >= startTime && currentTime <= endTime) {
                        captionElement.classList.add('highlight');
                    } else {
                        captionElement.classList.remove('highlight');
                    }
                });
                scrollToHighlighted();
            });
        });
});
