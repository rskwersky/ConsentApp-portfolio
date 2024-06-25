import { loopMode } from "../../script.js";

//When body in HTML is loaded, start the events
window.addEventListener("load", startLoading, false);
let thisTag = document.getElementById("videosID");
thisTag.addEventListener("change", videoSelectionClicked, false);

var videosFolder = './';

// New config system -- Keep 3 configs seperate and use one of them depending on usage
const serverReadURL = 'https://captions.us/ccsettings/api/read.php?pid=';
const serverPostURL = 'https://captions.us/ccsettings/api/batch_create.php';
const cfgValidTypes = ['json', 'cookies', 'server'];
const cfgJsonFile = 'drrpconfig.json';

const cfgDefaults = {
    back: 0.8,
    videoaudiocontrol: false,
    font: 1.8,
    top: 90,
    loop: false,
    texteffect: '',
    backcolor: 'black',
    left: 30,
    forecolor: 'white'
};

const cfgFullDefaults = {
    back: 0.8,
    videoaudiocontrol: false,
    font: 1.8,
    top: 90,
    loop: false,
    lines: 2,
    scroll: 0.5,
    texteffect: '',
    backcolor: 'black',
    left: 30,
    charsline: 32,
    forecolor: 'white'
};


var cfg;
var cfgSource;
var cfgUserID;
var cfgSelectedJSON;
var cfgRunningVideo;
var doLoop;

async function startLoading() {
    await cfgInit();
    presetsClicked();
    //updateMainVideo(1);
    // await loadCaptions(true, "WebcamOn.m4v", true);
}

addEventListener('beforeunload', (event) => {
    cfgSave();
    // event.preventDefault();
});

export function getSelectedVideo(videoName) {
    if ((videoName != null) && (videoName != '')) return (videoName);
    else {
        if (cfgRunningVideo) return (cfgRunningVideo);
    }

    var e = document.getElementById("videosID");
    if ((e == null) || (e.selectedIndex == -1) || (e.options == null)) return "";  // return if invalid lookups
    let selectedVideo = videosFolder + e.options[e.selectedIndex].text;
    return selectedVideo;
}

function hasCookieKey(name) {
    return document.cookie.indexOf(name + '=') >= 0;
}

async function cfgGetServer() {
    let res = await fetch(cookieReadServerURL + cfgUserID)
    if (res.status == 200) return await res.json();
}

async function cfgGetJson() {
    let res = await fetch(cfgJsonFile)
    if (res.status == 200) return await res.json();
}

async function cfgInit() {
    cfg = {};
    cfgSource = 'cookies'; // For now
    cfgUserID = 0;
    cfgSelectedJSON = '';
    cfgRunningVideo = '';

    // Json configs
    cfg['json'] = await cfgGetJson();

    // Server config if available
    cfg['server'] = {};
    cfgUserID = getQueryURLParams().pid;
    if (cfgUserID == undefined) cfgUserID = '';
    if ((cfgUserID != '') && serverReadURL && serverPostURL) {
        cfgSource = 'server';
        var theresults = await cfgGetServer();
        if (theresults?.success && theresults.body) {
            if (theresults.body.forecolor) cfg['server'] = theresults.body;
            else {
                await cfgSave();
            }
        }
    }

    // Proceed fill menus
    loadSelectedJSON();
    cfgUpdateMenus();
}

function cfgUpdateMenus() {
    if (!cfg['json']) {
        alert('ERROR: Config file of ' + jsonConfigFile + ' is missing. Please fix.');
        return;
    }

    updateVideosList();
    updatePresetsList();
    updateColorLists();
    updateEffectsLists();

    // Sliders & checkboxes configs
    $("#videoAudioControlID").prop("checked", cfgGetValue('videoaudiocontrol').val == "true");
    $("#charsLineSliderID").val(cfgGetValue('charsline').val);
    $("#backTransSliderID").val(cfgGetValue('back').val);
    $("#fontSizeSliderID").val(cfgGetValue('font').val);
    $("#linesSliderID").val(cfgGetValue('lines').val);
    $("#leftSliderID").val(cfgGetValue('left').val);
    $("#topSliderID").val(cfgGetValue('top').val);
    $("#scrollSliderID").val(cfgGetValue('scroll').val);

    loadSliders();

    //Foreground color config
    var colorList = ""
    standardColors.forEach(function (item) {
        let selectedWord = ""
        if (item == cfgGetValue('forecolor').val) selectedWord = " selected"
        colorList += '<option value="' + item + '"' + selectedWord + '>' + item + '</option>';
    });
    var thisTag = document.getElementById("foreColorListID");
    thisTag.innerHTML = '<select name="capforecolor" id="foreColorListID">' + colorList + '</select>'
    thisTag.addEventListener("change", foreColorSelected, false);

    //Background color config
    colorList = ""
    standardColors.forEach(function (item) {
        let selectedWord = ""
        if (item == cfgGetValue('backcolor').val) selectedWord = ' selected';
        colorList += '<option value="' + item + '"' + selectedWord + '>' + item + '</option>';
    });
    thisTag = document.getElementById("backColorListID");
    thisTag.innerHTML = '<select name="capbackcolor" id="backColorListID">' + colorList + '</select>'
    // thisTag.innerHTML = '<select name="capbackcolor" id="backColorListID" onChange="backColorSelected()" ;>' + colorList + '</select>'
    thisTag.addEventListener("change", backColorSelected, false);

    // update PresetsList config 
    var str = '<select name="Caption Preset:" id="captionStyleID">';
    // var str = '<select name="Caption Preset:" id="captionStyleID" onChange="presetsClicked()" ;>';
    cfg['json'].presets.forEach(function (item) {
        str += '<option value="' + item.id + '"' + '>' + item.label + '</option>';
    });
    str += '</select>'
    thisTag = document.getElementById("optionsListDiv");
    thisTag.innerHTML = str
    thisTag.addEventListener("change", presetsClicked, false);

    listenForWindowResized();
}

