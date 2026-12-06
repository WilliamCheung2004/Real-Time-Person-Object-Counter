//Webcam
const VIDEO = document.getElementById("webcam");
const videoContainer = document.getElementById("container");
const statusText = document.getElementById("status");
const enableCam = document.getElementById("enableCam");

//Class Enabler
const classButton = document.getElementById("toggleClassButton");
const classList = document.getElementById("classList");
const multiple = document.getElementById("multiple");
const everything = document.getElementById("everything");
let classButtonClicked = false;
export let classMode = "onePerson";

const classBoxes = document.querySelectorAll(
  '#classList input[type="checkbox"]'
);

classBoxes.forEach((checkbox) => {
  checkbox.addEventListener("click", checkClassList);
});

//State of Debuging items
let fpsOn = true;
let timingOn = false;
let currentlyWarning = false;

//Current Video Stream
let cameraOn = false;
let currentStream = null;
let currentVideo = null;

//Slider for confidence
let interval = 10;
const range = document.getElementById("range");
const rangeSpeed = document.getElementById("rangeSpeed");

//Curent Model
export let model = undefined;
const modelStatus = document.getElementById("modelStatus");
const versionText = document.getElementById("versionText");
const backendText = document.getElementById("backendText");
const modelText = document.getElementById("modelText");
const sizeText = document.getElementById("sizeText");

//FPS variables
const frameRate = document.getElementById("frameRate");
let timing = null;
let updatingFPS = false;
let lastTotalFrames = 0;
let lastTime = performance.now();

//Input image/videos
const fileInput = document.getElementById("fileInput");
const inputImage = document.getElementById("uploadedImage");
const inputVideo = document.getElementById("uploadedVideo");

//State of current mode - video or image
export let state = null;
export let boundingBoxes = [];

//Model Button
const modelButton = document.getElementById("modelButton");
const modelList = document.getElementById("modelList");
export let modelType = "coco-ssd";

//COCO Button and options
const cocoSSDButton = document.getElementById("coco-ssd");
const cocoSSDList = document.getElementById("cocoSSDList");
const mobilenetV1 = document.getElementById("mobilenet_v1");
const mobilenetV2 = document.getElementById("mobilenet_v2");
const liteMobilenetV2 = document.getElementById("lite_mobilenet_v2");

//YOLO Button and options
const YOLOList = document.getElementById("YOLOList");
const YOLOv9 = document.getElementById("YOLOv9");
const YOLOv8 = document.getElementById("YOLOv8");

let modelButtonClicked = false;
let currentModel = "lite_mobilenet_v2";

//Backend
const settingsButton = document.getElementById("settingsButton");
const settingsList = document.getElementById("settingsList");

const backendButton = document.getElementById("backendButton");
const cpuButton = document.getElementById("cpuButton");
const webglButton = document.getElementById("webglButton");
const backendList = document.getElementById("backendList");
let backendButtonClicked = false;

//Debug buttons
const debugButton = document.getElementById("debugButton");
const debugList = document.getElementById("debugList");
let debugButtonClicked = false;
const warningText = document.getElementById("warningText");

const debugBoxes = document.querySelectorAll(
  '#debugList input[type="checkbox"]'
);

debugBoxes.forEach((debug) => {
  debug.addEventListener("click", checkDebugList);
});

//Capture Button
const captureButton = document.getElementById("captureButton");
export let data = [];

//Drawing Variables
const drawButton = document.getElementById("drawingButton");
const clearButton = document.getElementById("clearButton");
const enableDraw = document.getElementById("drawButton");
const drawList = document.getElementById("drawList");
let drawOn = false;

//Canvas for drawing
const canvas = document.createElement("canvas");
canvas.width = videoContainer.clientWidth;
canvas.height = videoContainer.clientHeight;
let ctx = canvas.getContext("2d");
videoContainer.appendChild(canvas);

let dragging = false;
let drawn = false;

let draggStart = {};
let draggEnd = {};
let rectCache = [];

//Region Of Intrest (ROI)
let roiWidth = 0;
let roiHeight = 0;
let roiX = 0;
let roiY = 0;

//stores labels and times for reloading models
export let labels = new Map();

//Reloading coco when changing model
function reloadCOCOSSD() {
  enableCam.disabled = true;
  fileInput.disabled = true;
  classButton.disabled = true;
  drawButton.disabled = true;
  range.disabled = true;

  modelStatus.style.color = "white";
  modelStatus.innerText = "Reloading Model...";
  const start = performance.now();
  cocoSsd.load({ base: currentModel }).then(function (loadedModel) {
    model = loadedModel;
    const end = performance.now();
    labels.set(currentModel + " (" + tf.getBackend() + ")", end - start);
    localStorage.setItem(
      "labels",
      JSON.stringify(Array.from(labels.entries()))
    );
    modelStatus.innerText = "COCO-SSD Reloaded Successfully";
    setTimeout(() => {
      enableCam.disabled = false;
      fileInput.disabled = false;
      classButton.disabled = false;
      drawButton.disabled = false;
      range.disabled = false;
    }, 2000);
  });
}

