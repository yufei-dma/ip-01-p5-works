/**
 * 《回声之城》—— 几何构成（静态）
 * 作业一 · 作品一
 *
 * 规则：只用形状、颜色、位置；没有 draw() 动画循环，所有绘制在 setup() 里完成一次。
 * 构图：左上是拱环（暖色，视觉重心），左下是一排"声浪柱"（墨蓝，节奏），
 *       一条斜向排列的空心方块把两者串起来，右侧一个实心圆压住画面。
 */

// 只有五个颜色，冷暖对比明确：米白打底，墨蓝压重，朱红与赭金做暖色，
// 灰蓝是唯一的中间色，只用在很少的地方。
const PALETTE = {
  cream: '#f2ebdf',
  ink: '#17212b',
  red: '#c1472e',
  ochre: '#dfa53f',
  blue: '#3e5f78',
};

// 设计稿尺寸；实际渲染时按窗口等比缩放，任何屏幕比例下构图都不变形
const DESIGN_WIDTH = 1200;
const DESIGN_HEIGHT = 800;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(min(2, displayDensity()));
  noLoop(); // 静态作品：不需要逐帧刷新
  paintComposition();
}

// 窗口尺寸变化时重新铺一遍，画面不会被拉变形
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  paintComposition();
}

function paintComposition() {
  const scaleRatio = min(width / DESIGN_WIDTH, height / DESIGN_HEIGHT);
  const offsetX = (width - DESIGN_WIDTH * scaleRatio) / 2;
  const offsetY = (height - DESIGN_HEIGHT * scaleRatio) / 2;

  background(PALETTE.cream);

  push();
  translate(offsetX, offsetY);
  scale(scaleRatio);

  paintBackgroundGrid(24);
  paintArcSun(280, 296, 236);
  paintRhythmBars(28);
  paintFloatingSquares(9);
  paintFocalDisc(966, 468, 98);
  paintDatumLine();

  pop();
}

/* 背景网格：24 根竖线，用 for 循环生成，给画面一层"工程图"的底子 */
function paintBackgroundGrid(columnCount) {
  const gap = DESIGN_WIDTH / columnCount;

  for (let i = 0; i <= columnCount; i++) {
    // 每 6 根加深一点，形成很轻的节奏
    stroke(withAlpha(PALETTE.ink, i % 6 === 0 ? 0.1 : 0.05));
    strokeWeight(1);
    line(i * gap, 0, i * gap, DESIGN_HEIGHT);
  }
}

/* 拱环：从大到小叠一圈半圆弧，颜色按朱红 / 赭金 / 墨蓝循环 */
function paintArcSun(centerX, centerY, maxRadius) {
  const ringCount = 11;
  const ringStep = maxRadius / ringCount;

  for (let i = ringCount; i > 0; i--) {
    const radius = i * ringStep;
    const index = ringCount - i; // 0 是最外圈

    // 只让灰蓝出现两次，其余红/赭金交替：暖色占主导，冷色做"呼吸口"
    if (index === 4 || index === 8) {
      stroke(PALETTE.blue);
    } else if (index % 2 === 0) {
      stroke(PALETTE.red);
    } else {
      stroke(PALETTE.ochre);
    }

    // 外圈粗、内圈细，视觉重量压在轮廓上
    strokeWeight(map(i, 1, ringCount, 16, 4));
    noFill();
    // 只画上半圆：PI 到 TWO_PI
    arc(centerX, centerY, radius * 2, radius * 2, PI, TWO_PI, OPEN);
  }

  // 圆心一点墨色，收住所有弧线
  noStroke();
  fill(PALETTE.ink);
  circle(centerX, centerY, 14);
}

/* 声浪柱：一排竖条，高度用两条正弦叠加算出来，像一段被冻住的音量波形 */
function paintRhythmBars(barCount) {
  const baselineY = 722;
  const startX = 68;
  const barGap = 16;
  const barWidth = 9;

  for (let i = 0; i < barCount; i++) {
    const wave = sin(i * 0.42) * 0.5 + sin(i * 0.17 + 1.2) * 0.35;
    const barHeight = 52 + abs(wave) * 168;

    if (i % 4 === 0) {
      fill(PALETTE.red);
    } else if (i % 7 === 0) {
      fill(PALETTE.blue);
    } else {
      fill(PALETTE.ink);
    }

    noStroke();
    rect(startX + i * barGap, baselineY - barHeight, barWidth, barHeight);
  }

  // 柱脚基准线，让整排柱子"踩在地上"
  stroke(PALETTE.ink);
  strokeWeight(2);
  line(startX - 8, baselineY + 2, startX + barCount * barGap, baselineY + 2);
}

/* 漂浮方块：从右下往左上一路排开，边长递减、角度递增，用循环一次生成 */
function paintFloatingSquares(squareCount) {
  const startX = 560;
  const startY = 690;
  const endX = 930;
  const endY = 250;

  for (let i = 0; i < squareCount; i++) {
    const t = i / (squareCount - 1);
    const x = lerp(startX, endX, t);
    const y = lerp(startY, endY, t);
    const size = lerp(92, 26, t);

    push();
    translate(x, y);
    rotate(t * PI * 0.9);
    rectMode(CENTER);
    noFill();
    stroke(i % 3 === 0 ? PALETTE.red : PALETTE.ink);
    strokeWeight(i % 3 === 0 ? 4 : 2);
    rect(0, 0, size, size);
    pop();
  }
}

/* 压角的实心圆：整张图唯一的"实"，把视线钉在右侧 */
function paintFocalDisc(centerX, centerY, radius) {
  noStroke();
  fill(PALETTE.red);
  circle(centerX, centerY, radius * 2);

  fill(PALETTE.ochre);
  circle(centerX - radius * 0.34, centerY - radius * 0.22, radius * 0.9);

  noFill();
  stroke(PALETTE.ink);
  strokeWeight(2);
  circle(centerX, centerY, radius * 2.14);
}

/* 水平基准线与刻度：唯一贯穿全幅的东西，把三段构图连起来 */
function paintDatumLine() {
  const lineY = 470;
  const leftX = 56;
  const rightX = DESIGN_WIDTH - 56;

  stroke(withAlpha(PALETTE.ink, 0.35));
  strokeWeight(1);
  line(leftX, lineY, rightX, lineY);

  for (let x = leftX; x <= rightX; x += 22) {
    const isMajor = (x - leftX) % 110 === 0;
    stroke(withAlpha(PALETTE.ink, isMajor ? 0.5 : 0.28));
    line(x, lineY - (isMajor ? 9 : 5), x, lineY);
  }
}

/* 把 #rrggbb 和透明度拼成 rgba() 字符串，方便同一颜色做不同浓淡 */
function withAlpha(hex, alpha) {
  const value = parseInt(hex.slice(1), 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