function cfgGetValue(name) {
    const debug = false;
    if (!cfgSource in cfgValidTypes) {
        console.log('cfgGetValue: Error: Invalid cfgSource:', cfgSource);
        return '';
    }

    // Get value from either server or cookie. If not, get from current preset in drrpconfig.json
    var val = '';
    var src = '';
    let found = false; // Reliable check if key is there but has empty value

    if ((cfgSource == 'cookies') && hasCookieKey(name)) {
        val = getCookie(name);
        found = true;
        src = 'cookies';
        if (debug) console.log('Found in Cookies: Name:', name, 'Value:', val);
    }

    if ((cfgSource == 'server') && (name in cfg['server'])) {
        val = cfg['server'][name];
        if (debug) console.log('Found in server: Name:', name, 'Value:', val);
        found = true;
        src = 'server';
    }

    if (!found && (name in cfgSelectedJSON)) {
        val = cfgSelectedJSON[name]; // Try JSON if fails
        if (debug) console.log('Found in JSON: Name:', name, 'Value:', val);
        found = true;
        src = 'json';
    }

    if (!found && (name in cfgFullDefaults)) {
        val = cfgFullDefaults[name]
        if (debug) console.log('Found in full defaults list: Name:', name, 'Value:', val);
        found = true;
        src = 'fulldefaults';
    }

    if (!found) {
        console.log('cfgGetValue: keyname:', name, 'was not found from all config sources');
        return ['', 'notfound'];
    }

    return { val: val, src: src };
}

function cfgPutValue(name, value) {
    const debug = false;

    if (!cfgSource in cfgValidTypes) {
        console.log('cfgPutValue: Error: Invalid cfgSource:', cfgSource);
        return;
    }

    if (debug) console.log('cfgPutValue: cfgSource:', cfgSource)

    if ((cfgSource == 'json') || (cfgSource == 'server')) cfg[cfgSource][name] = value;

    if (cfgSource == 'cookies') {
        // Don't save cookie if the source is from other than cookie and already is at same value.
        let get = cfgGetValue(name);
        if ((get.src == 'cookies') || (get.val != value)) setCookie(name, value);
    }
}

async function cfgPostJSON(data) {
    try {
        const response = await fetch(cookieSaveServerURL, {
            method: "POST", // or 'PUT'
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(data),
        });

        const result = await response.json();
    } catch (error) {
        console.error("Error:", error);
    }
}

function onUnload() {
    cfgSave();
}

export async function cfgSave() {
    // Gets called directly from index.html's menu close click
    if (cfgSource == 'server') {
        saveValue = Object.assign({ pid: Number(cfgUserID) }, cfg['server']);
        await cfgPostJSON(saveValue);
    }
}

function foreColorSelected() {
    cfgPutValue('forecolor', $("#foreColorListID option:selected").text());
    $(".rollup-cc").children("div").css("color", buildRGBString(cfgGetValue('forecolor').val));
}

function backColorSelected() {
    cfgPutValue('backcolor', $("#backColorListID option:selected").text());
    $(".rollup-cc").children("div").css("background-color", buildRGBAString(cfgGetValue('backcolor').val, cfgGetValue('back').val));
}

var jsonConfigFile = "drrpconfig.json";
var captionData = [];
var lineCount = 0;
var captionPtr = 0;
var lineTimer = null;
var wordsTimer = null;
var lines;
var marginCSSUpdated = false;
var savedVideoPos = 0;
var scrollingNow = false;
var StartVideoAtSRTFirstLine = false;

// Word timer related
var words;
var wordsPtr;
var wordDelay;

var cookiesDefault = {
    back: 0.8,
    videoaudiocontrol: false,
    font: 1.8,
    top: 90,
    lines: 2,
    scroll: 0.5,
    texteffect: "",
    backcolor: "black",
    left: 30,
    back: 0.8,
    charsline: 32,
    loop: false,
    forecolor: "white"
};

// Cookie server related
var cfgUseServer = true;
const cookieReadServerURL = 'https://captions.us/ccsettings/api/read.php?pid=';
const cookieSaveServerURL = 'https://captions.us/ccsettings/api/batch_create.php';

// Others
var Yes = "Yes";
var No = "No";

const standardColors = ["black",
    "white",
    "yellow",
    "blue",
    "green",
    "red",
    "magenta",
    "cyan"
];

