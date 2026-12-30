/**
 * 《潮汐场》—— 交互动态
 * 作业一 · 作品二
 *
 * 三种交互 + 一种随时间的变化：
 *   1. 鼠标移动：粒子被推开（斥力随距离衰减）
 *   2. 单击：落下一圈向外扩散的涟漪，把粒子往外推
 *   3. 键盘 1 / 2 / 3：切换三种配色温度；空格暂停；R 复位
 *   4. 时间：每个粒子都有一点点幅度很小的呼吸起伏
 *
 * 物理只有三件事：弹簧回位、阻尼、外力（鼠标与涟漪）。
 */

const PALETTE = {
  cream: '#f2ebdf',
  ink: '#17212b',
  red: '#c1472e',
  ochre: '#dfa53f',
  blue: '#3e5f78',
};

const CONFIG = {
  targetColumns: 22, // 目标列数：无论屏幕多大，横向大约 22 个点
  minSpacing: 26,
  maxSpacing: 54,
  maxParticles: 1200, // 上限，防止超大屏幕卡顿
  repelRadius: 160, // 鼠标影响半径
  repelStrength: 2600, // 鼠标推力
  springStiffness: 18, // 弹簧刚度
  springDamping: 4.2, // 阻尼，越大越快停下
  rippleSpeed: 280, // 涟漪扩散速度（像素/秒）
  rippleWidth: 20, // 涟漪影响的厚度
};

// 三套配色：暖 / 冷 / 单色，切换时只换配色，不重建粒子
const THEMES = {
  warm: { name: '暖', base: PALETTE.ink, accents: [PALETTE.red, PALETTE.ochre] },
  cool: { name: '冷', base: PALETTE.blue, accents: [PALETTE.ink, PALETTE.ochre] },
  mono: { name: '单色', base: PALETTE.ink, accents: [PALETTE.ink] },
};

let particles = [];
let ripples = [];
let currentTheme = THEMES.warm;
let paused = false;
let elapsed = 0; // 累计时间（秒），用来做呼吸起伏
let hasInteracted = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(min(2, displayDensity()));
  buildField();
  document.getElementById('caption')?.classList.add('is-visible');
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  buildField();
}

/* ---------- 粒子场 ---------- */
function buildField() {
  particles = [];
  ripples = [];

  // 间距随窗口大小自适应：小屏更密，大屏不至于变成几十个孤零零的点
  const margin = max(36, min(width, height) * 0.075);
  const spacing = constrain((width - margin * 2) / CONFIG.targetColumns, CONFIG.minSpacing, CONFIG.maxSpacing);
  const columns = floor((width - margin * 2) / spacing) + 1;
  const rows = floor((height - margin * 2) / spacing) + 1;

  randomSeed(2026); // 固定随机，保证每次打开画面一致

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      if (particles.length >= CONFIG.maxParticles) break;

      // 轻微错位，避免像一张死板的点阵
      const jitterX = random(-4, 4);
      const jitterY = random(-4, 4);
      const homeX = margin + column * spacing + jitterX;
      const homeY = margin + row * spacing + jitterY;

      particles.push({
        homeX,
        homeY,
        x: homeX,
        y: homeY,
        vx: 0,
        vy: 0,
        // 约 1/6 的点用强调色，其余用底色，画面才有重点
        accentIndex: random() < 0.16 ? floor(random(currentTheme.accents.length)) : -1,
        phase: random(TWO_PI), // 呼吸起伏的相位
        breath: random(1.5, 3.5), // 起伏幅度
      });
    }
  }
}

/* ---------- 主循环 ---------- */
function draw() {
  background(PALETTE.cream);

  const dt = min(deltaTime, 50) / 1000; // 限制最大步长，切回标签页时不会"炸开"
  if (!paused) {
    elapsed += dt;
    updateParticles(dt);
    updateRipples(dt);
  }

  drawRipples();
  drawParticles();
}