//Warmup the model by running dummy data
async function warmup(model) {
  if (model) {
    const dummy = tf.zeros([300, 300, 3], "int32");
    await model.detect(dummy);
    dummy.dispose();
    modelStatus.style.color = "white";
    modelStatus.innerText = "Model Warm Up Completed";
    setTimeout(() => {
      modelStatus.style.color = "transparent";
    }, 2000);
  } else {
    console.log("Model not loaded yet, cannot warmup");
    return;
  }
}

//Backend Button - enable/set backend
backendButton.addEventListener("click", function () {
  if (backendList.style.display === "" && !backendButtonClicked) {
    backendList.style.display = "block";
    backendButtonClicked = true;
  } else {
    backendButtonClicked = false;
    backendList.style.display = "";
  }
});

//set current backend 
function setBackend(backend) {
  if (backendList.style.display === "") {
    backendList.style.display = "block";
  } else {
    backendList.style.display = "";
  }

  if (backend == "webgl") {
    try {
      tf.setBackend("webgl").then(() => {
        backendText.innerText = tf.getBackend();
        settingsList.style.display = "";
      });
    } catch (error) {
      warningText.style.color = "red";
      warningText.innerText = "WebGL Backend Not Supported On This Device.";
      setTimeout(() => {
        warningText.style.color = "transparent";
        warningText.innerText = "";
      }, 2000);
    }
  } else if (backend == "cpu") {
    tf.setBackend("cpu").then(() => {
      backendText.innerText = tf.getBackend();
      settingsList.style.display = "";
    });
  } else {
    backendText.innerText = tf.getBackend();
    settingsList.style.display = "";
  }
  if (modelType == "coco-ssd") {
    reloadCOCOSSD();
  }
}

//Settings button - show/set backend
settingsButton.addEventListener("click", function () {
  if (settingsList.style.display === "" && !backendButtonClicked) {
    settingsList.style.display = "block";
    backendButtonClicked = true;
  } else {
    backendButtonClicked = false;
    settingsList.style.display = "";
  }
});

//Model button - show/set model
modelButton.addEventListener("click", function () {
  if (modelList.style.display === "" && !modelButtonClicked) {
    modelList.style.display = "block";
    modelButtonClicked = true;
  } else {
    modelList.style.display = "";
    modelButtonClicked = false;
  }
});

//Setting current model version
function setModel() {
  let modelName = "";

  if (mobilenetV1.checked) {
    modelName = "mobilenet_v1";
    mobilenetV2.disabled = true;
    liteMobilenetV2.disabled = true;
    modelText.innerText = "MobileNet V1";
    sizeText.innerText = "~28mb";
  } else if (mobilenetV2.checked) {
    modelName = "mobilenet_v2";
    mobilenetV1.disabled = true;
    liteMobilenetV2.disabled = true;
    modelText.innerText = "MobileNet V2";
    sizeText.innerText = "~60mb";
  } else if (liteMobilenetV2.checked) {
    modelName = "lite_mobilenet_v2";
    mobilenetV1.disabled = true;
    mobilenetV2.disabled = true;
    modelText.innerText = "Lite MobileNet V2";
    sizeText.innerText = "~18mb";
  } else if (YOLOv9.checked) {
    modelName = "yolov9";
    mobilenetV1.disabled = true;
    mobilenetV2.disabled = true;
    liteMobilenetV2.disabled = true;
    YOLOv8.disabled = true;
    modelText.innerText = "YOLOv9";
    sizeText.innerText = "~102.9 mb";
  } else if (YOLOv8.checked) {
    modelName = "yolov8";
    mobilenetV1.disabled = true;
    mobilenetV2.disabled = true;
    liteMobilenetV2.disabled = true;
    YOLOv9.disabled = true;
    modelText.innerText = "YOLOv8";
    sizeText.innerText = "~22mb";
  } else {
    currentModel = "lite_mobilenet_v2";
    mobilenetV1.disabled = false;
    mobilenetV2.disabled = false;
    liteMobilenetV2.disabled = false;
    YOLOv9.disabled = false;
    YOLOv8.disabled = false;
    modelText.innerText = "Lite MobileNet V2";
    sizeText.innerText = "~18mb";
  }

  currentModel = modelName;
  modelList.style.display = "";
  YOLOList.style.display = "";
  cocoSSDList.style.display = "";
  settingsList.style.display = "";

  if (
    currentModel == "lite_mobilenet_v2" ||
    currentModel == "mobilenet_v1" ||
    currentModel == "mobilenet_v2"
  ) {
    modelType = "coco-ssd";
    // Clear YOLO boxes when switching to COCO
    const yoloBoxes = document.querySelectorAll(
      ".yoloHighlighter, .yoloBoxText"
    );
    yoloBoxes.forEach((box) => {
      if (videoContainer.contains(box)) {
        videoContainer.removeChild(box);
      }
    });

    // Reset camera/video detection
    if (cameraOn || state === inputVideo) {
      for (let i = boundingBoxes.length - 1; i >= 0; i--) {
        videoContainer.removeChild(boundingBoxes[i]);
      }
      boundingBoxes = [];
      predictWebcam(); 
    }

    reloadCOCOSSD();
  } else if (currentModel == "yolov9" || currentModel == "yolov8") {
    modelType = "yolo";
    const cocoBoxes = document.querySelectorAll(
      ".cocoHighlighter, .cocoBoxText"
    );
    cocoBoxes.forEach((box) => {
      if (videoContainer.contains(box)) {
        videoContainer.removeChild(box);
      }
    });
  }
}