var colorsLookup = {
    "aliceblue": "#f0f8ff",
    "antiquewhite": "#faebd7",
    "aqua": "#00ffff",
    "aquamarine": "#7fffd4",
    "azure": "#f0ffff",
    "beige": "#f5f5dc",
    "bisque": "#ffe4c4",
    "black": "#000000",
    "blanchedalmond": "#ffebcd",
    "blue": "#0000ff",
    "blueviolet": "#8a2be2",
    "brown": "#a52a2a",
    "burlywood": "#deb887",
    "cadetblue": "#5f9ea0",
    "chartreuse": "#7fff00",
    "chocolate": "#d2691e",
    "coral": "#ff7f50",
    "cornflowerblue": "#6495ed",
    "cornsilk": "#fff8dc",
    "crimson": "#dc143c",
    "cyan": "#00ffff",
    "darkblue": "#00008b",
    "darkcyan": "#008b8b",
    "darkgoldenrod": "#b8860b",
    "darkgray": "#a9a9a9",
    "darkgreen": "#006400",
    "darkkhaki": "#bdb76b",
    "darkmagenta": "#8b008b",
    "darkolivegreen": "#556b2f",
    "darkorange": "#ff8c00",
    "darkorchid": "#9932cc",
    "darkred": "#8b0000",
    "darksalmon": "#e9967a",
    "darkseagreen": "#8fbc8f",
    "darkslateblue": "#483d8b",
    "darkslategray": "#2f4f4f",
    "darkturquoise": "#00ced1",
    "darkviolet": "#9400d3",
    "deeppink": "#ff1493",
    "deepskyblue": "#00bfff",
    "dimgray": "#696969",
    "dodgerblue": "#1e90ff",
    "firebrick": "#b22222",
    "floralwhite": "#fffaf0",
    "forestgreen": "#228b22",
    "fuchsia": "#ff00ff",
    "gainsboro": "#dcdcdc",
    "ghostwhite": "#f8f8ff",
    "gold": "#ffd700",
    "goldenrod": "#daa520",
    "gray": "#808080",
    "green": "#008000",
    "greenyellow": "#adff2f",
    "honeydew": "#f0fff0",
    "hotpink": "#ff69b4",
    "indianred ": "#cd5c5c",
    "indigo": "#4b0082",
    "ivory": "#fffff0",
    "khaki": "#f0e68c",
    "lavender": "#e6e6fa",
    "lavenderblush": "#fff0f5",
    "lawngreen": "#7cfc00",
    "lemonchiffon": "#fffacd",
    "lightblue": "#add8e6",
    "lightcoral": "#f08080",
    "lightcyan": "#e0ffff",
    "lightgoldenrodyellow": "#fafad2",
    "lightgrey": "#d3d3d3",
    "lightgreen": "#90ee90",
    "lightpink": "#ffb6c1",
    "lightsalmon": "#ffa07a",
    "lightseagreen": "#20b2aa",
    "lightskyblue": "#87cefa",
    "lightslategray": "#778899",
    "lightsteelblue": "#b0c4de",
    "lightyellow": "#ffffe0",
    "lime": "#00ff00",
    "limegreen": "#32cd32",
    "linen": "#faf0e6",
    "magenta": "#ff00ff",
    "maroon": "#800000",
    "mediumaquamarine": "#66cdaa",
    "mediumblue": "#0000cd",
    "mediumorchid": "#ba55d3",
    "mediumpurple": "#9370d8",
    "mediumseagreen": "#3cb371",
    "mediumslateblue": "#7b68ee",
    "mediumspringgreen": "#00fa9a",
    "mediumturquoise": "#48d1cc",
    "mediumvioletred": "#c71585",
    "midnightblue": "#191970",
    "mintcream": "#f5fffa",
    "mistyrose": "#ffe4e1",
    "moccasin": "#ffe4b5",
    "navajowhite": "#ffdead",
    "navy": "#000080",
    "oldlace": "#fdf5e6",
    "olive": "#808000",
    "olivedrab": "#6b8e23",
    "orange": "#ffa500",
    "orangered": "#ff4500",
    "orchid": "#da70d6",
    "palegoldenrod": "#eee8aa",
    "palegreen": "#98fb98",
    "paleturquoise": "#afeeee",
    "palevioletred": "#d87093",
    "papayawhip": "#ffefd5",
    "peachpuff": "#ffdab9",
    "peru": "#cd853f",
    "pink": "#ffc0cb",
    "plum": "#dda0dd",
    "powderblue": "#b0e0e6",
    "purple": "#800080",
    "rebeccapurple": "#663399",
    "red": "#ff0000",
    "rosybrown": "#bc8f8f",
    "royalblue": "#4169e1",
    "saddlebrown": "#8b4513",
    "salmon": "#fa8072",
    "sandybrown": "#f4a460",
    "seagreen": "#2e8b57",
    "seashell": "#fff5ee",
    "sienna": "#a0522d",
    "silver": "#c0c0c0",
    "skyblue": "#87ceeb",
    "slateblue": "#6a5acd",
    "slategray": "#708090",
    "snow": "#fffafa",
    "springgreen": "#00ff7f",
    "steelblue": "#4682b4",
    "tan": "#d2b48c",
    "teal": "#008080",
    "thistle": "#d8bfd8",
    "tomato": "#ff6347",
    "turquoise": "#40e0d0",
    "violet": "#ee82ee",
    "wheat": "#f5deb3",
    "white": "#ffffff",
    "whitesmoke": "#f5f5f5",
    "yellow": "#ffff00",
    "yellowgreen": "#9acd32"
}

document.onkeydown = function (e) {
    switch (e.keyCode) {
        case 32: //space bar
            if ($("#thisVideo")[0].paused)
                $("#thisVideo")[0].play();
            else $("#thisVideo")[0].pause();
            break;
        default:
            return; // Do nothing for the rest
    }
};

function setCookie(cname, cvalue, exdays) {
    var d = new Date();
    d.setTime(d.getTime() + (exdays * 24 * 60 * 60 * 1000));
    var expires = "expires=" + d.toUTCString();
    document.cookie = cname + "=" + cvalue + ";" + expires + ";path=/";
}

function getCookie(cname, defaultValue) {
    var name = cname + "=";
    var decodedCookie = decodeURIComponent(document.cookie);
    var ca = decodedCookie.split(';');

    for (var i = 0; i < ca.length; i++) {
        var c = ca[i];
        while (c.charAt(0) == ' ') {
            c = c.substring(1);
        }
        if (c.indexOf(name) == 0) {
            return c.substring(name.length, c.length);
        }
    }
    setCookie(cname, defaultValue, 365);

    return defaultValue;
}

