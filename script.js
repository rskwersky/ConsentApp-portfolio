import { DrawingUtils, FilesetResolver, GestureRecognizer, } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest";

//import { loadCaptions, getSelectedVideo, removeExtension, } from './drrp.js';
const bodySection = document.getElementById("bodySection");
let gestureRecognizer;
var runningMode = "IMAGE";
let enableWebcamButton;
let webcamRunning = false;
const videoHeight = "180px";
const videoWidth = "240px";
const historyArrayLength = 4;
const check_interval = 2;
var loop_count = 0;
var lastSignMS;
var lastSign;
var detectedSign = '';
var detectedSentence = '';
var phase = 0;
var nextPhase = 1;
var videoURL;
var stayInSameSignTime = 100;
var minCategoryScore = 80;
var now = Date.now();
export function loopMode() {
    return nextPhase = phase;
}
const signsLib = {
    'agreement': {
        matches: function (left, right) {
            console.log(left);
            console.log(right);
            stayInSameSignTime = 200;
            let minConfidence = 0.6;
            if (left.length == 0 || right.length == 0)
                return false;
            let globalStartTime = 0;
            let leftIndex = 0;
            let rightIndex = 0;
            let leftFound = false;
            let rightFound = false;
            while (leftIndex < left.length && rightIndex < right.length) {
                if (!leftFound && (left[leftIndex] == null || left[leftIndex].categoryName !== 'agreement')) {
                    leftIndex++;
                }
                else {
                    leftFound = true;
                }
                if (!rightFound && (right[rightIndex] == null || right[rightIndex].categoryName !== 'agreement')) {
                    rightIndex++;
                }
                else {
                    rightFound = true;
                }
                if (leftFound && rightFound) {
                    const leftStartTime = left[leftIndex].startTime;
                    const rightStartTime = right[rightIndex].startTime;
                    const leftEndTime = leftIndex == left.length - 1 ? now : left[leftIndex + 1].startTime;
                    const rightEndTime = rightIndex == right.length - 1 ? now : right[rightIndex + 1].startTime;
                    if (rightEndTime - leftStartTime > stayInSameSignTime &&
                        leftEndTime - rightStartTime > stayInSameSignTime) {
                        return true;
                    }
                    else {
                        if (leftStartTime < rightStartTime) {
                            leftFound = false;
                            leftIndex++;
                        }
                        else {
                            rightFound = false;
                            rightIndex++;
                        }
                    }
                }
            }
            return false;
        }
    },
    'no': {
        matches: function (left, right) {
            let testHand = function (tape) {
                console.log("in testhand");
                console.log(tape);
                if (tape.length < historyArrayLength - 1) {
                    return false;
                }
                let open = true;
                let alternationsCount = 0;
                let targetAlternations = 2;
                let fuzziness = 2;
                let foundFirst = false;
                for (let i = 0; i < tape.length; i++) {
                    if (tape[i] == null) {
                        console.log('null detected, skipping');
                        if (fuzziness > 0 && foundFirst) {
                            fuzziness--;
                        }
                        else if (foundFirst) {
                            console.log('returning false because we met the fuzziness threshold');
                            return false;
                        }
                        continue;
                    }
                    if (open && tape[i].categoryName !== 'no_open') {
                        console.log("returning false because we didn't see no_open");
                        return false;
                    }
                    if (!open && tape[i].categoryName !== 'no_closed') {
                        console.log("returning false because we didn't see no_closed");
                        return false;
                    }
                    if (++alternationsCount >= targetAlternations) {
                        console.log("target met, breaking out of the loop");
                        return true;
                    }
                    ;
                    foundFirst = true;
                    open = !open;
                    console.log("alternations: " + alternationsCount);
                }
                console.log("reached end of loop");
                return true;
            };
            return testHand(left) || testHand(right);
        }
    },
    'yes': {
        matches: function (left, right) {
            let stayInSameSignTime = 300;
            let testHand = function (tape) {
                for (let i = tape.length - 1; i >= 0; i--) {
                    if (tape[i] !== null &&
                        tape[i].categoryName === 'yes' &&
                        now - tape[i].startTime > stayInSameSignTime &&
                        tape[i].meanConfidence > 0.9) {
                        return true;
                    }
                }
                return false;
            };
            return testHand(left) || testHand(right);
        }
    },
    'again': {
        matches: function (left, right) {
            stayInSameSignTime = 100;
            let minConfidence = 0.4;
            if (left.length == 0 || right.length == 0)
                return false;
            let globalStartTime = 0;
            let leftIndex = 0;
            let rightIndex = 0;
            let leftFound = false;
            let rightFound = false;
            while (leftIndex < left.length && rightIndex < right.length) {
                if (!leftFound && (left[leftIndex] == null || (left[leftIndex].categoryName !== 'again_d' &&
                    left[leftIndex].categoryName !== 'again_nd'))) {
                    leftIndex++;
                }
                else {
                    leftFound = true;
                }
                if (!rightFound && (right[rightIndex] == null ||
                    (right[rightIndex].categoryName !== 'again_d' &&
                        right[rightIndex].categoryName !== 'again_nd'))) {
                    rightIndex++;
                }
                else {
                    rightFound = true;
                }
                if (leftFound && rightFound) {
                    const leftStartTime = left[leftIndex].startTime;
                    const rightStartTime = right[rightIndex].startTime;
                    const leftEndTime = leftIndex == left.length - 1 ? now : left[leftIndex + 1].startTime;
                    const rightEndTime = rightIndex == right.length - 1 ? now : right[rightIndex + 1].startTime;
                    if (rightEndTime - leftStartTime > stayInSameSignTime &&
                        leftEndTime - rightStartTime > stayInSameSignTime) {
                        return true;
                    }
                    else {
                        if (leftStartTime < rightStartTime) {
                            leftFound = false;
                            leftIndex++;
                        }
                        else {
                            rightFound = false;
                            rightIndex++;
                        }
                    }
                }
            }
        }
    }
};