//Stop other inputs when one is selected
function stopOther() {
  if (state == VIDEO) {
    VIDEO.style.display = "block";
    inputImage.style.display = "none";
    inputVideo.style.display = "none";
  } else if (state == inputImage) {
    VIDEO.style.display = "none";
    inputImage.style.display = "block";
    inputVideo.style.display = "none";
  } else if (state == inputVideo) {
    VIDEO.style.display = "none";
    inputImage.style.display = "none";
    inputVideo.style.display = "block";
  }
}

//Show class when class button click
classButton.addEventListener("click", function () {
  {
    if (!classButtonClicked) {
      classList.style.display = "block";
      classButtonClicked = true;
    } else {
      classList.style.display = "none";
      classButtonClicked = false;
    }
  }
});

//Setting class state via checkboxes
function checkClassList(event) {
  if (event.target.type === "checkbox") {
    const labelText = event.target.parentElement.innerText.toLowerCase();

    if (event.target.checked) {
      if (labelText.startsWith("one")) {
        classMode = "onePerson";
        multiple.disabled = true;
        everything.disabled = true;
      } else if (labelText.startsWith("multiple")) {
        classMode = "multiple";
        person.disabled = true;
        everything.disabled = true;
      } else if (labelText.startsWith("everything")) {
        classMode = "everything";
        person.disabled = true;
        multiple.disabled = true;
      }
    } else {
      classMode = "default";
      person.disabled = false;
      multiple.disabled = false;
      everything.disabled = false;
    }

    if (classMode === "default" && modelType === "yolo") {
      const yoloBoxes = document.querySelectorAll(
        ".yoloHighlighter, .yoloBoxText"
      );
      yoloBoxes.forEach((box) => {
        if (videoContainer.contains(box)) {
          videoContainer.removeChild(box);
        }
      });
      boundingBoxes = [];
      return;
    }

    //Process each image individually 
    const uploadedImages = videoContainer.querySelectorAll("img.uploaded");
    if (uploadedImages.length > 0 && classMode !== "default") {
      for (let i = 0; i < boundingBoxes.length; i++) {
        videoContainer.removeChild(boundingBoxes[i]);
      }
      boundingBoxes.splice(0);

      uploadedImages.forEach((img) => {
        processImageOnce(img);
      });
    }

    if (model && !cameraOn && !currentlyWarning && !state) {
      currentlyWarning = true;
      statusText.style.color = "red";
      statusText.innerText =
        "(Warning: There Is No Current Camera Or Image Input)";

      setTimeout(() => {
        statusText.style.color = "transparent";
        currentlyWarning = false;
      }, 2000);
    }
  }
}

//Setting debug via checkboxes
function checkDebugList(event) {
  if (event.target.type === "checkbox") {
    const labelText = event.target.parentElement.innerText.toLowerCase();

    // FPS checkbox
    if (labelText.startsWith("fps")) {
      fpsOn = event.target.checked;
      if (fpsOn || timingOn) {
        frameRate.style.display = "block";
        if (model && !cameraOn && !state) {
          currentlyWarning = true;
          warningText.style.color = "red";
          warningText.innerText =
            "(Warning There Is No Current Camera Or Image Input)";

          setTimeout(() => {
            warningText.style.color = "transparent";
            currentlyWarning = false;
          }, 2000);
        }
      } else {
        frameRate.style.display = "none";
      }
    }

    // Timing checkbox
    if (labelText.startsWith("timing")) {
      timingOn = event.target.checked;
      if (timingOn || fpsOn) {
        frameRate.style.display = "block";
        if (model && !cameraOn && !currentlyWarning) {
          currentlyWarning = true;
          warningText.style.color = "red";
          warningText.innerText =
            "(Warning There Is No Current Camera Or Image Input)";

          setTimeout(() => {
            warningText.style.color = "transparent";
            currentlyWarning = false;
          }, 2000);
        }
      } else if (!timingOn) {
        frameRate.style.display = "none";
      }
    }
  }
}

//Debug settings show 
debugButton.addEventListener("click", function () {
  if (!debugButtonClicked && debugList.style.display === "") {
    debugList.style.display = "block";
    debugButtonClicked = true;
  } else {
    debugList.style.display = "";
    debugButtonClicked = false;
  }
});

//Getting fps from current Video
function updateFPS() {
  if (!currentVideo) {
    return;
  }

  updatingFPS = true;

  const quality = currentVideo.getVideoPlaybackQuality();

  const now = performance.now();
  const deltaFrames = quality.totalVideoFrames - lastTotalFrames;
  const deltaTime = (now - lastTime) / 1000;

  //Getting current fps && timing
  if (deltaTime > 0) {
    const fps = deltaFrames / deltaTime;
    if (timing && timingOn && fpsOn) {
      frameRate.innerText = Math.round(fps) + " fps" + "\n" + timing;
    } else if (timing && timingOn) {
      frameRate.innerText = timing;
    } else if (fpsOn) {
      frameRate.innerText = Math.round(fps) + " fps";
    }
  }

  lastTotalFrames = quality.totalVideoFrames;
  lastTime = now;

  setTimeout(() => {
    requestAnimationFrame(updateFPS);
  }, "500");
}