function eraseCookie(name) {
    var value = getCookie(name);
    setCookie(name, value, '-1');
}

export function removeExtension(filename) {
    var lastDotPosition = filename.lastIndexOf(".");
    if (lastDotPosition === -1) return filename;
    else return filename.substr(0, lastDotPosition);
}

export async function loadCaptions(reload, videoName, letsLoop) {
    if (typeof (letsLoop) == "boolean") doLoop = letsLoop;
    // MAIN PART
    const lineDividers = ['-', '>>>', '>>'];
    const timeLineDivider = '-->';
    var captionPtr = 0;
    var lineCount = 0;
    clearCaptions();
    captionData = [];
    var lineBuffer = '';
    var lineBufferStartTime = -1; // 
    var lineBufferEndTime = -1;
    var lineBufferOneWordDelay;

    function flushCaptionData() {
        if (lineBuffer == '') return;
        // It is full, flush to captionData
        lineBufferOneWordDelay = (lineBufferEndTime - lineBufferStartTime) / (lineBuffer.trim().split(' ').length);
        let thisData = [lineBufferStartTime.toFixed(2), lineBufferEndTime.toFixed(2), lineBuffer.trim(), parseInt(lineBufferOneWordDelay * 1000)];
        captionData.push(thisData);
        lineBuffer = '';
        lineBufferStartTime = lineBufferEndTime;
    }

    cfgRunningVideo = getSelectedVideo(videoName);

    if ((cfgRunningVideo == null) || (cfgRunningVideo == '')) return // Abort now if no video name

    var videoNameWithoutExt = removeExtension(cfgRunningVideo);


    // var s = document.getElementById("videosID");
    // var baseVideo = videosFolder + s.options[s.selectedIndex].text;

    let errorMsg = '';
    let srtFile = '';
    let srtLoaded = false;

    // If URL ccid then use this caption file
    let queryParamsCCID = getQueryURLParams().ccid;
    if (queryParamsCCID) {
        srtFile = videoNameWithoutExt + '.' + queryParamsCCID + '.srt';
    }
    else {
        srtFile = videoNameWithoutExt + '.srt';
    }

    var txtFile = new XMLHttpRequest();
    try {
        txtFile.open("GET", srtFile, true);
        txtFile.send(null);
        srtLoaded = true;
    } catch (err) {
        srtLoaded = false;
    }

    // if (srtLoaded) printStatus('Loading ' + srtFile + '...');

    txtFile.onreadystatechange = function () {
        if (txtFile.readyState === 4) { // Makes sure the document is ready to parse.
            if (txtFile.status === 200) { // Makes sure it's found the file.
                var lines = txtFile.responseText.split("\n");
                var thisLine = '';
                var validData = false;
                var startTime = 0;
                var endTime = 0;

                // Buffer: Fill up line as many words as possible as chars per line setting allows
                lineBuffer = ''; // Declared above
                lineBufferStartTime = -1; // 
                lineBufferEndTime = -1;

                var timeParts;
                var sectionLines;
                var tempLine;
                var oneWordDelay;
                var firstWord;

                while (lineCount <= lines.length) {
                    thisLine = lines[lineCount++];

                    if (!validData && (thisLine != null) && (thisLine.includes(timeLineDivider))) {
                        timeParts = thisLine.split(timeLineDivider);
                        timeParts.forEach(function (thisPart, partIndex) {
                            timeParts[partIndex] = thisPart.trim();
                        });
                        if (timeParts.length > 1) {
                            startTime = timeInSec(timeParts[0]);
                            endTime = timeInSec(timeParts[1]);
                            validData = true;
                        }

                        // Now, get all section lines until next blank return
                        sectionLines = '';
                        while (validData & (lineCount < lines.length)) {
                            tempLine = lines[lineCount++].trim();
                            validData = tempLine != '';
                            if (validData) {
                                sectionLines = sectionLines + ' ' + tempLine;
                            }
                        }

                        if (sectionLines.length > 0) {
                            // Get words list to determine one word delay and to build buffer
                            var sectionWords = sectionLines.trim().split(' ');
                            // Flatten and remove empty words for accurate countings
                            sectionWords = sectionWords.flat().filter(function (el) {
                                return el !== ''
                            });
                            oneWordDelay = (endTime - startTime) / (sectionWords.length);

                            // Append to buffer, if full, push to captionData list
                            while (sectionWords.length > 0) {
                                firstWord = sectionWords[0];
                                sectionWords.shift();

                                // Test if over chars per line setting limit -or- a line divider is detected
                                if (
                                    (lineBuffer.length + 1 + firstWord.length) > $("#charsLineSliderID").val() ||
                                    (lineDividers.indexOf(firstWord) >= 0)
                                ) {
                                    flushCaptionData();
                                }

                                if (lineBufferStartTime == -1) {
                                    lineBufferStartTime = startTime;
                                    lineBufferEndTime = startTime;
                                }
                                lineBuffer = lineBuffer + ' ' + firstWord;
                                lineBufferEndTime = lineBufferEndTime + oneWordDelay;
                            }
                            flushCaptionData(); // Any left overs
                        }
                    }
                }


                var thisMsg = '';
                if (errorMsg != '') thisMsg = thisMsg + ' (' + errorMsg + ')';
                // if (thisMsg == '') thisMsg = 'Loaded ' + srtFile;
                printStatus(thisMsg)
                afterLoadingCaptions(reload, videoName);
                // setTimerForNextLine();
            }
        }
    }
}

function videoControlClicked() {
    saveCookieVideoAudioControl();
    afterLoadingCaptions(true, '');
}

