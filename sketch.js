// Variables globales pour les contrôles UI
let textInput, colorPicker, bgColorPicker, radiusSlider, speedSlider, rotationSlider, densitySlider, stripWidthSlider, textSizeSlider, ribbonColorPicker, fontSelect;
let twistSlider, waveAmpSlider, waveFreqSlider;
let offsetYSlider;
let zoomSlider;
let taperSlider, helixCountSlider;
let shapeSelect;

// Variables Clip
let clipStartSlider, clipEndSlider;

// Variables Skew
let skewXSlider, skewZSlider;

// Variables Instancing
let instanceCountSlider, spreadXSlider, spreadYSlider, spreadZSlider;

// Variables Audio
let mic;
let audioActive = false;
let micButton;
let audioSensSlider;

// Variables pour la scène
let pg; // PGraphics buffer pour le texte
let scrollY = 0; // Position verticale courante (accumulateur infini)

// Variable pour bloquer orbitControl quand on survole l'UI
let isMouseOverUI = false;

function setup() {
  // Création du canvas qui remplit le conteneur #canvas-container
  let container = select('#canvas-container');
  let canvas = createCanvas(container.width, container.height, WEBGL);
  canvas.parent('canvas-container');

  // On utilise textureWrap(REPEAT) pour que la texture se répète indéfiniment
  textureWrap(REPEAT);

  // Configuration des textures
  // On crée un buffer graphique initial
  pg = createGraphics(512, 256);
  
  // Detection survol UI pour bloquer orbitControl
  let sidebar = document.querySelector('.sidebar');
  let zoomControl = document.querySelector('.zoom-control');
  
  const setOver = () => { isMouseOverUI = true; };
  const setOut = () => { isMouseOverUI = false; };
  
  if(sidebar) {
    sidebar.addEventListener('mouseenter', setOver);
    sidebar.addEventListener('mouseleave', setOut);
    sidebar.addEventListener('touchstart', setOver);
    sidebar.addEventListener('touchend', setOut);
  }
  if(zoomControl) {
    zoomControl.addEventListener('mouseenter', setOver);
    zoomControl.addEventListener('mouseleave', setOut);
    zoomControl.addEventListener('touchstart', setOver);
    zoomControl.addEventListener('touchend', setOut);
  }
  
  // Initialisation des contrôles UI
  initControls();
  
  // Premier rendu de la texture
  updateTexture();
  
  // S'assurer que les polices sont chargées et redessiner si nécessaire
  document.fonts.ready.then(function() {
    console.log('Polices chargées, mise à jour de la texture');
    updateTexture();
  });
  
  noStroke();
}

function windowResized() {
  let container = select('#canvas-container');
  resizeCanvas(container.width, container.height);
}

// Helper pour synchroniser slider et input number
function setupSyncedInput(sliderId, inputId, callback) {
  let slider = select(sliderId);
  let input = select(inputId);
  
  // Init input value from slider
  input.value(slider.value());
  
  // Slider -> Input
  slider.input(() => {
    input.value(slider.value());
    if (callback) callback();
  });
  
  // Input -> Slider
  input.input(() => {
    slider.value(input.value());
    if (callback) callback();
  });
  
  return slider; // On retourne le slider comme référence principale
}