//Enable/Disable Camera
enableCam.addEventListener("click", function () {
  if (!model) return;

  if (!cameraOn) {
    navigator.mediaDevices
      .getUserMedia({ video: true })
      .then((stream) => {
        currentStream = stream;
        VIDEO.srcObject = stream;

        state = VIDEO;
        stopOther();

        // Remove uploaded images and bounding boxes
        const uploadedImages = videoContainer.querySelectorAll("img.uploaded");
        uploadedImages.forEach((img) => videoContainer.removeChild(img));

        for (let i = 0; i < boundingBoxes.length; i++) {
          videoContainer.removeChild(boundingBoxes[i]);
        }
        boundingBoxes.splice(0);

        // Reset container layout to block
        videoContainer.style.display = "block";
        videoContainer.style.position = "relative";
        videoContainer.style.gridTemplateColumns = "";
        videoContainer.style.gap = "";

        cameraOn = true;
        statusText.style.color = "white";
        statusText.innerText = "Camera Turned ON";

        setTimeout(() => {
          statusText.style.color = "transparent";
        }, 2000);

        fileInput.value = "";

        currentVideo = VIDEO;
        captureButton.disabled = false;
        inputVideo.srcObject = null;
        if (modelType === "coco-ssd") {
          VIDEO.addEventListener("loadeddata", predictWebcam);
        }

        if (!updatingFPS) {
          updateFPS();
        }
      })

      .catch(function (err) {
        console.error(err.name, err.message);

        if (
          err.name === "NotAllowedError" ||
          err.name === "PermissionDeniedError"
        ) {
          warningText.innerText = "Camera access was denied.";
        } else if (
          err.name === "NotFoundError" ||
          err.name === "DevicesNotFoundError"
        ) {
          warningText.innerText = "No camera found on device.";
        } else {
          warningText.innerText =
            "Cannot access camera currently. (Try Enabling It)";

          setTimeout(() => {
            warningText.innerText = "";
          }, 2000);
        }
      });
  } else {
    if (currentStream) {
      currentStream.getTracks().forEach((track) => track.stop());
      currentStream = null;
      boundingBoxes.forEach((b) => videoContainer.removeChild(b));
      boundingBoxes = [];
    }

    VIDEO.srcObject = null;
    cameraOn = false;
    statusText.style.color = "white";
    statusText.innerText = "Camera Turned OFF";
    captureButton.disabled = true;
    updatingFPS = false;
    state = null;

    setTimeout(() => {
      statusText.style.color = "transparent";
    }, 2000);
  }
});

//File input for images/video
fileInput.addEventListener("change", (event) => {
  captureButton.disabled = false;
  let videoCount = 0;

  if (fileInput.files.length === 0) return;

  if (currentStream) {
    currentStream.getTracks().forEach((track) => track.stop());
    currentStream = null;
  }

  cameraOn = false;

  const existingImages = videoContainer.querySelectorAll("img.uploaded");
  existingImages.forEach((img) => videoContainer.removeChild(img));

  for (let i = 0; i < boundingBoxes.length; i++) {
    videoContainer.removeChild(boundingBoxes[i]);
  }
  boundingBoxes.splice(0);

  VIDEO.style.display = "none";
  inputVideo.style.display = "none";
  inputImage.style.display = "none";

  state = null;

  //Fit multiple images in container
  videoContainer.style.position = "relative";
  videoContainer.style.display = "grid";
  videoContainer.style.gridTemplateColumns =
    "repeat(auto-fit, minmax(200px, 1fr))";

  //Check file input if video/image and process
  for (let file of fileInput.files) {
    if (file.type.startsWith("image/")) {
      const img = document.createElement("img");
      img.src = URL.createObjectURL(file);
      img.className = "uploaded";
      img.style.width = "100%";
      img.style.height = "100%";
      img.style.objectFit = "cover";
      videoContainer.appendChild(img);

      img.addEventListener("load", () => {
        state = img;
        inputImage.src = img.src;
        inputImage.style.display = "none";

        if (modelType === "coco-ssd") {
          processImageOnce(img);
        }
      });
    } else if (file.type.startsWith("video/")) {
      inputVideo.src = URL.createObjectURL(file);
      inputVideo.style.display = "block";
      state = inputVideo;
      currentVideo = inputVideo;
      stopOther();
      videoCount += 1;
      inputVideo.addEventListener("loadeddata", () => {
        if (modelType === "coco-ssd") {
          predictWebcam();
        }
      });
    } else {
      if (videoCount > 0) {
        warningText.innerText = "Warning: Only 1 Video at a time is supported.";
        setTimeout(() => {
          warningText.innerText = "";
        }, 2000);
      }
    }
  }
});

// Store tracked objects
let trackedObjects = [];
let nextID = 1;

//Finding distance between two points (Euclidean)
export function distance(x1, y1, x2, y2) {
  return Math.sqrt((x1 - x2) ** 2 + (y1 - y2) ** 2);
}