function windowResized() {
    fontMouseMove();
    topMouseMove();
    leftMouseMove();
    linesMouseUp();
    charslinesMouseMove();
}

function listenForWindowResized() {
    $(document).ready(function () {
        $(window).resize(function () {
            windowResized();
        });
    });
};

function charslinesMouseMove() {
    $("#charsLineTextID").html("Chars per line: " + $("#charsLineSliderID").val());
}

function charsLinesMouseUp() {
    charslinesMouseMove(); // To update printed value immediately
    let val = $("#charsLineSliderID").val()
    cfgPutValue('charsline', val);

    loadCaptions(false);
}

const hexToRgb = hex =>
    hex.replace(/^#?([a-f\d])([a-f\d])([a-f\d])$/i
        , (m, r, g, b) => '#' + r + r + g + g + b + b)
        .substring(1).match(/.{2}/g)
        .map(x => parseInt(x, 16))

function backMouseMove() {
    $("#backTransTextID").html("Opacity: " + Math.floor($("#backTransSliderID").val() * 100) + '%');
    let val = $("#backTransSliderID").val();
    $(".rollup-cc").children("div").css("background-color", buildRGBAString(cfgGetValue('backcolor').val, val));
}

function backMouseUp() {
    backMouseMove(); // To update printed value immediately
    let val = $("#backTransSliderID").val();
    cfgPutValue('back', val);
}

function fontMouseMove() {
    var thisFontSize;
    let thisWidth = $("#thisVideo").innerWidth();
    if (thisWidth) {
        if (!thisWidth) thisWidth = 1280;
        else thisFontSize = $("#fontSizeSliderID").val() * (thisWidth / 1280);
        $("#fontSizeTextID").html("Font: " + Math.round($("#fontSizeSliderID").val() * 50) + '%');
        $(".captionwindow").css("font-size", thisFontSize + "em");
        linesMouseUp();
    }
}

function fontMouseUp() {
    fontMouseMove(); // To update printed value immediately
    let val = $("#fontSizeSliderID").val()
    cfgPutValue('font', val);
}

function linesMouseMove() {
    $("#linesTextID").html("Lines: " + $("#linesSliderID").val());
}

function linesMouseUp() {
    linesMouseMove(); // To update printed value immediately
    let val = $("#linesSliderID").val()
    cfgPutValue('lines', val);
    $(".captionclipper").css('height', $(".rollup-cc").children("div").first().outerHeight() * val);

    // Remove or add extra lines if too many or not enough
    let divsCount = $("#myrollup .rollup-cc div").length;

    if (scrollingNow) divsCount -= 1; // Not counting extra line in scrolling period

    while (divsCount > $("#linesSliderID").val()) {
        $(".rollup-cc div").first().remove("div");
        divsCount -= 1;
    }

    while (divsCount < $("#linesSliderID").val()) {
        $(".rollup-cc").prepend("<div><span>&nbsp;</span></div>");
        $(".rollup-cc").children("div").first().css("visibility", "hidden");
        divsCount += 1;

    }
}

function leftMouseMove() {
    $("#leftTextID").html("Left: " + $("#leftSliderID").val() + '%');
    if ($("#thisVideo").outerWidth() > 0) {
        let thisLeft = parseInt($("#thisVideo").offset().left + ($("#thisVideo").innerWidth() * ($("#leftSliderID").val() / 100)));
        $(".captionwindow").css("left", thisLeft + "px");
    }
}

function leftMouseUp() {
    leftMouseMove(); // To update printed value immediately
    let val = $("#leftSliderID").val()
    cfgPutValue('left', val);
}

function positionCaptions() {
    if ($("#thisVideo").outerHeight() > 0) {
        let thisTop = parseInt($("#thisVideo").innerHeight() * ($("#topSliderID").val() / 100));
        $(".captionwindow").css("top", thisTop + "px");
    }
}

function topMouseMove() {
    $("#topTextID").html("Top: " + $("#topSliderID").val() + '%');
    let fullscreenbuttonheight = $("#fullscreen-button").innerHeight();
    positionCaptions();
}

function topMouseUp() {
    topMouseMove(); // To update printed value immediately
    let val = $("#topSliderID").val()
    cfgPutValue('top', val);
    positionCaptions();
}

function scrollMouseMove() {
    $("#scrollTextID").html("Scroll: " + $("#scrollSliderID").val() + ' sec');
}

function scrollMouseUp() {
    scrollMouseMove(); // To update printed value immediately
    let val = $("#scrollSliderID").val()
    cfgPutValue('scroll', val);
}

function videoClicked(e) {
    $('#leftSliderID').val(e.pageX);
    leftMouseMove();
    leftMouseUp();

    $('#topSliderID').val(e.pageY);
    topMouseMove();
    topMouseUp();
}

function loadSliders() {
    $("#videoAudioControlID").change(videoControlClicked);

    // $("#videoAreaID").dblclick(videoClicked);
    $("#backTransSliderID").mousemove(backMouseMove);
    $("#backTransSliderID").mouseup(backMouseUp);

    $("#fontSizeSliderID").mousemove(fontMouseMove);
    $("#fontSizeSliderID").mouseup(fontMouseUp);

    $("#leftSliderID").mousemove(leftMouseMove);
    $("#leftSliderID").mouseup(leftMouseUp);

    $("#topSliderID").mousemove(topMouseMove);
    $("#topSliderID").mouseup(topMouseUp);

    $("#scrollSliderID").mousemove(scrollMouseMove);
    $("#scrollSliderID").mouseup(scrollMouseUp);

    $("#linesSliderID").mousemove(linesMouseMove);
    $("#linesSliderID").mouseup(linesMouseUp);

    $("#charsLineSliderID").mousemove(charslinesMouseMove);
    $("#charsLineSliderID").mouseup(charsLinesMouseUp);

    backMouseMove();
    fontMouseMove();
    leftMouseMove();
    topMouseMove();
    scrollMouseMove();
    charslinesMouseMove();
    linesMouseMove();
    linesMouseUp(); // To adjust number of lines in CSS
}

