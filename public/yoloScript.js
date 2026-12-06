import {modelType,classMode,state,data,trackObjects,distance,} from "./script.js";

const videoContainer = document.getElementById("container");
const YOLOButton = document.getElementById("YOLOButton");
const VIDEO = document.getElementById("webcam");
const inputImage = document.getElementById("uploadedImage");
const inputVideo = document.getElementById("uploadedVideo");
const statusText = document.getElementById("status");
const warningText = document.getElementById("warningText");
const range = document.getElementById("range");

const YOLOv9 = document.getElementById("YOLOv9");
const YOLOv8 = document.getElementById("YOLOv8");

// Tracking variables
let trackedObjects = [];
let nextID = 1;

let isYoloRunning = false;
let isYoloLoading = false;
let boxes = [];
let model;
let interval = 10;
let boundingBoxes = [];
let lastState = null;
let current;
let YOLOLabels = new Map();

const canvas = document.createElement("canvas");
canvas.width = 640;
canvas.height = 640;

//Show all yolo models 
YOLOButton.addEventListener("click", function () {
  if (YOLOList.style.display === "none" || YOLOList.style.display === "") {
    YOLOList.style.display = "block";
  } else {
    YOLOList.style.display = "none";
  }
});

VIDEO.addEventListener("play", () => {
  if (modelType != "yolo") return;
  isYoloLoading = false;
  clearBoundingBoxes();
  lastState = state;
  isYoloRunning = true;
  detectYolo();
});

inputVideo.addEventListener("play", () => {
  if (modelType != "yolo") return;
  isYoloLoading = false;
  clearBoundingBoxes();
  lastState = state;
  isYoloRunning = true;
  detectYolo();
});

inputImage.addEventListener("load", () => {
  if (modelType != "yolo") return;
  isYoloRunning = false;
  isYoloLoading = false;
  clearBoundingBoxes();
  lastState = state;
  isYoloRunning = true;
  detectYolo();
});

YOLOv9.addEventListener("change", () => {
  if (YOLOv9.checked) {
    model = null;
    isYoloRunning = false;
    isYoloLoading = false;
    clearBoundingBoxes();
    if (VIDEO.srcObject) {
      isYoloRunning = true;
      detectYolo();
    }
  }
});

YOLOv8.addEventListener("change", () => {
  if (YOLOv8.checked) {
    model = null;

    isYoloRunning = false;
    isYoloLoading = false;
    clearBoundingBoxes();
    if (VIDEO.srcObject) {
      isYoloRunning = true;
      detectYolo();
    }
  }
});

async function detectYolo() {
  if (!isYoloRunning || modelType != "yolo" || !state) {
    isYoloRunning = false;
    clearBoundingBoxes();
    data.length = 0;
    return;
  }

  if (state !== lastState) {
    isYoloRunning = false;
    isYoloLoading = false;
    clearBoundingBoxes();
    data.length = 0;
    trackedObjects = [];
    nextID = 1;
    lastState = state;
    isYoloRunning = true;
  }

  if (isYoloLoading) {
    current = requestAnimationFrame(detectYolo);
    return;
  }

  isYoloLoading = true;

  try {
    const input = prepare_input(state);
    const output = await run_model(input);

    if (!output) {
      isYoloLoading = false;
      current = requestAnimationFrame(detectYolo);
      return;
    }

    boxes = process_output(output, 640, 640);
    draw_boxes(boxes, state);
  } catch (error) {
    warningText.style.color = "red";
    warningText.innerText = `Error loading YOLO model: ${error.message}`;
    setTimeout(() => {
      warningText.innerText = "";
    }, 2000);
  }

  isYoloLoading = false;
  current = requestAnimationFrame(detectYolo);
}

//Set image to 640x640 
function prepare_input(source) {
  const ctx = canvas.getContext("2d");
  ctx.drawImage(source, 0, 0, 640, 640);

  const data = ctx.getImageData(0, 0, 640, 640).data;
  const pixels = [];
  for (let index = 0; index < data.length; index += 4) {
    pixels.push(data[index] / 255);
    pixels.push(data[index + 1] / 255);
    pixels.push(data[index + 2] / 255);
  }
  return pixels;
}

