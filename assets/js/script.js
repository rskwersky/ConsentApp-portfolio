document.addEventListener('DOMContentLoaded', function () {
    const darkModeToggle = document.getElementById('mode');
    const mode = document.getElementById('mode');
    const repeat = document.getElementById('repeat');
    const logo = document.getElementById('largelogo');

    console.log(darkModeToggle);
    darkModeToggle.addEventListener('click', function () {
        console.log('dark mode button clicked');
        document.body.classList.toggle('dark-mode');
        
        if (document.body.classList.contains('dark-mode')) {
            mode.src = "assets/img/lightmode.svg";
            repeat.src = "assets/img/dark-repeat.svg";
            logo.src = "assets/img/largelogo.svg";
        } else {
            mode.src = "assets/img/darkmode.svg";
            repeat.src = "assets/img/repeat.svg";
            logo.src = "assets/img/darklargelogo.svg";
        }
    });
});