// Centroid tracker (via finding distance between center of boxes)
export function trackObjects(detections) {
  for (let det of detections) {
    const [x, y, w, h] = det.bbox;
    const cx = x + w / 2;
    const cy = y + h / 2;

    let minDist = Infinity;
    let matched = null;

    for (let obj of trackedObjects) {
      const d = distance(cx, cy, obj.centroidX, obj.centroidY);
      if (d < minDist) {
        minDist = d;
        matched = obj;
      }
    }

    // If close enough to previous object keep ID
    if (classMode === "onePerson" && trackedObjects.length < 1) {
      if (minDist < 20 && matched) {
        trackedObjects.push({
          id: matched.id,
          centroidX: cx,
          centroidY: cy,
        });
      } else {
        //Else assign new ID
        trackedObjects.push({
          id: nextID++,
          centroidX: cx,
          centroidY: cy,
        });
      }
    } else {
      // For multiple objects
      if (minDist < 20 && matched) {
        trackedObjects.push({
          id: matched.id,
          centroidX: cx,
          centroidY: cy,
        });
      } else {
        trackedObjects.push({
          id: nextID++,
          centroidX: cx,
          centroidY: cy,
        });
      }
    }
  }
  return trackedObjects;
}

//Processing each image independently
function processImageOnce(img) {
  if (modelType !== "coco-ssd") {
    return;
  }

  let input = img;
  let usingRoi = false;
  let roiStartX = 0;
  let roiStartY = 0;
  let roiScaleFactor = 1;

  //Only use ROI if drawn
  if (drawn) {
    const roiCanvas = document.createElement("canvas");
    const imgRect = img.getBoundingClientRect();

    const imgWidth = img.naturalWidth;
    const imgHeight = img.naturalHeight;

    const scaleX = imgWidth / imgRect.width;
    const scaleY = imgHeight / imgRect.height;

    const roiXImg = roiX * scaleX;
    const roiYImg = roiY * scaleY;
    const roiWidthImg = roiWidth * scaleX;
    const roiHeightImg = roiHeight * scaleY;

    const absRoiWidth = Math.abs(roiWidthImg);
    const absRoiHeight = Math.abs(roiHeightImg);

    roiStartX = roiWidthImg >= 0 ? roiXImg : roiXImg + roiWidthImg;
    roiStartY = roiHeightImg >= 0 ? roiYImg : roiYImg + roiHeightImg;

    roiStartX = Math.max(0, Math.min(roiStartX, imgWidth - 1));
    roiStartY = Math.max(0, Math.min(roiStartY, imgHeight - 1));
    const clampedWidth = Math.min(absRoiWidth, imgWidth - roiStartX);
    const clampedHeight = Math.min(absRoiHeight, imgHeight - roiStartY);

    roiCanvas.width = Math.max(1, Math.round(clampedWidth));
    roiCanvas.height = Math.max(1, Math.round(clampedHeight));

    const roiCtx = roiCanvas.getContext("2d");

    // Draw the ROI portion
    roiCtx.drawImage(
      img,
      roiStartX,
      roiStartY,
      clampedWidth,
      clampedHeight,
      0,
      0,
      roiCanvas.width,
      roiCanvas.height
    );

    input = roiCanvas;
    usingRoi = true;
    roiScaleFactor = clampedWidth / roiCanvas.width;
  }

  // Detect using model with input (ROI canvas or original image)
  model.detect(input).then(function (predictions) {
    const containerRect = videoContainer.getBoundingClientRect();
    const imgRect = img.getBoundingClientRect();

    const offsetX = imgRect.left - containerRect.left;
    const offsetY = imgRect.top - containerRect.top;

    const displayScaleX = imgRect.width / img.naturalWidth;
    const displayScaleY = imgRect.height / img.naturalHeight;

    let trackedObjects = [];
    let nextID = 1;

    for (let n = 0; n < predictions.length; n++) {
      if (classMode === "onePerson" && n > 0) break;

      if (classMode === "onePerson" || classMode === "multiple") {
        if (predictions[n].class !== "person") continue;
      }

      if (predictions[n].score <= interval / 100) conti;

      const [x, y, w, h] = predictions[n].bbox;

      const cx = x + w / 2;
      const cy = y + h / 2;
      let id = null;

      for (let obj of trackedObjects) {
        if (
          Math.abs(
            Math.sqrt((cx - obj.centroidX) ** 2 + (cy - obj.centroidY) ** 2)
          ) < 20
        ) {
          id = obj.id;
          break;
        }
      }

      if (id === null) {
        id = nextID++;
        trackedObjects.push({ id, centroidX: cx, centroidY: cy });
      }

      // Create label
      const p = document.createElement("p");
      p.className = "cocoBoxText";
      p.innerText = `ID ${id}: ${predictions[n].class} - ${Math.round(
        predictions[n].score * 100
      )}%`;

      // Create bounding box
      const highlighter = document.createElement("div");
      highlighter.className = "cocoHighlighter";

      // Apply ROI scaling or normal scaling
      if (usingRoi) {
        const xImg = x * roiScaleFactor + roiStartX;
        const yImg = y * roiScaleFactor + roiStartY;
        const wImg = w * roiScaleFactor;
        const hImg = h * roiScaleFactor;

        const left = offsetX + xImg * displayScaleX;
        const top = offsetY + yImg * displayScaleY;
        const width = wImg * displayScaleX;
        const height = hImg * displayScaleY;

        p.style.left = `${left}px`;
        p.style.top = `${top - 15}px`;

        highlighter.style.left = `${left}px`;
        highlighter.style.top = `${top}px`;
        highlighter.style.width = `${width}px`;
        highlighter.style.height = `${height}px`;
      } else {
        const left = offsetX + x;
        const top = offsetY + y;

        p.style.left = `${left}px`;
        p.style.top = `${top - 15}px`;

        highlighter.style.left = `${left}px`;
        highlighter.style.top = `${top}px`;
        highlighter.style.width = `${w}px`;
        highlighter.style.height = `${h}px`;
      }

      videoContainer.appendChild(highlighter);
      videoContainer.appendChild(p);
      boundingBoxes.push(highlighter, p);

      const row = [
        img.url || img.src.split("/").pop(),
        id,
        predictions[n].class,
        Math.round(predictions[n].score * 100),
      ];
      data.push(row);
    }
  });
}