function initControls() {
  textInput = select('#textInput');
  colorPicker = select('#colorPicker');
  ribbonColorPicker = select('#ribbonColorPicker');
  bgColorPicker = select('#bgColorPicker');
  fontSelect = select('#fontSelect');
  shapeSelect = select('#shapeSelect');
  
  // Random Button
  select('#randomButton').mousePressed(randomizeParams);
  
  // Audio Controls
  micButton = select('#micButton');
  micButton.mousePressed(toggleAudio);
  audioSensSlider = select('#audioSensSlider');

  // Configuration des paires Slider + Number
  
  radiusSlider = setupSyncedInput('#radiusSlider', '#radiusInput');
  speedSlider = setupSyncedInput('#speedSlider', '#speedInput');
  rotationSlider = setupSyncedInput('#rotationSlider', '#rotationInput');
  
  stripWidthSlider = setupSyncedInput('#stripWidthSlider', '#stripWidthInput', updateTexture); // Besoin redraw texture si largeur change
  textSizeSlider = setupSyncedInput('#textSizeSlider', '#textSizeInput', updateTexture);
  offsetYSlider = setupSyncedInput('#offsetYSlider', '#offsetYInput', updateTexture);
  
  densitySlider = setupSyncedInput('#densitySlider', '#densityInput');
  twistSlider = setupSyncedInput('#twistSlider', '#twistInput');
  waveAmpSlider = setupSyncedInput('#waveAmpSlider', '#waveAmpInput');
  waveFreqSlider = setupSyncedInput('#waveFreqSlider', '#waveFreqInput');
  taperSlider = setupSyncedInput('#taperSlider', '#taperInput');
  helixCountSlider = setupSyncedInput('#helixCountSlider', '#helixCountInput');
  
  zoomSlider = setupSyncedInput('#zoomSlider', '#zoomInput');

  // Clip Controls
  clipStartSlider = setupSyncedInput('#clipStartSlider', '#clipStartInput');
  clipEndSlider = setupSyncedInput('#clipEndSlider', '#clipEndInput');

  // Skew Controls
  skewXSlider = setupSyncedInput('#skewXSlider', '#skewXInput');
  skewZSlider = setupSyncedInput('#skewZSlider', '#skewZInput');

  // Instancing Controls
  instanceCountSlider = setupSyncedInput('#instanceCountSlider', '#instanceCountInput');
  spreadXSlider = setupSyncedInput('#spreadXSlider', '#spreadXInput');
  spreadYSlider = setupSyncedInput('#spreadYSlider', '#spreadYInput');
  spreadZSlider = setupSyncedInput('#spreadZSlider', '#spreadZInput');

  // Autres listeners
  textInput.input(updateTexture);
  colorPicker.input(updateTexture);
  ribbonColorPicker.input(updateTexture);
  fontSelect.changed(updateTexture); 
}

function randomizeParams() {
  // Helper interne pour mettre à jour slider + input
  const setVal = (slider, inputId, min, max, isFloat=false) => {
    let val = random(min, max);
    if(!isFloat) val = floor(val);
    else val = parseFloat(val.toFixed(4));
    
    slider.value(val);
    select(inputId).value(val);
    return val;
  };

  // Randomize Params
  setVal(radiusSlider, '#radiusInput', 100, 600);
  setVal(speedSlider, '#speedInput', 1, 10, true);
  setVal(rotationSlider, '#rotationInput', -0.1, 0.1, true);
  setVal(densitySlider, '#densityInput', 20, 100);
  setVal(twistSlider, '#twistInput', -0.02, 0.02, true);
  setVal(waveAmpSlider, '#waveAmpInput', 0, 100, true);
  setVal(waveFreqSlider, '#waveFreqInput', 1, 5, true);
  setVal(taperSlider, '#taperInput', -0.5, 0.5, true);
  
  // Reset Clips & Skew
  clipStartSlider.value(0); select('#clipStartInput').value(0);
  clipEndSlider.value(100); select('#clipEndInput').value(100);
  skewXSlider.value(0); select('#skewXInput').value(0);
  skewZSlider.value(0); select('#skewZInput').value(0);

  // Instancing Random
  if (random() > 0.7) {
      let count = floor(random(2, 6));
      instanceCountSlider.value(count);
      select('#instanceCountInput').value(count);
      setVal(spreadXSlider, '#spreadXInput', -500, 500);
      setVal(spreadYSlider, '#spreadYInput', -500, 500);
      setVal(spreadZSlider, '#spreadZInput', -500, 500);
  } else {
      instanceCountSlider.value(1);
      select('#instanceCountInput').value(1);
  }

  // Helix Count: favorise 1 ou 2
  let hCount = random() > 0.7 ? 2 : 1;
  if (random() > 0.95) hCount = 3;
  helixCountSlider.value(hCount);
  select('#helixCountInput').value(hCount);
  
  // Shape Mode Random
  let shapes = ['HELIX', 'SQUARE', 'TRIANGLE', 'STAR', 'NOISE', 'TORUS', 'SPHERE', 'LISSAJOUS'];
  let randShape = random(shapes);
  shapeSelect.selected(randShape);

  // COHÉRENCE TEXTE / RUBAN
  let sw = floor(random(50, 400));
  stripWidthSlider.value(sw);
  select('#stripWidthInput').value(sw);
  
  let ts = floor(sw * random(0.6, 0.9));
  if (ts < 10) ts = 10;
  textSizeSlider.value(ts);
  select('#textSizeInput').value(ts);
  
  // COULEURS
  const randHex = () => '#' + hex(floor(random(255)),2) + hex(floor(random(255)),2) + hex(floor(random(255)),2);
  
  if (random() > 0.3) colorPicker.value('#ffffff'); 
  else colorPicker.value(randHex());
  
  ribbonColorPicker.value(randHex());
  
  if (random() > 0.8) bgColorPicker.value(randHex());
  else bgColorPicker.value('#111111'); 

  // FONT
  let opts = fontSelect.elt.options;
  let randIdx = floor(random(opts.length));
  fontSelect.selected(opts[randIdx].value);
  
  // Appliquer changements
  updateTexture();
}

