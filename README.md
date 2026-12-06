# Real-Time Person & Object Counter

A real-time object detection and tracking application using a live camera feed and the pre-trained COCO-SSD machine learning model.

## Features

- Real-time object detection using a webcam.
- Draws bounding boxes around detected people and objects.
- Tracks detected objects across frames using tracking IDs.
- Counts detected objects by class.
- Start/stop camera detection using a button.
- Screenshot functionality to save annotated frames as PNG images with timestamps.
- Region of Interest (ROI) selection using a drawable rectangle.
- Batch image detection with a gallery view.
- CSV export of detection results.
- Dynamic model selection.

## Technologies Used

- JavaScript
- Node.js
- TensorFlow.js
- COCO-SSD
- HTML / CSS

## How to Run

1. Open a terminal in the project root directory.
2. Install dependencies if required.
3. Start the application:

```bash
node app.js
```

4. Open Chrome and navigate to:

```text
http://localhost:3000/
```

5. Wait for the detection model to load, then start using the application.

**Note:** Hardware acceleration in Chrome is recommended for better performance.