const createGestureRecognizer = async () => {
    const vision = await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm");
    console.log("creating gesture recognizer");
    gestureRecognizer = await GestureRecognizer.createFromOptions(vision, {
        baseOptions: {
            modelAssetPath: "gesture_recognizer.task",
        },
        numHands: 2,
    });
    console.log("gestureRecognizer created");
    bodySection.classList.remove("invisible");
    //TODO: ADD INVISIBLE TO CSS AND ADD THE SECTION ID TO EACH HTML PAGE
};
await createGestureRecognizer();
const video = document.getElementById("webcam");
const canvasElement = document.getElementById("output_canvas");
console.log('about to get context');
const canvasCtx = canvasElement.getContext("2d");
const gestureOutput = document.getElementById("gesture_output");
const statsOutput = document.getElementById("stats_output");
function hasGetUserMedia() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
}
const configurationDiv = document.getElementById("configuration")

if (hasGetUserMedia()) {
    //let videoFile = getSelectedVideo();
    //if ((videoFile != null) && (videoFile != ''))
    //getTranscriptFromSRT(videoFile + '.srt');


    if (configurationDiv.getAttribute("startrecognizer")) {
        console.log("enabling camera automagically")
        enableCam()
    } else {
        enableWebcamButton = document.getElementById("webcamButton");
        enableWebcamButton.addEventListener("click", enableCam);
    }

}
else {
    if (window.location.protocol != "https:")
        alert('Web address must start with HTTPS not HTTP');
    else
        alert("getUserMedia() is not supported by your browser");
}
function enableCam(event) {
    if (!gestureRecognizer) {
        alert("Please wait for gestureRecognizer to load");
        return;
    }
    console.log("enableCam - gesture recognizer was found")
    if (webcamRunning === true) {
        webcamRunning = false;
        enableWebcamButton.innerText = "ENABLE PREDICTIONS";
    }
    else {
        webcamRunning = true;
        if (enableWebcamButton) {
            enableWebcamButton.innerText = "DISABLE PREDICTIONS";
            enableWebcamButton.style.display = "none";
        }
    }
    const constraints = {
        video: true
    };
    navigator.mediaDevices.getUserMedia(constraints).then(function (stream) {
        video.srcObject = stream;
        video.addEventListener("loadeddata", predictWebcam);
    });
}

let lastVideoTime = -1;
let results = undefined;
let left = [];
let right = [];