async function fileExists(url) {
    try {
        const response = await fetch(url, {
            method: 'HEAD',
            cache: 'no-cache'
        });

        return response.status === 200;

    } catch (error) {
        return false;
    }
}

function printStatus(msg) {
    $("#statusLine").text(msg);
}

function clearCaptions() {
    clearTimers();
    wordsPtr = 0;
    words = [];
    $("#myrollup .rollup-cc").children().html("<span>&nbsp;</span>");
    $(".rollup-cc > div").css("visibility", "hidden");
}

function setCharAt(str, index, chr) {
    if (index > str.length - 1) return str;
    return str.substr(0, index) + chr + str.substr(index + 1);
}

function timeInSec(thisStr) {
    var thisStr = thisStr.trim();
    var inSecs;
    const colonPos = thisStr.indexOf(':');
    const commaPos = thisStr.indexOf(',');
    if (commaPos == 8) thisStr = setCharAt(thisStr, commaPos, ':');

    if (colonPos > 0) {
        let parts = thisStr.split(':');
        if (parts.length == 4) {
            const a = parseInt(parts[0]);
            const b = parseInt(parts[1]);
            const c = parseInt(parts[2]);
            const d = parseInt(parts[3]);
            inSecs = (a * 60 * 60) + (b * 60) + c + (d / 1000);
            return inSecs;
        }
        return 0;
    }
}

function startPlayingCaptions(seekMode) {
    if (typeof (thisVideo) == "undefined") return;
    var thisTime = thisVideo.currentTime;
    var thisPtr = 0;
    if (captionData.length == 0) return; // No caption lines, abort now.

    var found = (thisTime == 0) || (thisTime < parseFloat(captionData[thisPtr][1]));

    // Find the last caption before thisTime
    while ((thisPtr < captionData.length - 1) && (!found)) {
        thisPtr++;
        found = thisTime < parseFloat(captionData[thisPtr][0]); // Greater than end time
    }

    // Found, lets update.
    if (found) {
        clearCaptions();
        captionPtr = thisPtr;
        if (captionPtr > 0) {
            paintThisLine(captionData[thisPtr - 1][2]);
            $(".rollup-cc").children("div").last().css("visibility", "visible");
        }

        if ((!seekMode) && (thisPtr < captionData.length)) { // Make sure there is a next caption available
            setTimerForNextLine();
        }
    }
}

function setTimerForNextLine() {
    if (!$('#thisVideo')[0].paused && (captionPtr <= captionData.length - 1)) {
        const captionLine = captionData[captionPtr][2];
        const startTime = captionData[captionPtr][0];
        const endTime = captionData[captionPtr][1];
        wordDelay = captionData[captionPtr][3];
        captionPtr += 1;

        //Compute delay before first word
        let thisDelay = parseInt(1000 * parseFloat(startTime - $('#thisVideo')[0].currentTime));
        if (thisDelay <= 0) paintWords(captionLine, parseFloat(endTime - startTime));
        else setTimeout(paintWords, thisDelay, captionLine);
    }
}


function videoSelectionClicked() {
    let selectedVideo = getSelectedVideo('');
    loadCaptions(true, selectedVideo); // Wait for captions to be done reading and it will call afterLoadingCaptions()    
}

function toggleFullScreen() {
    if (!document.fullscreenElement) {
        var v = document.getElementById("videoAreaID");
        v.requestFullscreen();
        document.body.setAttribute("fullscreen", "");
    } else {
        document.exitFullscreen();
        document.body.removeAttribute("fullscreen");
    }
}

function afterLoadingCaptions(reload, videoName) {
    var firstTime;
    var lastTime;


    linesMouseUp(); // To see if it needs updated

    if (savedVideoPos > 0) {
        firstTime = savedVideoPos;
        savedVideoPos = 0;
    } else firstTime = parseInt(captionData[0][0] + 0.999);
    firstTime -= 1;
    if (firstTime < 0) firstTime = 0;
    lastTime = parseInt(captionData[captionData.length - 1][1] + 0.999);

    var jumpTag = '';
    if (StartVideoAtSRTFirstLine && ((firstTime > 0) || (lastTime > 0))) jumpTag = '#t=' + firstTime + ',' + lastTime;

    if (reload) {
        cfgRunningVideo = getSelectedVideo(videoName);
        var controlText = "";

        if ($("#videoAudioControlID").prop("checked")) controlText = 'controls ';
        if (doLoop) controlText += 'loop ';
        // if (cfgGetValue('loop').val) controlText += 'loop ';
        var videoHTML = '<video id="thisVideo" class="videobox" autoplay muted playsinline width="100%" ' + controlText + '>';
        videoHTML += '<source src="' + encodeURI(cfgRunningVideo + jumpTag);
        // videoHTML += '<source src="' + encodeURI(cfgRunningVideo + jumpTag);
        videoHTML += '">This browser does not support the video tag.</video>';

        var v = document.getElementById("videoAreaID");
        v.innerHTML = videoHTML;

        const mainRollUp = document.createElement("div");
        mainRollUp.setAttribute('id', 'myrollup');
        mainRollUp.setAttribute('class', 'captionwindow');
        mainRollUp.innerHTML = `
            <div class="captionclipper">
            <div class="rollup-cc"></div>
            </div>
        `;
        v.appendChild(mainRollUp);

        if (document.fullscreenEnabled) {
            const fullscreen_button = document.createElement("button");
            fullscreen_button.setAttribute('id', 'fullscreen-button');
            fullscreen_button.setAttribute('class', 'video-container');
            fullscreen_button.addEventListener("click", toggleFullScreen);
            fullscreen_button.innerHTML = `
                <svg viewBox="0 0 24 24">
                    <path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 
                    7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/>
                </svg>
                <svg viewBox="0 0 24 24">
                    <path d="M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 
                    11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z"/>
                </svg>
            `;
            v.appendChild(fullscreen_button);
        }

        $("#thisVideo").on("loadeddata", function () {
            windowResized();
            $("#thisVideo").on("seeked", onSeeked);
            $("#thisVideo").on("seeking", onSeeking);
            $("#thisVideo").on("playing", onPlaying);
            $("#thisVideo").on("pause", onPause);
            $("#thisVideo").on("ended", onEnded);
            // $("#thisVideo")[0].play();
        })
    } else {
        onPlaying()
    }
}