function toggleAudio() {
  if (!audioActive) {
    userStartAudio();
    if (!mic) {
      mic = new p5.AudioIn();
    }
    mic.start();
    audioActive = true;
    micButton.html("MICRO ON");
    micButton.style('background', '#ff3333');
  } else {
    mic.stop();
    audioActive = false;
    micButton.html("ACTIVER MICRO");
    micButton.style('background', '#222');
  }
}

function updateTexture() {
  let rawText = textInput.value();
  let txtColor = colorPicker.value();
  let ribbonColor = ribbonColorPicker.value();
  let size = parseInt(textSizeSlider.value());
  let stripWidth = parseInt(stripWidthSlider.value()); 
  let fontChoice = fontSelect.value();
  let offsetY = parseInt(offsetYSlider.value());

  pg.textFont(fontChoice);
  
  if (['Timun', 'Condenso', 'Vorge', 'Bigre'].includes(fontChoice)) {
    pg.textStyle(NORMAL);
  } else {
    pg.textStyle(BOLD);
  }
  
  pg.textSize(size);

  let spaceWidth = pg.textWidth(" ");
  let spacing = spaceWidth * 3;
  
  let contentWidth = pg.textWidth(rawText);
  let newWidth = Math.ceil(contentWidth + spacing);
  
  if (newWidth < 10) newWidth = 10;
  
  if (newWidth > 4096) {
    newWidth = 4096;
    console.warn("Largeur de texture plafonnée à 4096px pour éviter les erreurs GPU");
  }

  let pgHeight = stripWidth * 2; 
  pg = createGraphics(newWidth, pgHeight);

  pg.background(ribbonColor);
  pg.fill(txtColor);
  pg.noStroke();
  pg.textAlign(CENTER, CENTER);
  
  pg.textSize(size);
  pg.textFont(fontChoice);
  if (['Timun', 'Condenso', 'Vorge', 'Bigre'].includes(fontChoice)) {
    pg.textStyle(NORMAL);
  } else {
    pg.textStyle(BOLD);
  }

  pg.text(rawText, pg.width/2, (pg.height/2) + offsetY);
}

function getShapeRadiusModifier(shape, angle) {
    let a = angle % TWO_PI;
    if (a < 0) a += TWO_PI;

    if (shape === 'SQUARE') {
        let segment = floor(a / (HALF_PI));
        let segmentAngle = a - (segment * HALF_PI);
        let theta = segmentAngle - (PI/4);
        let r = 1.0 / cos(theta);
        return min(r, 1.5); 
    } 
    else if (shape === 'TRIANGLE') {
        let segmentAngle = TWO_PI / 3;
        let segment = floor(a / segmentAngle);
        let localA = a - (segment * segmentAngle);
        let theta = localA - (segmentAngle/2);
        let r = 1.0 / cos(theta);
        return min(r, 2.0); 
    }
    else if (shape === 'STAR') {
        let petals = 5;
        return 1.0 + sin(a * petals) * 0.3;
    }
    else if (shape === 'NOISE') {
        return 0.8 + noise(cos(a)*2, sin(a)*2) * 0.5;
    }
    return 1.0; 
}