/* 弹簧回位 + 阻尼 + 外力 */
function updateParticles(dt) {
  for (const particle of particles) {
    // 1. 目标位置：原位 + 一点点随时间的呼吸起伏
    const breathX = sin(elapsed * 0.6 + particle.phase) * particle.breath;
    const breathY = cos(elapsed * 0.5 + particle.phase * 1.3) * particle.breath;
    const targetX = particle.homeX + breathX;
    const targetY = particle.homeY + breathY;

    // 2. 弹簧：往目标位置拉，速度越大阻尼越强（欠阻尼的手感）
    let ax = (targetX - particle.x) * CONFIG.springStiffness - particle.vx * CONFIG.springDamping;
    let ay = (targetY - particle.y) * CONFIG.springStiffness - particle.vy * CONFIG.springDamping;

    // 3. 鼠标斥力：只在半径内生效，力度按距离平方衰减
    const toMouseX = particle.x - mouseX;
    const toMouseY = particle.y - mouseY;
    const distanceToMouse = sqrt(toMouseX * toMouseX + toMouseY * toMouseY);

    if (distanceToMouse < CONFIG.repelRadius && distanceToMouse > 0.5) {
      const falloff = 1 - distanceToMouse / CONFIG.repelRadius;
      const push = falloff * falloff * CONFIG.repelStrength;
      ax += (toMouseX / distanceToMouse) * push;
      ay += (toMouseY / distanceToMouse) * push;
    }

    // 4. 涟漪：粒子正好被波前扫过时，被向外推一把
    for (const ripple of ripples) {
      const dx = particle.x - ripple.x;
      const dy = particle.y - ripple.y;
      const distance = sqrt(dx * dx + dy * dy);
      if (abs(distance - ripple.radius) < CONFIG.rippleWidth && distance > 1) {
        const strength = 1500 * ripple.life;
        ax += (dx / distance) * strength;
        ay += (dy / distance) * strength;
      }
    }

    particle.vx += ax * dt;
    particle.vy += ay * dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
  }
}

/* 涟漪向外扩散并逐渐消失 */
function updateRipples(dt) {
  for (let i = ripples.length - 1; i >= 0; i--) {
    const ripple = ripples[i];
    ripple.radius += CONFIG.rippleSpeed * dt;
    ripple.life -= dt * 0.55;
    if (ripple.life <= 0) ripples.splice(i, 1);
  }
}

/* ---------- 绘制 ---------- */
function drawParticles() {
  noStroke();

  for (const particle of particles) {
    // 被推离原位越远，颜色越实、点越大——静止时几乎看不见，被扰动才显形
    const offsetX = particle.x - particle.homeX;
    const offsetY = particle.y - particle.homeY;
    const displacement = sqrt(offsetX * offsetX + offsetY * offsetY);
    const presence = constrain(displacement / 46, 0, 1);

    const baseColor = currentTheme.accents.length > 0 && particle.accentIndex >= 0
      ? currentTheme.accents[particle.accentIndex % currentTheme.accents.length]
      : currentTheme.base;

    fill(withAlpha(baseColor, 0.22 + presence * 0.72));
    circle(particle.x, particle.y, 2.2 + presence * 4.2);
  }
}

function drawRipples() {
  noFill();
  for (const ripple of ripples) {
    // 中心的涟漪更实，外圈更淡
    stroke(withAlpha(PALETTE.ink, ripple.life * 0.28));
    strokeWeight(1);
    circle(ripple.x, ripple.y, ripple.radius * 2);
  }
}

/* ---------- 交互 ---------- */
function mousePressed() {
  markInteracted();
  ripples.push({
    x: mouseX,
    y: mouseY,
    radius: 0,
    life: 1,
  });
  // 最多同时保留 6 圈，避免叠加过多
  if (ripples.length > 6) ripples.shift();
}

function mouseMoved() {
  markInteracted();
}

// 触屏：手指拖动等同于鼠标移动
function touchMoved() {
  markInteracted();
  return false; // 阻止页面滚动
}

function keyPressed() {
  markInteracted();

  if (key === '1') currentTheme = THEMES.warm;
  if (key === '2') currentTheme = THEMES.cool;
  if (key === '3') currentTheme = THEMES.mono;

  if (key === ' ') {
    paused = !paused;
    return false; // 阻止空格滚动页面
  }

  if (key === 'r' || key === 'R') {
    buildField();
  }
}

function markInteracted() {
  if (hasInteracted) return;
  hasInteracted = true;
  document.getElementById('caption')?.classList.add('is-faded');
}

/* 把 #rrggbb 和透明度拼成 rgba() */
function withAlpha(hex, alpha) {
  const value = parseInt(hex.slice(1), 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
