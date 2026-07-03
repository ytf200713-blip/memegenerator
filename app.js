const canvas = document.getElementById("memeCanvas");
const ctx = canvas.getContext("2d");

const controls = {
  topText: document.getElementById("topText"),
  bannerText: document.getElementById("bannerText"),
  bottomText: document.getElementById("bottomText"),
  fontSize: document.getElementById("fontSize"),
  textX: document.getElementById("textX"),
  textY: document.getElementById("textY"),
  textAngle: document.getElementById("textAngle"),
  aspectRatio: document.getElementById("aspectRatio"),
  watermark: document.getElementById("showWatermark"),
  upload: document.getElementById("uploadImage"),
  uploadFileName: document.getElementById("uploadFileName"),
  templateGrid: document.getElementById("templateGrid"),
  presetGrid: document.getElementById("presetGrid"),
  png: document.getElementById("downloadPng"),
  jpg: document.getElementById("downloadJpg"),
};

const assets = {
  flagPhoto: new Image(),
};
assets.flagPhoto.src = "/assets/empire-state-building-flag-clean.png";

const templates = [
  {
    id: "flag-photo",
    name: "Flag text photo",
    draw: drawFlagPhoto,
    size: { width: 1120, height: 1404 },
    preferredRatio: "original",
    flagText: true,
    defaults: {
      top: "",
      banner: "TEXT YOUR\nMESSAGE HERE",
      bottom: "",
    },
  },
];

const presets = [];

let state = {
  templateId: "flag-photo",
  uploadedImage: null,
  originalSize: { width: 592, height: 744 },
};

function init() {
  controls.aspectRatio.value = getCurrentTemplate().preferredRatio || "1:1";
  renderTemplateButtons();
  renderPresetButtons();
  applyDefaults(getCurrentTemplate());
  resizeCanvas();
  bindEvents();
  draw();
}

function bindEvents() {
  [
    controls.topText,
    controls.bannerText,
    controls.bottomText,
    controls.fontSize,
    controls.textX,
    controls.textY,
    controls.textAngle,
    controls.watermark,
  ].forEach(
    (element) => element.addEventListener("input", draw),
  );
  controls.aspectRatio.addEventListener("change", () => {
    resizeCanvas();
    draw();
  });
  controls.upload.addEventListener("change", handleUpload);
  controls.png.addEventListener("click", () => download("image/png", "png"));
  controls.jpg.addEventListener("click", () => download("image/jpeg", "jpg"));
}

function renderTemplateButtons() {
  templates.forEach((template) => {
    const button = document.createElement("button");
    button.className = "template-button";
    button.type = "button";
    button.setAttribute("aria-pressed", template.id === state.templateId ? "true" : "false");
    button.dataset.templateId = template.id;

    const preview = document.createElement("img");
    preview.alt = `${template.name} preview`;
    preview.src = template.preview;

    const label = document.createElement("span");
    label.textContent = template.name;
    button.append(preview, label);
    button.addEventListener("click", () => {
      state.templateId = template.id;
      state.uploadedImage = null;
      controls.upload.value = "";
      if (controls.uploadFileName) controls.uploadFileName.textContent = "No file selected";
      controls.aspectRatio.value = template.preferredRatio || "1:1";
      applyDefaults(template);
      updateTemplatePressed();
      resizeCanvas();
      draw();
    });
    controls.templateGrid.append(button);
  });
}

function renderPresetButtons() {
  if (!controls.presetGrid) return;
  presets.forEach(([label, top, banner, bottom]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", () => {
      controls.topText.value = top;
      controls.bannerText.value = banner;
      controls.bottomText.value = bottom;
      draw();
    });
    controls.presetGrid.append(button);
  });
}

function applyDefaults(template) {
  state.originalSize = template.size || { width: 1080, height: 1080 };
  controls.topText.value = template.defaults.top;
  controls.bannerText.value = template.defaults.banner;
  controls.bottomText.value = template.defaults.bottom;
}

function updateTemplatePressed() {
  controls.templateGrid.querySelectorAll(".template-button").forEach((button) => {
    button.setAttribute("aria-pressed", button.dataset.templateId === state.templateId ? "true" : "false");
  });
}