// Dessin des formes fermées (Torus, Sphere, Lissajous)
function drawClosedLoop(type, radius, stripWidth, twist, waveAmp, waveFreq) {
    let points = 300;
    let worldTextureUnitLength = stripWidth * (pg.width / pg.height);
    let textureOffset = -scrollY / 50.0; 
    
    // Clipping logic
    let clipStart = parseInt(clipStartSlider.value()) / 100.0;
    let clipEnd = parseInt(clipEndSlider.value()) / 100.0;
    if (clipStart >= clipEnd) return; // Rien à dessiner

    // Mapping indices
    let iStart = floor(points * clipStart);
    let iEnd = floor(points * clipEnd);

    beginShape(TRIANGLE_STRIP);
    for (let i = iStart; i <= iEnd; i++) {
        let t = map(i, 0, points, 0, TWO_PI);
        let u = (i / points) * (radius * 6) / worldTextureUnitLength + textureOffset;
        
        let px, py, pz;
        
        if (type === 'TORUS') {
            let p = 2, q = 3;
            let r = radius * 0.6;
            let r2 = radius * 0.25;
            let r_tube = r + r2 * cos(q * t);
            px = r_tube * cos(p * t);
            py = r_tube * sin(p * t);
            pz = r2 * sin(q * t); 
            let wave = sin(t * 10 + frameCount * 0.05) * waveAmp;
            px += wave; py += wave;
        }
        else if (type === 'SPHERE') {
            let turns = 8;
            let r = radius;
            let lat = map(t, 0, TWO_PI, -HALF_PI, HALF_PI);
            let lon = t * turns;
            let wave = sin(t * waveFreq * 10 + frameCount * 0.05) * waveAmp;
            r += wave;
            px = r * cos(lat) * cos(lon);
            py = r * sin(lat);
            pz = r * cos(lat) * sin(lon);
        }
        else if (type === 'LISSAJOUS') {
            let r = radius;
            let freqX = 3, freqY = 2, freqZ = 4;
            let wave = sin(t * waveFreq + frameCount * 0.05) * waveAmp;
            px = (r + wave) * sin(freqX * t);
            py = (r + wave) * sin(freqY * t);
            pz = (r + wave) * cos(freqZ * t);
        }

        // Calcul Tangente
        let delta = 0.01;
        let t2 = t + delta;
        let px2, py2, pz2;

        if (type === 'TORUS') {
            let p = 2, q = 3;
            let r = radius * 0.6;
            let r2 = radius * 0.25;
            let r_tube = r + r2 * cos(q * t2);
            px2 = r_tube * cos(p * t2);
            py2 = r_tube * sin(p * t2);
            pz2 = r2 * sin(q * t2); 
        } else if (type === 'SPHERE') {
            let turns = 8;
            let r = radius;
            let lat = map(t2, 0, TWO_PI, -HALF_PI, HALF_PI);
            let lon = t2 * turns;
            px2 = r * cos(lat) * cos(lon);
            py2 = r * sin(lat);
            pz2 = r * cos(lat) * sin(lon);
        } else if (type === 'LISSAJOUS') {
             let r = radius;
             let freqX = 3; let freqY = 2; let freqZ = 4;
             px2 = r * sin(freqX * t2);
             py2 = r * sin(freqY * t2);
             pz2 = r * cos(freqZ * t2);
        }

        let tx = px2 - px;
        let ty = py2 - py;
        let tz = pz2 - pz;
        let len = sqrt(tx*tx + ty*ty + tz*tz);
        tx/=len; ty/=len; tz/=len;

        let ux = 0, uy = 1, uz = 0;
        if (abs(tx) < 0.01 && abs(tz) < 0.01) { ux=1; uy=0; uz=0; }

        let rx = ty*uz - tz*uy;
        let ry = tz*ux - tx*uz;
        let rz = tx*uy - ty*ux;
        let lenR = sqrt(rx*rx + ry*ry + rz*rz);
        rx/=lenR; ry/=lenR; rz/=lenR;

        let twistAngle = t * twist * 100;
        let cosTw = cos(twistAngle);
        let sinTw = sin(twistAngle);
        
        let bx = ty*rz - tz*ry;
        let by = tz*rx - tx*rz;
        let bz = tx*ry - ty*rx;

        let wx = rx * cosTw + bx * sinTw;
        let wy = ry * cosTw + by * sinTw;
        let wz = rz * cosTw + bz * sinTw;

        let halfW = stripWidth / 2;
        let ox = wx * halfW;
        let oy = wy * halfW;
        let oz = wz * halfW;

        vertex(px - ox, py - oy, pz - oz, u, 0);
        vertex(px + ox, py + oy, pz + oz, u, 1);
    }
    endShape();
}

