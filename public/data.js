//Get current labels stored in local storage
const COCOLabels = JSON.parse(localStorage.getItem("labels"));
const YOLOLabels = JSON.parse(localStorage.getItem("YOLOLabels"));

const cocoSsd = document.getElementById("cocoSSDChart").getContext("2d");
const yolo = document.getElementById("YOLOChart").getContext("2d");

let cocoChart;
let yoloChart;

export function updateCharts(COCOLabels, YOLOLabels) {

  // Update COCO chart if data exists
  if (COCOLabels) {
    const COCOChartLabel = Array.from(COCOLabels.keys());
    const COCOArray = Array.from(COCOLabels.values());

    if (cocoChart) cocoChart.destroy();

    cocoChart = new Chart(cocoSsd, {
      type: "bar",
      data: {
        labels: COCOChartLabel,
        datasets: [
          {
            label: "Performance Time (ms)",
            data: COCOArray,
            categoryPercentage: 0.5,
            barPercentage: 0.7,
            borderWidth: 1,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
          },
        },
      },
    });
  }

  // Update YOLO chart if data exists
  if (YOLOLabels) {
    const YOLOChartLabel = Array.from(YOLOLabels.keys());
    const YOLOArray = Array.from(YOLOLabels.values());

    if (yoloChart) yoloChart.destroy();

    yoloChart = new Chart(yolo, {
      type: "bar",
      data: {
        labels: YOLOChartLabel,
        datasets: [
          {
            label: "Performance Time (ms)",
            data: YOLOArray,
            categoryPercentage: 0.5,
            barPercentage: 0.7,
            borderWidth: 1,
            backgroundColor: "rgba(75, 192, 192, 0.6)",
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
          },
        },
      },
    });
  }
}

//Check if the data for labels actually exists
if (COCOLabels || YOLOLabels) {

  let Clabels, Ylabels;

  if (COCOLabels) {
    Clabels = new Map(COCOLabels) 
  } else {
    Clabels = null;
  }

    if (YOLOLabels) {
      Ylabels = new Map(YOLOLabels);
    } else {
      Ylabels = null;
    }

  updateCharts(Clabels, Ylabels);
} else {
  console.log("No labels found in localStorage.");
}