//Coco-SSD Prediction for webcam
function predictWebcam() {
  if (
    (!cameraOn && state === inputImage) ||
    !state ||
    modelType !== "coco-ssd"
  ) {
    boundingBoxes;
    for (let i = 0; i < boundingBoxes.length; i++) {
      videoContainer.removeChild(boundingBoxes[i]);
    }
    boundingBoxes.splice(0);
    return;
  }

  // Clear previous boxes for video
  for (let i = 0; i < boundingBoxes.length; i++) {
    videoContainer.removeChild(boundingBoxes[i]);
  }
  boundingBoxes.splice(0);

  trackedObjects = [];
  nextID = 1;
  let usingRoi = false;
  let input = state;

  const roiCanvas = document.createElement("canvas");

  //Only use ROI if drawn
  if (drawn) {
    roiCanvas.width = Math.abs(roiWidth);
    roiCanvas.height = Math.abs(roiHeight);

    const roiCtx = roiCanvas.getContext("2d");

    let xOffset = 0;
    let yOffset = 0;

    if (roiWidth < 0) {
      xOffset = roiX + roiWidth;
    } else {
      xOffset = roiX;
    }

    if (roiHeight < 0) {
      yOffset = roiY + roiHeight;
    } else {
      yOffset = roiY;
    }

    roiCtx.drawImage(
      state,
      xOffset,
      yOffset,
      Math.abs(roiWidth),
      Math.abs(roiHeight),
      0,
      0,
      roiCanvas.width,
      roiCanvas.height
    );

    input = roiCanvas;
    usingRoi = true;
  }

  const start = performance.now();

  //Running coco detection 
  model.detect(input).then(function (predictions) {
    let currentLabels = new Map();

    const end = performance.now();
    timing = `${(end - start).toFixed(1)} ms`;

    let sourceWidth, sourceHeight;
    if (state === VIDEO || state === inputVideo) {
      sourceWidth = state.videoWidth;
      sourceHeight = state.videoHeight;
    } else {
      sourceWidth = state.naturalWidth;
      sourceHeight = state.naturalHeight;
    }

    const containerRect = videoContainer.getBoundingClientRect();
    const displayRect = state.getBoundingClientRect();

    let scaleX, scaleY, offsetX, offsetY;
    if (state === VIDEO || state === inputVideo) {
      scaleX = displayRect.width / sourceWidth;
      scaleY = displayRect.height / sourceHeight;
      offsetX = 0;
      offsetY = 0;
    } else {
      scaleX = 1;
      scaleY = 1;
      offsetX = displayRect.left - containerRect.left;
      offsetY = displayRect.top - containerRect.top;
    }

    //Storing boudning boxes for centroid
    trackObjects(predictions);

    //Create bounding boxes based on class mode
    for (let n = 0; n < predictions.length; n++) {
      if (
        (classMode === "onePerson" || classMode === "multiple") &&
        predictions[n].class !== "person"
      )
        continue;

      if (predictions[n].score <= interval / 100) continue;

 
        if (currentLabels.has(predictions[n].class) && classMode != "onePerson") {
          currentLabels.set(
            predictions[n].class,
            currentLabels.get(predictions[n].class) + 1
          );
        } else {
          currentLabels.set(predictions[n].class, 1);
        }
 

      const [x, y, w, h] = predictions[n].bbox;

      const cx = x + w / 2;
      const cy = y + h / 2;
      let id = null;

      //If current obj < 20 set to existing id else use new id
      for (let obj of trackedObjects) {
        if (Math.abs(distance(cx, cy, obj.centroidX, obj.centroidY)) < 20) {
          id = obj.id;
          break;
        }
      }

      //Region of Interest (ROI) scaling and offset
      if (usingRoi) {
        let roiXOffset = 0;
        let roiYOffset = 0;

        if (roiWidth < 0) {
          roiXOffset = roiX + roiWidth;
        } else {
          roiXOffset = roiX;
        }
        if (roiHeight < 0) {
          roiYOffset = roiY + roiHeight;
        } else {
          roiYOffset = roiY;
        }

        const left = roiXOffset + x * scaleX;
        const top = roiYOffset + y * scaleY;
        const width = w * scaleX;
        const height = h * scaleY;

        const p = document.createElement("p");
        p.className = "cocoBoxText";
        p.innerText = `ID ${id}: ${predictions[n].class} - ${Math.round(
          predictions[n].score * 100
        )}%`;

        p.style.left = `${left}px`;
        p.style.top = `${top - 15}px`;

        const highlighter = document.createElement("div");
        highlighter.className = "cocoHighlighter";
        highlighter.style.left = `${left}px`;
        highlighter.style.top = `${top}px`;
        highlighter.style.width = `${width}px`;
        highlighter.style.height = `${height}px`;

        videoContainer.appendChild(highlighter);
        videoContainer.appendChild(p);
        boundingBoxes.push(highlighter, p);
      } else {
        const left = offsetX + x * scaleX;
        const top = offsetY + y * scaleY;
        const width = w * scaleX;
        const height = h * scaleY;

        const p = document.createElement("p");
        p.className = "cocoBoxText";
        p.innerText = `ID ${id}: ${predictions[n].class} - with ${Math.round(
          predictions[n].score * 100
        )}% confidence.`;

        p.style.left = `${left}px`;
        p.style.top = `${top - 15}px`;

        const highlighter = document.createElement("div");
        highlighter.className = "cocoHighlighter";
        highlighter.style.left = `${left}px`;
        highlighter.style.top = `${top}px`;
        highlighter.style.width = `${width}px`;
        highlighter.style.height = `${height}px`;

        if (classMode !== "onePerson" || boundingBoxes.length === 0) {
          videoContainer.appendChild(highlighter);
          videoContainer.appendChild(p);
          boundingBoxes.push(highlighter, p);
        }
      }
    }

    statusText.style.color = "white";
    statusText.innerText = "Found: ";
    currentLabels.forEach((count, label) => {
      statusText.innerText += ` [${count} ${label}] `;
    });

    if (state === VIDEO || (state === inputVideo && modelType === "coco-ssd")) {
      window.requestAnimationFrame(predictWebcam);
    }
  });
}