// Dessin des formes infinies (Helix, Square, etc.)
function drawInfiniteHelix(shapeMode, radius, stripWidth, twist, waveAmp, waveFreq, taper, helixCount, density) {
    let textureAspect = pg.width / pg.height;
    let worldTextureUnitLength = stripWidth * textureAspect; 
    
    let angleCenter = -scrollY / density;
    let totalTurns = 24; 
    let pointsPerTurn = 60; 
    
    // Calculs de la plage d'angles originaux
    let halfRange = totalTurns * TWO_PI / 2;
    let rawStartAngle = angleCenter - halfRange;
    let rawEndAngle = angleCenter + halfRange;
    let fullRange = rawEndAngle - rawStartAngle;

    // Clipping
    let clipStart = parseInt(clipStartSlider.value()) / 100.0;
    let clipEnd = parseInt(clipEndSlider.value()) / 100.0;
    if (clipStart >= clipEnd) return;

    let startAngle = rawStartAngle + (fullRange * clipStart);
    let endAngle = rawStartAngle + (fullRange * clipEnd);
    
    let angleStep = TWO_PI / pointsPerTurn;
    
    // Alignement sur step pour éviter le jitter
    startAngle = floor(startAngle / angleStep) * angleStep;
    
    // Skew Values
    let skewX = parseInt(skewXSlider.value());
    let skewZ = parseInt(skewZSlider.value());

    for (let h = 0; h < helixCount; h++) {
      let anglePhase = (TWO_PI / helixCount) * h;

      // 1. FACE EXTÉRIEURE
      beginShape(TRIANGLE_STRIP);
      for (let angle = startAngle; angle < endAngle; angle += angleStep) {
        let geoAngle = angle + anglePhase;
        
        let shapeMod = getShapeRadiusModifier(shapeMode, geoAngle);
        let currentRadius = (radius * shapeMod) + sin(geoAngle * waveFreq + frameCount * 0.02) * waveAmp;
        let cy = (angle * density) + scrollY;
        
        let relativeY = cy; 
        let taperFactor = 1.0 + (relativeY / 600.0) * taper;
        if (taperFactor < 0) taperFactor = 0; 
        currentRadius *= taperFactor;

        let cx = cos(geoAngle) * currentRadius;
        let cz = sin(geoAngle) * currentRadius;
        
        // APPLICATION SKEW (Déformation horizontale)
        // Plus on s'éloigne du centre vertical, plus on déforme
        // On normalise relativeY par une valeur arbitraire (ex: 1000px)
        cx += (relativeY / 1000.0) * skewX;
        cz += (relativeY / 1000.0) * skewZ;

        let rx = cos(geoAngle);
        let rz = sin(geoAngle);
        
        let twistAngle = angle * twist;
        
        let halfW = stripWidth / 2;
        let cosT = cos(twistAngle);
        let sinT = sin(twistAngle);
        let ox = -sinT * rx * halfW;
        let oy = cosT * halfW;
        let oz = -sinT * rz * halfW;

        let helixFactor = sqrt(radius*radius + density*density); 
        let arcLength = angle * helixFactor;
        
        let u = arcLength / worldTextureUnitLength;
        u = -u; 

        vertex(cx - ox, cy - oy, cz - oz, u, 0);
        vertex(cx + ox, cy + oy, cz + oz, u, 1);
      }
      endShape();

      // 2. FACE INTÉRIEURE
      beginShape(TRIANGLE_STRIP);
      for (let angle = startAngle; angle < endAngle; angle += angleStep) {
        let geoAngle = angle + anglePhase;
        let shapeMod = getShapeRadiusModifier(shapeMode, geoAngle);
        let currentRadius = (radius * shapeMod) + sin(geoAngle * waveFreq + frameCount * 0.02) * waveAmp;
        let cy = (angle * density) + scrollY;
        let relativeY = cy;
        let taperFactor = 1.0 + (relativeY / 600.0) * taper;
        if (taperFactor < 0) taperFactor = 0;
        currentRadius *= taperFactor;
        currentRadius -= 0.5; 

        let cx = cos(geoAngle) * currentRadius;
        let cz = sin(geoAngle) * currentRadius;
        
        // SKEW (aussi pour face interne)
        cx += (relativeY / 1000.0) * skewX;
        cz += (relativeY / 1000.0) * skewZ;

        let rx = cos(geoAngle);
        let rz = sin(geoAngle);
        let twistAngle = angle * twist;
        let halfW = stripWidth / 2;
        let cosT = cos(twistAngle);
        let sinT = sin(twistAngle);
        let ox = -sinT * rx * halfW;
        let oy = cosT * halfW;
        let oz = -sinT * rz * halfW;
        let helixFactor = sqrt(radius*radius + density*density);
        let arcLength = angle * helixFactor;
        let u = arcLength / worldTextureUnitLength;
        
        vertex(cx + ox, cy + oy, cz + oz, u, 1);
        vertex(cx - ox, cy - oy, cz - oz, u, 0);
      }
      endShape();
    }
}