//Using model based on current model selected
async function run_model(input) {
  const start = performance.now();
  let currentModel = null;
  try {
    if (!model && modelType === "yolo" && YOLOv9.checked) {
      model = await tf.loadGraphModel("/YOLO_model/YOLO_v9/model.json");
      currentModel = "YOLOv9";
    } else if (!model && modelType === "yolo" && YOLOv8.checked) {
      model = await tf.loadGraphModel("/YOLO_model/YOLO_v8/model.json");
      currentModel = "YOLOv8";
    }
    const end = performance.now();
    YOLOLabels.set(currentModel, end - start);
    localStorage.setItem(
      "YOLOLabels",
      JSON.stringify(Array.from(YOLOLabels.entries()))
    );

    if (!model) {
      return;
    }
  } catch (error) {
    console.error("Error loading YOLO model:", error);
    warningText.style.color = "red";
    warningText.innerText = "Error Loading YOLO Model.";
    setTimeout(() => {
      warningText.innerText = "";
    }, 2000);
    return;
  }

  const inputTensor = tf.tensor4d(input, [1, 640, 640, 3]);

  let output;
  if (YOLOv9.checked) {
    const outputs = await model.executeAsync(inputTensor);
    output = await outputs[0].data();
    outputs.forEach((t) => t.dispose());
  } else if (YOLOv8.checked) {
    const outputTensor = model.predict(inputTensor);
    output = outputTensor.dataSync();
    outputTensor.dispose();
  }

  inputTensor.dispose();
  return output;
}

function process_output(output, img_width, img_height) {
  boxes = [];

  let isV9 = false;

  if (output.length === 1800) {
    isV9 = true;
  }

  if (isV9) {
    for (let i = 0; i < output.length; i += 6) {
      const x1 = output[i];
      const y1 = output[i + 1];
      const x2 = output[i + 2];
      const y2 = output[i + 3];
      const confidence = output[i + 4];
      const class_id = Math.round(output[i + 5]);

      if (confidence < interval / 100) continue;

      const label = yolo_classes[class_id];

      boxes.push([x1, y1, x2, y2, label, confidence]);
    }
  } else {
    const detections = 8400;
    for (let index = 0; index < detections; index++) {
      const [id, confidence] = [...Array(80).keys()]
        .map((col) => [col, output[detections * (col + 4) + index]])
        .reduce((accum, item) => (item[1] > accum[1] ? item : accum), [0, 0]);

      if (confidence < interval) continue;

      const label = yolo_classes[id];
      const xc = output[index];
      const yc = output[detections + index];
      const w = output[2 * detections + index];
      const h = output[3 * detections + index];

      const x1 = ((xc - w / 2) / 640) * img_width;
      const y1 = ((yc - h / 2) / 640) * img_height;
      const x2 = ((xc + w / 2) / 640) * img_width;
      const y2 = ((yc + h / 2) / 640) * img_height;

      boxes.push([x1, y1, x2, y2, label, confidence]);
    }
  }

  boxes = boxes.sort((box1, box2) => box2[5] - box1[5]);
  const result = [];
  while (boxes.length > 0) {
    result.push(boxes[0]);
    boxes = boxes.filter((box) => iou(boxes[0], box) < 0.7);
  }
  return result;
}

function iou(box1, box2) {
  return intersection(box1, box2) / union(box1, box2);
}

function union(box1, box2) {
  const [box1_x1, box1_y1, box1_x2, box1_y2] = box1;
  const [box2_x1, box2_y1, box2_x2, box2_y2] = box2;
  const box1_area = (box1_x2 - box1_x1) * (box1_y2 - box1_y1);
  const box2_area = (box2_x2 - box2_x1) * (box2_y2 - box2_y1);
  return box1_area + box2_area - intersection(box1, box2);
}

function intersection(box1, box2) {
  const [box1_x1, box1_y1, box1_x2, box1_y2] = box1;
  const [box2_x1, box2_y1, box2_x2, box2_y2] = box2;
  const x1 = Math.max(box1_x1, box2_x1);
  const y1 = Math.max(box1_y1, box2_y1);
  const x2 = Math.min(box1_x2, box2_x2);
  const y2 = Math.min(box1_y2, box2_y2);
  return (x2 - x1) * (y2 - y1);
}

//Importing yolo classes
const yolo_classes = [
  "person",
  "bicycle",
  "car",
  "motorcycle",
  "airplane",
  "bus",
  "train",
  "truck",
  "boat",
  "traffic light",
  "fire hydrant",
  "stop sign",
  "parking meter",
  "bench",
  "bird",
  "cat",
  "dog",
  "horse",
  "sheep",
  "cow",
  "elephant",
  "bear",
  "zebra",
  "giraffe",
  "backpack",
  "umbrella",
  "handbag",
  "tie",
  "suitcase",
  "frisbee",
  "skis",
  "snowboard",
  "sports ball",
  "kite",
  "baseball bat",
  "baseball glove",
  "skateboard",
  "surfboard",
  "tennis racket",
  "bottle",
  "wine glass",
  "cup",
  "fork",
  "knife",
  "spoon",
  "bowl",
  "banana",
  "apple",
  "sandwich",
  "orange",
  "broccoli",
  "carrot",
  "hot dog",
  "pizza",
  "donut",
  "cake",
  "chair",
  "couch",
  "potted plant",
  "bed",
  "dining table",
  "toilet",
  "tv",
  "laptop",
  "mouse",
  "remote",
  "keyboard",
  "cell phone",
  "microwave",
  "oven",
  "toaster",
  "sink",
  "refrigerator",
  "book",
  "clock",
  "vase",
  "scissors",
  "teddy bear",
  "hair drier",
  "toothbrush",
];