//Load Coco-ssd by default
let cocoStart = performance.now();
try {
  cocoSsd.load({ base: currentModel }).then(function (loadedModel) {
    backendText.innerText = String(tf.getBackend());
    let cocoEnd = performance.now();
    labels.set(
      currentModel + " (" + tf.getBackend() + ")",
      cocoEnd - cocoStart
    );
    localStorage.setItem(
      "labels",
      JSON.stringify(Array.from(labels.entries()))
    );
    model = loadedModel;
    setTimeout(() => {
      enableCam.disabled = false;
      fileInput.disabled = false;
      classButton.disabled = false;
      drawButton.disabled = false;
      range.disabled = false;
    }, 2000);
    modelStatus.innerText = "COCO-SSD Has Loaded Successfully";

    setTimeout(() => {
      warmup(model);
      modelStatus.style.color = "transparent";
    }, 3000);
  });
} catch (error) {
  console.error("Error loading Coco-SSD model:", error);
  warningText.style.color = "red";
  warningText.innerText = "Error Loading Coco-SSD Model.";
}

//Show coco-ssd model list
cocoSSDButton.addEventListener("click", function () {
  if (
    cocoSSDList.style.display === "none" ||
    cocoSSDList.style.display === ""
  ) {
    cocoSSDList.style.display = "block";
  } else {
    cocoSSDList.style.display = "none";
  }
});

//Drawing on overlay canvas
canvas.addEventListener("mousedown", function (e) {
  if (drawn) {
    if (!currentlyWarning) {
      currentlyWarning = true;
      warningText.style.color = "red";
      warningText.innerText =
        "[Please Clear The Current Drawing Before Drawing A New One.]";

      setTimeout(() => {
        warningText.innerText = "";
        warningText.style.color = "transparent";
        currentlyWarning = false;
      }, 2000);
    }
    return;
  }

  const rect = canvas.getBoundingClientRect();

  draggStart = {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
  };
  dragging = true;
});

//Drawing Button - enable/disable drawing mode
clearButton.addEventListener("click", function () {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  rectCache = [];
  drawn = false;
  clearButton.disabled = true;
  statusText.style.color = "white";
  statusText.innerText = "Cleared Drawing Canvas";

  if (state == VIDEO || state == inputVideo) {
    predictWebcam();
  } else {
    const uploadedImages = videoContainer.querySelectorAll("img.uploaded");
    if (uploadedImages.length > 0) {
      // Clear all bounding boxes first
      for (let i = 0; i < boundingBoxes.length; i++) {
        videoContainer.removeChild(boundingBoxes[i]);
      }
      boundingBoxes.splice(0);

      // Reprocess each image
      uploadedImages.forEach((img) => {
        processImageOnce(img);
      });
    }
  }
});

//Resize overlay canvas
function resizeOverlay() {
  const rect = videoContainer.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;
  refreshCanvas();
}

//Resize canvas on window resize
window.addEventListener("resize", function () {
  resizeOverlay();
  if (model && state) {
    for (let i = 0; i < boundingBoxes.length; i++) {
      videoContainer.removeChild(boundingBoxes[i]);
    }
    boundingBoxes.splice(0);
  }
});