async function predictWebcam() {
    //console.log("printing webcam")
    const webcamElement = document.getElementById("webcam");
    if (runningMode === "IMAGE") {
        runningMode = "VIDEO";
        await gestureRecognizer.setOptions({ runningMode: "VIDEO", numHands: 2 });
        document.getElementById('webcam-box').style.visibility = "visible";
    }
    let nowInMs = Date.now();
    if (video.currentTime !== lastVideoTime) {
        lastVideoTime = video.currentTime;
        results = gestureRecognizer.recognizeForVideo(video, nowInMs);
    }
    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
    const drawingUtils = new DrawingUtils(canvasCtx);
    canvasElement.style.height = videoHeight;
    webcamElement.style.height = videoHeight;
    canvasElement.style.width = videoWidth;
    webcamElement.style.width = videoWidth;
    if (results.landmarks) {
        //TODO: change the color
        for (const landmarks of results.landmarks) {
            drawingUtils.drawConnectors(landmarks, GestureRecognizer.HAND_CONNECTIONS, {
                color: "#FFD362",
                lineWidth: 5
            });
            drawingUtils.drawLandmarks(landmarks, {
                color: "#3300FF",
                lineWidth: 2,
                radius: 3,
            });
        }
    }
    canvasCtx.restore();
    if (results.gestures.length > 0) {
        gestureOutput.style.width = videoWidth;
        let left_recognized = "";
        let right_recognized = "";
        for (let i = 0; i < results.handedness.length; i++) {
            let tape = right;
            if (results.handedness[i][0].categoryName == "Left") {
                tape = left;
                left_recognized = results.gestures[i][0].categoryName;
            }
            else {
                right_recognized = results.gestures[i][0].categoryName;
            }
            let currentGestureCategoryName = results.gestures[i][0].categoryName;
            if (tape.length == 0) {
                let newNode = {
                    categoryName: currentGestureCategoryName,
                    count: 1,
                    startTime: Date.now(),
                    meanConfidence: results.gestures[i][0].score
                };
                tape.push(newNode);
            }
            else {
                let last = tape[tape.length - 1];
                if (last.categoryName === currentGestureCategoryName) {
                    last.meanConfidence = (last.meanConfidence * last.count + results.gestures[i][0].score)
                        / (++last.count);
                }
                else {
                    let newNode = {
                        categoryName: currentGestureCategoryName,
                        count: 1,
                        startTime: Date.now(),
                        meanConfidence: results.gestures[i][0].score
                    };
                    tape.push(newNode);
                    if (tape.length >= historyArrayLength)
                        tape.shift();
                }
            }
        }
        console.log("left: " + left_recognized + "  right: " + right_recognized);
        let finalSign = '';
        let foundMatch = false;
        if (loop_count % check_interval == 0) {
            now = Date.now();
            Object.keys(signsLib).forEach((key) => {
                if (!foundMatch && signsLib[key].matches(left, right)) {
                    finalSign = key;
                    foundMatch = true;
                }
            });
            if (foundMatch) {
                console.log("Match found: " + finalSign);
                let videoElement = document.getElementById("video-overlay");
                console.log(videoElement);
                let halfwayPoint = videoElement.duration / 4;
                if (videoElement.currentTime >= halfwayPoint) {
                    switch (finalSign) {
                        case "yes":
                            console.log("User signed 'yes'");
                            location.assign(configurationDiv.getAttribute("nextpage"));
                            break;
                        case "no":
                            console.log("User signed 'no'");
                            if (confirm("Are you sure you want to exit the survey?")) {
                                location.assign("newform.html");
                            } else {
                                console.log("User chose to stay on the survey");
                                document.getElementById('video-overlay').currentTime = 0;
                            }
                            break;
                        case "agreement":
                            console.log("User signed 'agreement'");
                            location.assign("initial.html");
                            break;
                        case "again":
                            console.log("User signed 'again'");
                            document.getElementById('video-overlay').currentTime = 0;
                            break;
                        default:
                            console.log("Unknown sign detected");
                    }
                }
                console.log("Resetting left and right arrays");
                left = [];
                right = [];
            }

        }
        else {
            console.log("no matches :(");
        }
        
    }
    loop_count++;

    if (webcamRunning === true) {
        window.requestAnimationFrame(predictWebcam);
    }
}