function onSeeked() {
    if (cfgGetValue('loop').val && (document.getElementById("thisVideo").currentTime < 1)) {
        loadCaptions(false);
    }
    else {
        clearCaptions();
        loadCaptions(false);
    }
}

function onSeeking() {
    clearCaptions();
    startPlayingCaptions(true);
}

function onEnded() {
    clearTimers();
    //updateMainVideo();
}

function onPlaying() {
    startPlayingCaptions(false);
}

function onPause() {
    clearTimers();
}

function loadSelectedJSON() {
    let styleSelected = $("#captionStyleID").val();

    cfgSelectedJSON = {};
    cfg['json'].presets.forEach(function (item) {
        if (item.id == styleSelected) cfgSelectedJSON = item;
    });
}

function presetsClicked() {
    clearCaptions();

    loadSelectedJSON(); // Gets updated when user selects a preset

    if (cfgSelectedJSON) {
        Object.keys(cfgSelectedJSON).forEach(function (item) {
            let val = cfgSelectedJSON[item]
            if (item == "video") {
                let currentVideo = $("#videosID option:selected").text();
                if (val != currentVideo) { // Search for matched video and reselect it
                    var keys = Object.keys(cfg['json'].videos);
                    keys.forEach(function (key) { if (cfg['json'].videos[key] == val) $("#videosID").val(key); });
                }
            }

            if (item == "showpresets") {
                var show = 'none';
                if (val != false) show = 'inline';
                $("#captionStyleID").css('display', show);
            }

            if (item == "showvideoslist") {
                var show = 'none';
                if (val != false) show = 'inline';
                $("#videosID").css('display', show);
            }

            if (item == "showmenu") {
                var show = 'none';
                if (val != false) show = 'inline';
                $(".topRow").css('display', show);
            }

            if (item == "texteffect") cfgPutValue('texteffect', getTextEffectCSS(val));

            if (item == "backcolor") cfgPutValue('backcolor', val);

            if (item == "forecolor") cfgPutValue('forecolor', val);

            updateForeBackEffectColors();

            if (item == "transparent") {
                $("#backTransSliderID").val(val / 100);
                backMouseMove();
                backMouseUp();
            }

            if (item == "videoaudiocontrol") {
                $("#videoAudioControlID").prop("checked", val == true);
                // loadCaptions(true); // Has bug if turned on that caused first line of SRT to repeat.
            }

            if (item == 'loop') {
                cfgPutValue('loop', val == true);
            }

            if (item == 'left') {
                $("#leftSliderID").val(val);
                leftMouseMove();
                leftMouseUp();
            }

            if (item == 'top') {
                $("#topSliderID").val(val);
                topMouseMove();
                topMouseUp();
            }

            if (item == 'charsline') {
                $("#charsLineSliderID").val(val.toString());
                charslinesMouseMove();
                charsLinesMouseUp();
            }

            if (item == 'font') {
                $("#fontSizeSliderID").val(val.toString());
                fontMouseMove();
                fontMouseUp();
            }

            if (item == 'scroll') {
                $("#scrollSliderID").val(val);
                scrollMouseMove();
                scrollMouseUp();
            }

            if (item == 'lines') {
                $("#linesSliderID").val(val);
                linesMouseMove();
                linesMouseUp();
            }

            updateColorLists();
            updateEffectsLists();
        });
    }
    loadCaptions(false);
}


function textEffectsSelected() {
    var str = ""
    str = $("#textEffectListID option:selected").text();
    cfgPutValue('texteffect', getTextEffectCSS(str));
    $(".rollup-cc").children("div").css("text-shadow", getTextEffectCSS(str));
}

function updateEffectsLists() {
    var theList = ""
    cfg['json'].texteffects.forEach(function (item) {
        let selectedWord = ""
        if (item.css == cfgGetValue('texteffect').val) selectedWord = " selected"
        theList += '<option value="' + item.id + '"' + selectedWord + '>' + item.name + '</option>';
    });
    let thisTag = document.getElementById("textEffectListID");
    thisTag.innerHTML = '<select name="texteffects" id="textEffectListID">' + theList + '</select>'
    thisTag.addEventListener("change", textEffectsSelected, false);
}