function draw() {
  let bgCol = bgColorPicker.value();
  background(bgCol);
  
  // Orbit Control (Souris)
  if (!isMouseOverUI) {
    orbitControl();
  }

  // Récupération des valeurs courantes
  let radius = parseInt(radiusSlider.value());
  let speed = parseFloat(speedSlider.value());
  let rotSpeed = parseFloat(rotationSlider.value());
  let density = parseInt(densitySlider.value());
  let stripWidth = parseInt(stripWidthSlider.value());
  
  let twist = parseFloat(twistSlider.value());
  let waveAmp = parseFloat(waveAmpSlider.value());
  let waveFreq = parseFloat(waveFreqSlider.value());
  
  let zoom = parseInt(zoomSlider.value());
  let taper = parseFloat(taperSlider.value());
  let helixCount = parseInt(helixCountSlider.value());
  
  let shapeMode = shapeSelect.value();
  
  // INSTANCING VALUES
  let instanceCount = parseInt(instanceCountSlider.value());
  let spreadX = parseInt(spreadXSlider.value());
  let spreadY = parseInt(spreadYSlider.value());
  let spreadZ = parseInt(spreadZSlider.value());

  // Audio Reactive Logic
  if (audioActive) {
    let vol = mic.getLevel();
    let sens = parseFloat(audioSensSlider.value());
    radius += vol * sens * 100; 
    waveAmp += vol * sens * 200; 
  }

  // Mise à jour scroll
  scrollY += speed;
  
  // Configuration de la caméra
  translate(0, -200, zoom); 
  rotateY(frameCount * rotSpeed);

  // Application de la texture
  texture(pg);
  textureMode(NORMAL); 

  // ROUTAGE SELON LA FORME CHOISIE
  let closedShapes = ['TORUS', 'SPHERE', 'LISSAJOUS'];
  let isClosed = closedShapes.includes(shapeMode);
  
  // BOUCLE D'INSTANCIATION
  for (let i = 0; i < instanceCount; i++) {
      push();
      // Calcul de l'offset pour centrer le groupe
      let offsetMultiplier = i - (instanceCount - 1) / 2.0;
      
      let tx = offsetMultiplier * spreadX;
      let ty = offsetMultiplier * spreadY;
      let tz = offsetMultiplier * spreadZ;
      
      translate(tx, ty, tz);
      
      if (isClosed) {
          drawClosedLoop(shapeMode, radius, stripWidth, twist, waveAmp, waveFreq);
      } else {
          drawInfiniteHelix(shapeMode, radius, stripWidth, twist, waveAmp, waveFreq, taper, helixCount, density);
      }
      pop();
  }
}