function getCurrentTemplate() {
  return templates.find((template) => template.id === state.templateId) || templates[0];
}

function resizeCanvas() {
  const ratio = controls.aspectRatio.value;
  const width = 1080;
  let height = 1080;
  if (ratio === "4:5") height = 1350;
  if (ratio === "9:16") height = 1920;
  if (ratio === "original") {
    canvas.width = state.originalSize.width;
    canvas.height = state.originalSize.height;
    return;
  }
  canvas.width = width;
  canvas.height = height;
}

function handleUpload(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  if (controls.uploadFileName) controls.uploadFileName.textContent = file.name || "Selected file";

  const reader = new FileReader();
  reader.onload = () => {
    const image = new Image();
    image.onload = () => {
      state.uploadedImage = image;
      state.originalSize = { width: image.naturalWidth || image.width, height: image.naturalHeight || image.height };
      if (controls.aspectRatio.value === "original") resizeCanvas();
      draw();
    };
    image.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function draw() {
  const width = canvas.width;
  const height = canvas.height;
  const currentTemplate = getCurrentTemplate();
  ctx.clearRect(0, 0, width, height);

  if (state.uploadedImage) {
    drawCoverImage(ctx, state.uploadedImage, width, height);
  } else {
    currentTemplate.draw(ctx, width, height, false);
  }

  const fontSize = Number(controls.fontSize.value);
  drawMemeText(ctx, controls.topText.value, width / 2, height * 0.085, width * 0.9, fontSize, "top");
  if (currentTemplate.flagText && !state.uploadedImage) {
    drawFlagText(ctx, controls.bannerText.value, width, height, fontSize);
  } else {
    drawBannerText(ctx, controls.bannerText.value, width, height, fontSize);
  }
  drawMemeText(ctx, controls.bottomText.value, width / 2, height * 0.91, width * 0.9, fontSize, "bottom");

  if (controls.watermark.checked) {
    ctx.save();
    ctx.font = `${Math.max(18, width * 0.022)}px Arial, sans-serif`;
    ctx.fillStyle = "rgba(255,255,255,.86)";
    ctx.strokeStyle = "rgba(0,0,0,.5)";
    ctx.lineWidth = 3;
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    ctx.strokeText("made on memegenerators.net", width - 24, height - 18);
    ctx.fillText("made on memegenerators.net", width - 24, height - 18);
    ctx.restore();
  }
}

function drawCoverImage(context, image, width, height) {
  context.fillStyle = "#111";
  context.fillRect(0, 0, width, height);
  const scale = Math.max(width / image.width, height / image.height);
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;
  context.drawImage(image, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
}

function drawContainImage(context, image, width, height) {
  context.fillStyle = "#101820";
  context.fillRect(0, 0, width, height);
  const frame = getContainFrame(image.width, image.height, width, height);
  context.drawImage(image, frame.x, frame.y, frame.width, frame.height);
}

function getContainFrame(sourceWidth, sourceHeight, width, height) {
  const scale = Math.min(width / sourceWidth, height / sourceHeight);
  const drawWidth = sourceWidth * scale;
  const drawHeight = sourceHeight * scale;
  return {
    x: (width - drawWidth) / 2,
    y: (height - drawHeight) / 2,
    width: drawWidth,
    height: drawHeight,
    scale,
  };
}

function drawMemeText(context, text, x, y, maxWidth, fontSize, position) {
  const cleanText = text.trim();
  if (!cleanText) return;

  context.save();
  context.textAlign = "center";
  context.textBaseline = position === "bottom" ? "bottom" : "top";
  context.lineJoin = "round";
  context.fillStyle = "#fff";
  context.strokeStyle = "#000";
  context.lineWidth = Math.max(6, fontSize * 0.12);
  context.font = `900 ${fontSize}px Impact, Haettenschweiler, "Arial Black", sans-serif`;

  const lines = wrapText(context, cleanText.toUpperCase(), maxWidth);
  const lineHeight = fontSize * 1.02;
  const startY = position === "bottom" ? y - (lines.length - 1) * lineHeight : y;
  lines.forEach((line, index) => {
    const lineY = startY + index * lineHeight;
    context.strokeText(line, x, lineY);
    context.fillText(line, x, lineY);
  });
  context.restore();
}

function drawBannerText(context, text, width, height, fontSize) {
  const cleanText = text.trim();
  if (!cleanText) return;

  const bannerWidth = width * 0.72;
  const bannerHeight = Math.max(height * 0.09, fontSize * 1.35);
  const x = (width - bannerWidth) / 2;
  const y = height * 0.47;

  context.save();
  context.translate(width / 2, y + bannerHeight / 2);
  context.rotate(-0.035);
  context.fillStyle = "rgba(12, 16, 20, 0.92)";
  context.fillRect(-bannerWidth / 2, -bannerHeight / 2, bannerWidth, bannerHeight);
  context.strokeStyle = "rgba(255,255,255,.55)";
  context.lineWidth = Math.max(3, width * 0.004);
  context.strokeRect(-bannerWidth / 2, -bannerHeight / 2, bannerWidth, bannerHeight);

  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "#fff";
  context.strokeStyle = "#000";
  context.lineWidth = Math.max(4, fontSize * 0.08);
  context.font = `900 ${Math.max(30, fontSize * 0.62)}px Impact, Haettenschweiler, "Arial Black", sans-serif`;
  const lines = wrapText(context, cleanText.toUpperCase(), bannerWidth * 0.9).slice(0, 2);
  const lineHeight = Math.max(30, fontSize * 0.64);
  const startY = -((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, index) => {
    const lineY = startY + index * lineHeight;
    context.strokeText(line, 0, lineY);
    context.fillText(line, 0, lineY);
  });
  context.restore();
}

function drawFlagText(context, text, width, height, fontSize) {
  const cleanText = text.trim();
  if (!cleanText) return;

  const frame = getContainFrame(1120, 1404, width, height);
  const flag = getFlagPolygon(width, height);
  const textX = Number(controls.textX?.value || 760);
  const textY = Number(controls.textY?.value || 770);
  const textAngle = Number(controls.textAngle?.value || 17);
  context.save();
  context.beginPath();
  flag.forEach(([x, y], index) => {
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  context.closePath();
  context.clip();
  context.translate(frame.x + textX * frame.scale, frame.y + textY * frame.scale);
  context.rotate((textAngle * Math.PI) / 180);
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "#f7f7f4";
  context.strokeStyle = "rgba(0,0,0,.45)";
  context.lineJoin = "round";
  context.shadowColor = "rgba(0,0,0,.45)";
  context.shadowBlur = Math.max(1, 2.5 * frame.scale);
  context.shadowOffsetX = Math.max(1, 2 * frame.scale);
  context.shadowOffsetY = Math.max(1, 2 * frame.scale);
  context.lineWidth = Math.max(1.5, fontSize * 0.025 * frame.scale);
  context.font = `900 ${Math.max(40 * frame.scale, fontSize * 0.94 * frame.scale)}px Impact, Haettenschweiler, "Arial Black", sans-serif`;
  const lines = wrapText(context, cleanText.toUpperCase(), 430 * frame.scale).slice(0, 4);
  const lineHeight = Math.max(42 * frame.scale, fontSize * 0.94 * frame.scale);
  const startY = -((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, index) => {
    const lineY = startY + index * lineHeight;
    context.strokeText(line, 0, lineY);
    context.fillText(line, 0, lineY);
  });
  context.restore();
}

function getFlagPolygon(width, height) {
  const frame = getContainFrame(1120, 1404, width, height);
  return [
    [438, 520],
    [1090, 742],
    [1040, 1055],
    [390, 865],
  ].map(([x, y]) => [frame.x + x * frame.scale, frame.y + y * frame.scale]);
}

function getPolygonBounds(points, width, height) {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const minX = Math.max(0, Math.floor(Math.min(...xs)) - 2);
  const minY = Math.max(0, Math.floor(Math.min(...ys)) - 2);
  const maxX = Math.min(width, Math.ceil(Math.max(...xs)) + 2);
  const maxY = Math.min(height, Math.ceil(Math.max(...ys)) + 2);
  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

function pointInPolygon(x, y, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const xi = points[i][0];
    const yi = points[i][1];
    const xj = points[j][0];
    const yj = points[j][1];
    const intersects = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

function wrapText(context, text, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let current = "";

  words.forEach((word) => {
    const test = current ? `${current} ${word}` : word;
    if (context.measureText(test).width <= maxWidth) {
      current = test;
      return;
    }
    if (current) lines.push(current);
    current = word;
    while (context.measureText(current).width > maxWidth && current.length > 4) {
      let sliceAt = current.length - 1;
      while (sliceAt > 3 && context.measureText(current.slice(0, sliceAt)).width > maxWidth) {
        sliceAt -= 1;
      }
      lines.push(current.slice(0, sliceAt));
      current = current.slice(sliceAt);
    }
  });
  if (current) lines.push(current);
  return lines;
}

function download(type, extension) {
  canvas.toBlob(
    (blob) => {
      if (!blob) return;
      const link = document.createElement("a");
      const objectUrl = URL.createObjectURL(blob);
      link.href = objectUrl;
      link.download = `empire-state-building-meme.${extension}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1200);
    },
    type,
    type === "image/jpeg" ? 0.92 : undefined,
  );
}

function skyGradient(context, width, height, top = "#8ebddd", bottom = "#f5c97b") {
  const gradient = context.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, top);
  gradient.addColorStop(0.58, "#d7e7f3");
  gradient.addColorStop(1, bottom);
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
}

function drawBuilding(context, width, height, x, baseY, buildingWidth, buildingHeight, color = "#28313d") {
  const topY = baseY - buildingHeight;
  const cx = x + buildingWidth / 2;
  context.fillStyle = color;
  context.fillRect(x, topY + buildingHeight * 0.24, buildingWidth, buildingHeight * 0.76);
  context.fillRect(x + buildingWidth * 0.16, topY + buildingHeight * 0.12, buildingWidth * 0.68, buildingHeight * 0.12);
  context.fillRect(x + buildingWidth * 0.3, topY + buildingHeight * 0.04, buildingWidth * 0.4, buildingHeight * 0.08);
  context.fillRect(x + buildingWidth * 0.42, topY, buildingWidth * 0.16, buildingHeight * 0.04);
  context.strokeStyle = color;
  context.lineWidth = Math.max(3, buildingWidth * 0.035);
  context.beginPath();
  context.moveTo(cx, topY);
  context.lineTo(cx, topY - buildingHeight * 0.22);
  context.stroke();

  context.fillStyle = "rgba(255,255,255,.23)";
  const windowCols = 5;
  const windowRows = 13;
  const gap = buildingWidth * 0.055;
  const winW = (buildingWidth - gap * (windowCols + 1)) / windowCols;
  const winH = buildingHeight * 0.025;
  for (let row = 0; row < windowRows; row += 1) {
    for (let col = 0; col < windowCols; col += 1) {
      context.fillRect(
        x + gap + col * (winW + gap),
        topY + buildingHeight * 0.31 + row * buildingHeight * 0.044,
        winW,
        winH,
      );
    }
  }
}

function drawSkyline(context, width, height, baseY) {
  context.fillStyle = "rgba(32, 42, 54, .9)";
  const buildings = [
    [0, 0.18, 0.22],
    [0.12, 0.14, 0.16],
    [0.26, 0.2, 0.27],
    [0.46, 0.12, 0.18],
    [0.58, 0.18, 0.24],
    [0.76, 0.24, 0.2],
  ];
  buildings.forEach(([x, w, h]) => {
    context.fillRect(width * x, baseY - height * h, width * w, height * h);
  });
}

function drawPeople(context, width, height, x, y, scale = 1) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  context.fillStyle = "#0d1118";
  context.beginPath();
  context.arc(-28, -72, 13, 0, Math.PI * 2);
  context.arc(34, -72, 13, 0, Math.PI * 2);
  context.fill();
  context.fillRect(-39, -58, 23, 62);
  context.fillRect(24, -58, 23, 62);
  context.strokeStyle = "#0d1118";
  context.lineWidth = 10;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(-18, -22);
  context.lineTo(26, -8);
  context.moveTo(40, -21);
  context.lineTo(6, -10);
  context.stroke();
  context.restore();
}

function drawFlagPhoto(context, width, height, preview) {
  if (assets.flagPhoto.complete && assets.flagPhoto.naturalWidth > 0) {
    drawContainImage(context, assets.flagPhoto, width, height);
  } else {
    context.fillStyle = "#dfe7ed";
    context.fillRect(0, 0, width, height);
  }
  if (preview) drawFlagText(context, "YOUR TEXT", width, height, 40);
}

function drawSpireProposal(context, width, height, preview) {
  skyGradient(context, width, height);
  const baseY = height * 0.9;
  drawSkyline(context, width, height, baseY);
  drawBuilding(context, width, height, width * 0.34, baseY, width * 0.32, height * 0.62, "#273443");
  drawPeople(context, width, height, width * 0.5, height * 0.42, preview ? 0.55 : width / 900);
}

function drawPeaceBanner(context, width, height) {
  skyGradient(context, width, height, "#7699bb", "#c8d9e7");
  const baseY = height * 0.88;
  drawSkyline(context, width, height, baseY);
  drawBuilding(context, width, height, width * 0.38, baseY, width * 0.24, height * 0.64, "#202938");
  context.fillStyle = "#0c1015";
  context.fillRect(width * 0.2, height * 0.46, width * 0.6, height * 0.12);
  context.fillStyle = "rgba(255,255,255,.18)";
  context.fillRect(width * 0.22, height * 0.48, width * 0.56, height * 0.02);
}

function drawPoliceSpire(context, width, height) {
  skyGradient(context, width, height, "#9fb9ce", "#efc46c");
  const baseY = height * 0.88;
  drawSkyline(context, width, height, baseY);
  drawBuilding(context, width, height, width * 0.36, baseY, width * 0.28, height * 0.62, "#2b3440");
  context.fillStyle = "#101820";
  context.fillRect(width * 0.61, height * 0.38, width * 0.18, height * 0.08);
  context.fillStyle = "#fff";
  context.font = `900 ${Math.max(12, width * 0.028)}px Arial, sans-serif`;
  context.textAlign = "center";
  context.fillText("NYPD", width * 0.7, height * 0.43);
}

function drawHeightProposal(context, width, height) {
  skyGradient(context, width, height, "#7fa9c8", "#edd9ad");
  const baseY = height * 0.91;
  drawSkyline(context, width, height, baseY);
  drawBuilding(context, width, height, width * 0.37, baseY, width * 0.26, height * 0.68, "#24303e");
  context.save();
  context.strokeStyle = "#d42620";
  context.lineWidth = Math.max(3, width * 0.006);
  context.setLineDash([width * 0.025, width * 0.02]);
  context.beginPath();
  context.moveTo(width * 0.18, height * 0.2);
  context.lineTo(width * 0.18, baseY);
  context.stroke();
  context.fillStyle = "#d42620";
  context.font = `900 ${Math.max(18, width * 0.04)}px Arial, sans-serif`;
  context.textAlign = "left";
  context.fillText("1,454 FT", width * 0.21, height * 0.28);
  context.restore();
}

function drawBlankSilhouette(context, width, height) {
  skyGradient(context, width, height, "#a9c8dc", "#f4e3c1");
  const baseY = height * 0.88;
  drawSkyline(context, width, height, baseY);
  drawBuilding(context, width, height, width * 0.33, baseY, width * 0.34, height * 0.66, "#151b24");
}

function buildTemplatePreviews() {
  templates.forEach((template) => {
    const previewCanvas = document.createElement("canvas");
    previewCanvas.width = 360;
    previewCanvas.height = 360;
    template.draw(previewCanvas.getContext("2d"), 360, 360, true);
    template.preview = previewCanvas.toDataURL("image/png");
  });
}

function loadAssets() {
  return Promise.all(
    Object.values(assets).map(
      (image) =>
        new Promise((resolve) => {
          if (image.complete) {
            resolve();
            return;
          }
          image.onload = resolve;
          image.onerror = resolve;
        }),
    ),
  );
}

loadAssets().then(() => {
  buildTemplatePreviews();
  init();
});