function updateColorLists() {
    //Foreground color
    var colorList = ""

    standardColors.forEach(function (item) {
        let selectedWord = ""
        if (item == cfgGetValue('forecolor').val) selectedWord = " selected"
        colorList += '<option value="' + item + '"' + selectedWord + '>' + item + '</option>';
    });

    let thisTag = document.getElementById("foreColorListID");
    thisTag.innerHTML = '<select name="capforecolor" id="foreColorListID">' + colorList + '</select>'
    thisTag.addEventListener("change", foreColorSelected, false);

    //Background color
    colorList = ""
    standardColors.forEach(function (item) {
        let selectedWord = ""
        if (item == cfgGetValue('backcolor').val) selectedWord = ' selected';
        colorList += '<option value="' + item + '"' + selectedWord + '>' + item + '</option>';
    });
    thisTag = document.getElementById("backColorListID");
    thisTag.innerHTML = '<select name="capbackcolor" id="backColorListID">' + colorList + '</select>'
    thisTag.addEventListener("change", backColorSelected, false);
}

function updatePresetsList() {
    var str = '<select name="Caption Preset:" id="captionStyleID">';
    // var str = '<select name="Caption Preset:" id="captionStyleID" onChange="presetsClicked()" ;>';

    cfg['json'].presets.forEach(function (item) {
        str += '<option value="' + item.id + '"' + '>' + item.label + '</option>';
    });
    str += '</select>'
    let thisTag = document.getElementById("optionsListDiv");
    thisTag.innerHTML = str;
    thisTag.addEventListener("change", presetsClicked, false);
}

function scrollUp() {
    var x = getTimeAndMillSecs();

    var captionArea = $("#myrollup .rollup-cc");

    let scrollTime = $("#scrollSliderID").val();

    scrollingNow = true;
    captionArea.css({
        'transition': 'transform ' + scrollTime + 's',
        'transform': 'translate3d(0, -' + captionArea.children("div").first().outerHeight() + 'px, 0)'
    });
    captionArea.one("transitionend", function (event) {
        scrollingNow = false;
        // remove the top line
        captionArea.children("div").remove("div:first-child");
        captionArea.css({
            'transition': '',
            'transform': ''
        });
    });
}

function paintThisLine(thisLine) {
    $(".captionwindow").find(".rollup-cc").find("span").last().html(thisLine);
}

function getTimeAndMillSecs() {
    return Date.now() - new Date().getTimezoneOffset() * 60 * 1000;
}

function clearTimers() {
    if (lineTimer) clearTimeout(lineTimer); // Just in case
    if (wordsTimer) clearTimeout(wordsTimer); // Just in case
    wordsTimer = null;
    lineTimer = null;
}

function paintWordsTimer() {
    if (!$('#thisVideo')[0].paused) {
        let thisLine = '';
        for (var i = 0; i < wordsPtr; i++) {
            if (i == 0) thisLine = words[0];
            else thisLine = thisLine + ' ' + words[i];
        }
        paintThisLine(thisLine);

        if (wordsPtr < words.length) {
            wordsPtr++;
            wordsTimer = setTimeout(paintWordsTimer, wordDelay);
        } else lineTimer = setTimeout(setTimerForNextLine, wordDelay);
    }
}

function buildRGBAString(colorname, transparent) {
    if (!colorname) colorname = "red"; // In case of undefined, better use this color than crash the JS
    return "rgba(" + hexToRgb(colorsLookup[colorname]).join(',') + "," + $("#backTransSliderID").val() + ")"
}

function buildRGBString(colorname) {
    if (!colorname) colorname = "red"; // In case of undefined, better use this color than crash the JS
    return "rgba(" + hexToRgb(colorsLookup[colorname]).join(',') + ")"
}

function updateForeBackEffectColors() {
    let captionArea = $("#myrollup").find(".rollup-cc");
    captionArea.find("div").css({ "background-color": buildRGBAString(cfgGetValue('backcolor').val, cfgGetValue('back').val) });
    captionArea.find("div").css({ "color": buildRGBString(cfgGetValue('forecolor').val) });
    captionArea.find("div").css({ "text-shadow": cfgGetValue('texteffect').val });
}

function paintWords(line, lineTime = 2) {
    clearTimers();
    words = (line.trim()).split(' ');
    scrollUp();

    //wordDelay = Math.max(lineTime * 1000 / (words.length), 100);
    //wordDelay = lineTime * 1000 / (words.length + 2); // Don't count first and last word for delay
    let captionArea = $("#myrollup").find(".rollup-cc");
    let thisNewLine = $('<div><span>' + words[0] + '</span></div>').appendTo(captionArea).children();

    updateForeBackEffectColors();
    wordsPtr = 1;
    paintWordsTimer();
}

function updateVideosList() {
    let queryParams = getQueryURLParams();
    var str = '';
    Object.keys(cfg['json'].videos).forEach(function (key) {
        var selectedWord = ""
        if (cfg['json'].videos[key] == queryParams.video) selectedWord = ' selected';
        str = str + ('<option value="' + key + '"' + selectedWord + '>' + cfg['json'].videos[key] + '</option>');
    });
    document.getElementById("videosID").innerHTML = str;


}

async function getJsonConfig() {
    let res = await fetch(jsonConfigFile)
    if (res.status == 200) cfg['json'] = await res.json();
}

function getTextEffectCSS(name) {
    var returnValue = "";
    cfg['json'].texteffects.forEach(function (item) { if (item.name == name) returnValue = item.css; });
    return returnValue;
}

function printColors() {
    // For document purpose to list all colors in log output.
    var colorsList = ""
    Object.keys(colorsLookup).forEach(function (item) { colorsList += item + "\n" });
    console.log(colorsList);
}
function getQueryURLParams() {
    var pairs = location.search.slice(1).split('&');

    var result = {};
    pairs.forEach(function (pair) {
        pair = pair.split('=');
        result[pair[0]] = decodeURIComponent(pair[1] || '');
    });

    return JSON.parse(JSON.stringify(result));
}