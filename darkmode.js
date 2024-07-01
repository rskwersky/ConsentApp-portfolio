document.addEventListener('DOMContentLoaded', function () {

    const darkModeToggle = document.getElementById('mode');
    const mode = document.getElementById('mode');
    const repeat = document.getElementById('repeat');
    const logo = document.getElementById('largelogo');
    const video = document.getElementById('video-overlay');
    const openEye = document.getElementById('open');
    const closedEye = document.getElementById('closed');

    console.log(darkModeToggle);

    let changeSrc = function(element, source) {
        if (element !== null) {
            element.src = source
        }
    }

    let switchDark = function(setDarkMode) {
        if (setDarkMode) {
            changeSrc(mode, "assets/img/lightmode.svg");
            changeSrc(repeat, "assets/img/dark-repeat.svg");
            changeSrc(logo, "assets/img/darklargelogo.svg");
            document.body.classList.add('dark-mode');
            
        } else {
            changeSrc(mode, "assets/img/darkmode.svg");
            changeSrc(repeat, "assets/img/repeat.svg");
            changeSrc(logo, "assets/img/largelogo.svg");
            document.body.classList.remove('dark-mode');
        }
        sessionStorage.setItem('dark-mode', (setDarkMode));
    }
    let state = sessionStorage.getItem('dark-mode')
    console.log("switching state", state)
    switchDark(state === "true");



    darkModeToggle.addEventListener('click', function () {
        console.log('dark mode button clicked');
        switchDark(!(document.body.classList.contains('dark-mode')));   
    });

    repeat.addEventListener('click', function () {
        console.log('repeat button clicked');
        document.getElementById('video-overlay').currentTime = 0;
    });

    video.addEventListener('timeupdate', function () {
        const halfwayPoint = video.duration / 4;
        
        if (video.currentTime >= halfwayPoint) {
            closedEye.style.display = 'none';
            openEye.style.display = 'block';
        } else {
            closedEye.style.display = 'block';
            openEye.style.display = 'none';
        }
    });

    const videoElement = document.getElementById('video-overlay');
    const outputCanvas = document.getElementById('output_canvas');
    const signsText = document.getElementById('signs');

// Hide the canvas initially
    outputCanvas.style.visibility = 'hidden';
    signsText.style.visibility = 'hidden';

    videoElement.addEventListener('loadedmetadata', () => {
    const halfwayPoint = videoElement.duration / 4;

    videoElement.addEventListener('timeupdate', () => {
    if (videoElement.currentTime >= halfwayPoint) {
      // Show the canvas
      outputCanvas.style.visibility = 'visible';
      signsText.style.visibility = 'visible';

    }
  });
});
});