//Finish drawing via mouse up
canvas.addEventListener("mouseup", function (e) {
  if (!dragging) return;
  if (drawn) return;

  dragging = false;
  const rect = canvas.getBoundingClientRect();

  draggEnd = {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
  };

  let diff = {
    x: draggEnd.x - draggStart.x,
    y: draggEnd.y - draggStart.y,
  };

  rectCache.push({
    x: draggStart.x,
    y: draggStart.y,
    w: diff.x,
    h: diff.y,
  });

  roiWidth = diff.x;
  roiHeight = diff.y;
  roiX = draggStart.x;
  roiY = draggStart.y;

  clearButton.disabled = false;
  drawn = true;
  statusText.style.color = "white";
  statusText.innerText = "Drawn Region Of Interest.";
  refreshCanvas();

  // Reprocess images with ROI if in image mode
  const uploadedImages = videoContainer.querySelectorAll("img.uploaded");
  if (uploadedImages.length > 0) {

    for (let i = 0; i < boundingBoxes.length; i++) {
      videoContainer.removeChild(boundingBoxes[i]);
    }
    boundingBoxes.splice(0);

    // Reprocess each image with new ROI
    uploadedImages.forEach((img) => {
      processImageOnce(img);
    });
  }
});

//Drawing logic via mouse movement
canvas.addEventListener("mousemove", function (e) {
  if (!dragging) return;
  if (drawn) return;

  const rect = canvas.getBoundingClientRect();
  let current = {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
  };
  let diff = {
    x: current.x - draggStart.x,
    y: current.y - draggStart.y,
  };

  refreshCanvas();

  ctx.save();
  ctx.beginPath();
  ctx.lineWidth = 0.5;
  ctx.setLineDash([7, 2]);
  ctx.rect(draggStart.x, draggStart.y, diff.x, diff.y);
  ctx.strokeStyle = "rgb(255, 255, 255)";
  ctx.stroke();
  ctx.restore();
});

//Stop drawing when outside of canvas
canvas.addEventListener("mouseleave", function () {
  if (!dragging) return;
  dragging = false;
  refreshCanvas();
  clearButton.disabled = true;
});

//Redraw all rectangles from cache
function refreshCanvas() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  rectCache.forEach(function (rect) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  });
}

//Enable Drawing Mode
enableDraw.addEventListener("click", function () {
  if (canvas.style.pointerEvents === "") {
    canvas.style.pointerEvents = "auto";
    statusText.innerText = "Drawing Mode ON";
    currentlyWarning = true;
    enableDraw.innerText = "Draw(ON)";

    if (currentVideo == inputVideo) {
      setTimeout(() => {
        warningText.innerText =
          "(Please Turn Off Drawing Mode To Allow Video To Start)";
        currentlyWarning = true;
      }, 2000);

      setTimeout(() => {
        currentlyWarning = false;
        warningText.innerText = "";
      }, 1000);
    }
  } else {
    canvas.style.pointerEvents = "";
    statusText.style.color = "white";
    statusText.innerText = "Drawing Mode Turned OFF";
    currentlyWarning = true;
    enableDraw.innerText = "Draw(OFF)";

    setTimeout(() => {
      currentlyWarning = false;
    }, 1000);
  }
});

//Drawing Button - show/hide drawing list
drawButton.addEventListener("click", function () {
  if (!drawOn) {
    drawList.style.display = "block";
    drawOn = true;
  } else {
    drawList.style.display = "";
    drawOn = false;
  }
});

//Capture Button - capture canvas and download CSV data
captureButton.addEventListener("click", function () {

  //Downloading image
  html2canvas(container).then(function (c) {
    const url = c.toDataURL();
    const link = document.createElement("a");
    link.setAttribute("href", url);
    let currentDate = new Date().toJSON().slice(0, 10);
    link.setAttribute("download", classMode + "_" + currentDate + ".png");
    link.click();
    link.remove();
  });

  //Converting image data to csv
  if (data.length > 0) {
    const headers = ["Image Name", "ID", "Class", "Confidence (%)"];
    const csvContent = [headers, ...data]
      .map((row) => row.map((field) => `"${field}"`).join(","))
      .join("\n");

    const csvDataUri =
      "data:text/csv;charset=utf-8," + encodeURIComponent(csvContent);
    const csvLink = document.createElement("a");
    csvLink.setAttribute("href", csvDataUri);
    csvLink.setAttribute(
      "download",
      `${classMode + "," + new Date().toJSON().slice(0, 10)}.csv`
    );
    document.body.appendChild(csvLink);
    csvLink.click();
    document.body.removeChild(csvLink);

    statusText.innerText = "Downloaded data successfully";

    data = [];
  } else {
    warningText.style.display = "red";
    warningText.innerText = "No data currently try input a new image";

    setTimeout(() => {
      warningText.innerText = "";
    }, 2000);
  }
});

//Confidence range slider
range.addEventListener("input", function (e) {
  interval = this.value;
  rangeSpeed.innerText = "Current Confidence Threshold: " + interval + " %";
});

//Display model version
versionText.innerText = cocoSsd.version;

cpuButton.addEventListener("click", () => setBackend("cpu"));
webglButton.addEventListener("click", () => setBackend("webgl"));

mobilenetV1.addEventListener("click", setModel);
mobilenetV2.addEventListener("click", setModel);
liteMobilenetV2.addEventListener("click", setModel);
YOLOv9.addEventListener("click", setModel);
YOLOv8.addEventListener("click", setModel);

localStorage.clear();