function clearBoundingBoxes() {
  boundingBoxes.forEach((box) => {
    if (videoContainer.contains(box)) {
      videoContainer.removeChild(box);
    }
  });
  boxes = [];
  boundingBoxes = [];

  const highlighters = document.querySelectorAll(".yoloHighlighter");
  highlighters.forEach((highlighter) => {
    if (videoContainer.contains(highlighter)) {
      videoContainer.removeChild(highlighter);
    }
    const texts = document.querySelectorAll(".yoloBoxText");
    texts.forEach((text) => {
      if (videoContainer.contains(text)) {
        videoContainer.removeChild(text);
      }
    });
  });
}

function draw_boxes(boxes, source) {
  let currentLabels = new Map();
  clearBoundingBoxes();

  trackedObjects = [];
  nextID = 1;

  const detections = boxes.map(([x1, y1, x2, y2, label, prob]) => ({
    bbox: [x1, y1, x2 - x1, y2 - y1],
    class: label,
    score: prob,
  }));

  trackObjects(detections);

  const containerRect = videoContainer.getBoundingClientRect();
  const sourceRect = source.getBoundingClientRect();

  const offsetX = sourceRect.left - containerRect.left;
  const offsetY = sourceRect.top - containerRect.top;

  const displayWidth = sourceRect.width;
  const displayHeight = sourceRect.height;

  const scaleX = displayWidth / 640;
  const scaleY = displayHeight / 640;

  let boxCount = 0;
  boxes.forEach(([x1, y1, x2, y2, label, prob]) => {
    if (classMode === "onePerson" && label !== "person") return;
    if (classMode === "onePerson" && boxCount > 0) return;
    if (classMode === "multiple" && label !== "person") return;

    if (prob < interval / 100) return;

    const left = offsetX + x1 * scaleX;
    const top = offsetY + y1 * scaleY;
    const width = (x2 - x1) * scaleX;
    const height = (y2 - y1) * scaleY;

    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;

    let id = null;
    let minDist = Infinity;
    let matched = null;

    // Find closest tracked object
    for (let obj of trackedObjects) {
      const d = distance(cx, cy, obj.centroidX, obj.centroidY);
      if (d < minDist) {
        minDist = d;
        matched = obj;
      }
    }

    // Assign ID based on distance threshold
    if (minDist < 20 && matched) {
      id = matched.id;
    } else {
      id = nextID++;
    }

    const highlighter = document.createElement("div");
    highlighter.className = "yoloHighlighter";
    highlighter.style.left = `${left}px`;
    highlighter.style.top = `${top}px`;
    highlighter.style.width = `${width}px`;
    highlighter.style.height = `${height}px`;

    const p = document.createElement("p");
    p.className = "yoloBoxText";
    p.innerText = `ID ${id}: ${label} - ${Math.round(prob * 100)}%`;
    p.style.left = `${left}px`;
    p.style.top = `${top - 20}px`;

    videoContainer.appendChild(highlighter);
    videoContainer.appendChild(p);
    boundingBoxes.push(highlighter, p);

    if (currentLabels.has(label)) {
      currentLabels.set(label, currentLabels.get(label) + 1);
    } else {
      currentLabels.set(label, 1);
    }

    statusText.style.color = "white";
    statusText.innerText = "Found: ";
    currentLabels.forEach((count, label) => {
      statusText.innerText += ` [${count} ${label}] `;
    });

    const row = [
      source.src ? source.src.split("/").pop() : "webcam",
      id,
      label,
      Math.round(prob * 100),
    ];
    data.push(row);

    boxCount++;
  });
}

//check if video turned off to stop detection
VIDEO.addEventListener("ended", () => {
  isYoloRunning = false;
  isYoloLoading = false;
  clearBoundingBoxes();
});

range.addEventListener("input", function () {
  interval = this.value;
});


setInterval(() => {
  if (modelType !== "yolo") {
    clearBoundingBoxes();
  } else {
    return;
  }
}, 1000);