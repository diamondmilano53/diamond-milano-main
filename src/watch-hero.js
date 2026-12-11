function gradePhotograph(canvas, curves) {
  const ctx = canvas.getContext('2d');
  const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < frame.data.length; i += 4) {
    frame.data[i] = curves[0][frame.data[i]];
    frame.data[i+1] = curves[1][frame.data[i+1]];
    frame.data[i+2] = curves[2][frame.data[i+2]];
  }
  ctx.putImageData(frame, 0, 0);
}

function warpBezelPhotograph(image, inverse, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const gl = canvas.getContext('webgl', {preserveDrawingBuffer:true, alpha:true});
  if (!gl) throw new Error('WebGL is required for photographic bezel registration.');
  const program = gl.createProgram();
  function shader(type, source) {
    const compiled = gl.createShader(type);
    gl.shaderSource(compiled, source);
    gl.compileShader(compiled);
    if (!gl.getShaderParameter(compiled, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(compiled));
    gl.attachShader(program, compiled);
  }
  shader(gl.VERTEX_SHADER, `
    attribute vec2 position;
    varying vec2 uv;
    void main() { uv=vec2((position.x+1.0)*0.5,(1.0-position.y)*0.5); gl_Position=vec4(position,0.0,1.0); }
  `);
  shader(gl.FRAGMENT_SHADER, `
    precision highp float;
    varying vec2 uv;
    uniform mat3 registration;
    uniform vec2 outputSize;
    uniform vec2 sourceSize;
    uniform sampler2D photo;
    void main() {
      vec3 source=registration*vec3(uv*outputSize,1.0);
      gl_FragColor=texture2D(photo,source.xy/source.z/sourceSize);
    }
  `);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.uniformMatrix3fv(gl.getUniformLocation(program, 'registration'), false, inverse);
  gl.uniform2f(gl.getUniformLocation(program, 'outputSize'), width, height);
  gl.uniform2f(gl.getUniformLocation(program, 'sourceSize'), image.naturalWidth, image.naturalHeight);
  gl.viewport(0, 0, width, height);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  const result = document.createElement('canvas');
  result.width = width; result.height = height;
  result.getContext('2d').drawImage(canvas, 0, 0);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return result;
}

function extractDialBackground(canvas, model, curves) {
  const crops = {
    juste: [.485,.458,.58,.385],
    timeme: [.482,.425,.66,.435],
    forma: [.45,.497,.62,.48],
    rettangolo: [.55,.50,.56,.37],
    fleur: [.474,.407,.80,.38]
  };
  const [x,y,w,h] = crops[model.id];
  const out = document.createElement('canvas');
  out.width = Math.round(canvas.width*w);
  out.height = Math.round(canvas.height*h);
  out.getContext('2d').drawImage(canvas,(x-w/2)*canvas.width,(y-h/2)*canvas.height,
    out.width,out.height,0,0,out.width,out.height);
  gradePhotograph(out, curves);
  return out.toDataURL('image/webp',.95);
}

function showDialBackdrop(src, tone, name) {
  const hero = document.getElementById('hero');
  if (hero.dataset.backgroundKey === src) return;
  hero.dataset.backgroundKey = src;
  document.documentElement.style.setProperty('--hero-tone', tone);
  const images = [...document.querySelectorAll('.dial-backdrop')];
  const current = images.find(image => image.classList.contains('visible'));
  const next = images.find(image => image !== current);
  next.src = src;
  next.dataset.watch = name;
  next.classList.add('visible');
  current?.classList.remove('visible');
}

'use strict';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const unit = value => clamp(value, 0, 1);

class WatchRenderer {
  constructor({art, current, incoming, incomingBand}) {
    this.art = art;
    this.current = current;
    this.incoming = incoming;
    this.incomingBand = incomingBand;
    this.renders = new Map();
  }

  // Every variant starts from one registered product photo. Recolour the dial
  // and bracelet independently, then composite a strap asset where available.
  async load(model, image) {
    const width = image.naturalWidth;
    const height = image.naturalHeight;
    const base = this.canvas(width, height);
    const painter = base.getContext('2d', { willReadFrequently: true });
    painter.drawImage(image, 0, 0);
    const pixels = painter.getImageData(0, 0, width, height);

    let leather;
    if (model.leather) {
      leather = new Image();
      leather.src = model.leather.image;
      try { await leather.decode(); } catch { leather = null; }
    }
    return { model, base, pixels, leather };
  }

  use(source) {
    this.source = source;
    this.renders.clear();
    this.renders.set(0, source.base);
    const { model, pixels } = source;
    for (const canvas of [this.current, this.incoming, this.incomingBand]) {
      canvas.width = pixels.width;
      canvas.height = pixels.height;
    }
    this.art.style.setProperty('--image-ratio', pixels.width + ' / ' + pixels.height);
    this.art.style.setProperty('--watch-ratio', String(pixels.width / pixels.height));
    // Move the enlarged dial to the centre of the viewing area, including for
    // designs whose dial sits off-centre in the full product photo.
    const offsetX = (.5 - model.dial.x) * 100;
    const offsetY = (.5 - model.dial.y) * 100;
    this.art.style.setProperty('--zoom-x', offsetX + '%');
    this.art.style.setProperty('--zoom-y', offsetY + '%');
    this.art.style.setProperty('--dial-origin', model.dial.x * 100 + '% ' + model.dial.y * 100 + '%');
    this.art.style.setProperty('--close-scale', model.zoom);
  }

  canvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  variant(index) {
    if (this.renders.has(index)) return this.renders.get(index);
    const { model, leather, pixels } = this.source;
    const variant = model.variants[index];
    const { width, height } = pixels;
    const canvas = this.canvas(width, height);
    const painter = canvas.getContext('2d');
    const frame = painter.createImageData(width, height);
    frame.data.set(pixels.data);
    if (model.id === 'timeme') return this.composeBezel(index);
    this.paintDial(frame, model.dial, variant.tone);
    if (variant.bandStyle === 'leather') {
      if (leather) {
        painter.putImageData(frame, 0, 0);
        this.replaceStrap(painter, frame, model, leather);
        this.renders.set(index, canvas);
        return canvas;
      }
      this.paintBracelet(frame, model.band, 'navy');
    } else if (variant.bandStyle) {
      this.paintBracelet(frame, model.band, variant.bandStyle);
    }
    painter.putImageData(frame, 0, 0);
    this.renders.set(index, canvas);
    return canvas;
  }

  composeBezel(index) {
    const canvas = this.canvas(this.source.base.width, this.source.base.height);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(this.source.base, 0, 0);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(412, 554, 343, 350, 0, 0, 2*Math.PI);
    ctx.ellipse(415, 552, 276, 276, 0, 0, 2*Math.PI, true);
    ctx.clip('evenodd');
    ctx.drawImage(this.source.bezels[index], 0, 0);
    ctx.restore();
    this.renders.set(index, canvas);
    return canvas;
  }

  paintDial(frame, dial, tone) {
    if (!tone) return;
    const {width, height, data} = frame;
    const tint = [1, 3, 5].map(i => Number.parseInt(tone.slice(i, i + 2), 16));
    const left = Math.floor((dial.x - dial.rx) * width);
    const right = Math.ceil((dial.x + dial.rx) * width);
    const top = Math.floor((dial.y - dial.ry) * height);
    const bottom = Math.ceil((dial.y + dial.ry) * height);
    const warm = dial.source === 'warm';
    for (let y = top; y < bottom; y++) {
      const relY = Math.pow(Math.abs((y / height - dial.y) / dial.ry), dial.shape);
      for (let x = left; x < right; x++) {
        const edge = relY + Math.pow(Math.abs((x / width - dial.x) / dial.rx), dial.shape);
        if (edge >= 1) continue;
        const i = (y * width + x) * 4;
        if (data[i + 3] === 0) continue;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const light = r * .24 + g * .64 + b * .12;
        const chroma = r - b;
        // Protect white lettering and silver markers on blue, and blue hands
        // and gold markers on the warm dials.
        const use = warm
          ? unit((chroma - 17) / 26) * unit((light - 72) / 82) * unit((.208 - chroma / Math.max(1, r + g + b)) / .065)
          : unit((Math.min(b - r, g - r + 12) - 8) / 29);
        const mix = use * unit((1 - edge) * 19);
        if (mix === 0) continue;
        const shade = warm ? (light - 207) * 1.12 : (light - 51) * 1.08;
        data[i] = r + (clamp(tint[0] + shade, 0, 255) - r) * mix;
        data[i + 1] = g + (clamp(tint[1] + shade, 0, 255) - g) * mix;
        data[i + 2] = b + (clamp(tint[2] + shade, 0, 255) - b) * mix;
      }
    }
  }

  paintBracelet(frame, band, finish) {
    const { width, height, data } = frame;
    const top = Math.round(band.top * height);
    const bottom = Math.round(band.bottom * height);
    for (let y = 0; y < height; y++) {
      if (y >= top && y <= bottom) continue;
      for (let x = 0; x < width; x++) {
        const fraction = x / width;
        if (finish === 'goldCentre' && (fraction < .414 || fraction > .56)) continue;
        if (finish === 'silverEdge' && fraction > .443 && fraction < .55) continue;
        const i = (y * width + x) * 4;
        if (data[i + 3] === 0) continue;
        const luma = data[i] * .24 + data[i + 1] * .64 + data[i + 2] * .12;
        if (finish === 'goldCentre') {
          const tint = Math.sin(luma / 255 * Math.PI);
          data[i] = luma + tint * 42;
          data[i + 1] = luma + tint * 13;
          data[i + 2] = luma - tint * 31;
        } else if (finish === 'navy') {
          data[i] = luma * .31 + 15;
          data[i + 1] = luma * .4 + 20;
          data[i + 2] = luma * .49 + 24;
        } else {
          data[i] = luma * .97;
          data[i + 1] = luma;
          data[i + 2] = luma * 1.015;
        }
      }
    }
  }

  replaceStrap(painter, frame, model, leather) {
    const { width, height } = frame;
    const { top, bottom } = model.band;
    const altWidth = leather.naturalWidth;
    const altHeight = leather.naturalHeight;
    model.leather.parts.forEach(([sx, sy, sw, sh, dx, dw], index) => {
      const destinationY = index === 0 ? 0 : Math.round(bottom * height);
      const destinationHeight = index === 0 ? Math.round(top * height) : height - destinationY;
      painter.clearRect(0, destinationY, width, destinationHeight);
      painter.drawImage(leather, sx * altWidth, sy * altHeight, sw * altWidth, sh * altHeight,
        dx * width, destinationY, dw * width, destinationHeight);
    });
  }

  draw(canvas, index) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(this.variant(index), 0, 0);
  }

  show(index) {
    this.draw(this.current, index);
    this.current.style.maskImage = '';
    this.incoming.style.visibility = 'hidden';
    this.incomingBand.style.visibility = 'hidden';
    this.changesBand = false;
  }

  prepare(from, to, direction) {
    this.bezelTarget = to;
    this.draw(this.incoming, to);
    const { model } = this.source;
    this.changesBand = model.variants[from].bandStyle !== model.variants[to].bandStyle;
    if (this.changesBand) {
      this.draw(this.incomingBand, to);
      this.incomingBand.style.visibility = 'visible';
    } else {
      this.current.style.maskImage = '';
      this.incomingBand.style.visibility = 'hidden';
    }
    this.progress(0, direction);
    this.incoming.style.visibility = 'visible';
  }

  progress(progress, direction) {
    const { dial, band, id } = this.source.model;
    if (id === 'timeme') {
      const ctx = this.incoming.getContext('2d');
      this.incoming.style.clipPath = 'none';
      ctx.clearRect(0, 0, this.incoming.width, this.incoming.height);
      if (progress === 0) return;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(412,554);
      const start = -Math.PI/2;
      const end = start + direction*progress*2*Math.PI;
      ctx.arc(412,554,365,start,end,direction<0);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(this.variant(this.bezelTarget),0,0);
      ctx.restore();
      return;
    }
    const left = (dial.x + dial.rx - 2 * dial.rx * progress) * 100;
    const right = (1 - dial.x + dial.rx - 2 * dial.rx * progress) * 100;
    const top = (dial.y - dial.ry) * 100;
    const bottom = (1 - dial.y - dial.ry) * 100;
    const rightEdge = (1 - dial.x - dial.rx) * 100;
    const leftEdge = (dial.x - dial.rx) * 100;
    const insets = direction > 0 ? [top, rightEdge, bottom, left] : [top, right, bottom, leftEdge];
    this.incoming.style.clipPath = 'inset(' + insets.map(value => value + '%').join(' ') + ')';
    if (this.changesBand && band) {
      const upper = band.top * 100 + '%';
      const lower = band.bottom * 100 + '%';
      const mask = (strap, caseOpacity) => 'linear-gradient(to bottom, #000' + strap + ' 0 ' + upper +
        ', #000' + caseOpacity + ' ' + upper + ' ' + lower + ', #000' + strap + ' ' + lower + ')';
      const alpha = opacity => Math.round(opacity * 15).toString(16);
      this.current.style.maskImage = mask(alpha(1 - progress), 'f');
      this.incomingBand.style.maskImage = mask(alpha(progress), '0');
    }
  }

  clear() {
    for (const canvas of [this.current, this.incoming, this.incomingBand]) {
      canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    }
    this.current.style.maskImage = '';
    this.incoming.style.visibility = 'hidden';
    this.incomingBand.style.visibility = 'hidden';
  }
}



function buildWatchViews(data, products) {
  // Dial centres keep the close-up aligned to each original photograph.
  const closeUps = {
    timeme: {x: .475, y: .414, zoom: 2.04},
    forma: {x: .45, y: .497, zoom: 1.94},
    rettangolo: {x: .556, y: .502, zoom: 2.19},
    fleur: {x: .474, y: .407, zoom: 1.85}
  };
  return new Map(products.map(product => {
    if (product.id === 'timeme') {
      return [product.id, {
        id: product.id, name: product.name, image: data.timeme,
        dial: {x:.482,y:.425,rx:.32,ry:.21}, zoom:2.04,
        variants: data.photographic.gmtVariants
      }];
    }
    if (product.id === 'juste') {
      return [product.id, {...data.justeModel, name: product.name}];
    }
    const {x, y, zoom} = closeUps[product.id];
    return [product.id, {
      id: product.id,
      name: product.name,
      image: data[product.id],
      dial: {x, y},
      zoom,
      variants: [{dial: product.finish}]
    }];
  }));
}

function applyPhotographedDial(source, photo, renderer){
  const shell = source.base, layer = renderer.canvas(shell.width,shell.height);
  const ctx = layer.getContext('2d'), cx = 334.5, cy = 473.5, rx = 180, ry = 179;
  const bounds = {x:158, y:342, w:425, h:412};
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(photo,bounds.x,bounds.y,bounds.w,bounds.h,cx-rx,cy-ry,2*rx,2*ry);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.translate(cx,cy); ctx.scale(rx,ry);
  const edge = ctx.createRadialGradient(0,0,.985,0,0,1);
  edge.addColorStop(0,'#000'); edge.addColorStop(1,'transparent');
  ctx.fillStyle = edge; ctx.fillRect(-1,-1,2,2);
  const painter = shell.getContext('2d');
  painter.drawImage(layer,0,0);
  source.pixels = painter.getImageData(0,0,shell.width,shell.height);
}


function createWatchHero(models) {
  const byId = id => document.getElementById(id);
  const stage = byId('juste-stage');
  const options = byId('juste-options');
  const swatches = byId('juste-swatches');
  const finish = byId('hero-finish');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new WatchRenderer({
    art: byId('juste-art'),
    current: byId('juste-current'),
    incoming: byId('juste-incoming'),
    incomingBand: byId('juste-band')
  });
  const sources = new Map();
  const selections = new Map();
  let model, loaded;
  let language = 0;
  let selected = 0;
  let ready = false;
  let gesture = null;
  let animation = null;

  const strings = {
    bezelColour: ['Bezel colour', 'لون الإطار'],
    concept: ['Illustrative colour preview', 'معاينة توضيحية للون'],
    dial: ['Dial colour', 'لون الميناء'],
    instructions: ['Swipe or use arrow keys to change the dial.', 'اسحب أو استخدم أسهم لوحة المفاتيح لتغيير لون الميناء.']
  };
  const t = key => strings[key][language];
  const label = pair => pair[language];
  const logical = direction => language ? -direction : direction;
  const hasDialChoices = () => model.variants.length > 1;
  const loop = index => (index + model.variants.length) % model.variants.length;

  function update() {
    const dial = label(model.variants[selected].dial);
    finish.textContent = dial;
    stage.setAttribute('aria-label', hasDialChoices() ? model.name + '. ' + t('instructions') : model.name);
    byId('juste-current').setAttribute('aria-label', model.name + ' · ' + dial);
    options.setAttribute('aria-label', t(model.id === 'timeme' ? 'bezelColour' : 'dial'));
    byId('juste-note').textContent = model.id === 'juste' && selected ? t('concept') : '';
    [...swatches.children].forEach((button, index) => {
      button.textContent = label(model.variants[index].dial);
      button.setAttribute('aria-pressed', String(index === selected));
      button.disabled = !ready;
    });
    stage.dataset.finish = String(selected);
    if (ready) {
      document.dispatchEvent(new CustomEvent('watch-variant', {detail:{id:model.id,index:selected}}));
    }
  }

  const backgrounds = new Map();
  function background(index) {
    const key = model.id + ':' + (model.id === 'juste' ? index : 0);
    if (!backgrounds.has(key)) {
      const native = renderer.source.nativeBackground;
      const photographed = model.id !== 'juste' || index === 0;
      const image = native && photographed
        ? native.toDataURL('image/webp',.98)
        : extractDialBackground(renderer.variant(index), model, data.photographic.grades[model.id]);
      backgrounds.set(key, image);
    }
    let tone = data.photographic.themes[model.id];
    if (model.id === 'juste' && index > 0) {
      const colour = model.variants[index].tone;
      tone = '#' + [1,3,5].map(start => Math.round(parseInt(colour.slice(start,start+2),16)*.38+3).toString(16).padStart(2,'0')).join('');
    }
    showDialBackdrop(backgrounds.get(key), tone, model.id);
  }

  function settle(index) {
    animation = null;
    renderer.show(index);
    const changed = selected !== index;
    selected = index;
    background(index);
    selections.set(model.id, selected);
    try { sessionStorage.setItem('dm-variant-'+model.id, String(selected)); } catch {}
    update();
    if (changed) byId('announce').textContent = model.name + ' · ' + label(model.variants[index].dial);
  }

  function buildSwatches() {
    swatches.replaceChildren(...model.variants.map((variant, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.style.setProperty('--chip', variant.chip);
      button.addEventListener('click', () => select(index));
      return button;
    }));
  }

  function animate(index, direction, from, until) {
    const target = until === 1 ? index : selected;
    if (motion.matches) {
      settle(target);
      return;
    }
    const state = {target, start: performance.now()};
    animation = state;
    const duration = Math.max(105, 320 * Math.abs(until - from));
    function frame(now) {
      if (animation !== state) return;
      const time = unit((now - state.start) / duration);
      renderer.progress(from + (until - from) * (1 - Math.pow(1 - time, 3)), direction);
      if (time === 1) settle(target);
      else requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function select(index) {
    if (!ready || !hasDialChoices() || gesture) return;
    if (animation) settle(animation.target);
    if (selected === index) return;
    const direction = logical(index > selected ? 1 : -1);
    renderer.prepare(selected, index, direction);
    background(index);
    animate(index, direction, 0, 1);
  }

  stage.addEventListener('pointerdown', event => {
    if (!ready || !hasDialChoices() || animation || gesture || event.button !== 0 || event.target.closest('button')) return;
    gesture = {id: event.pointerId, x: event.clientX, y: event.clientY, direction: 0, progress: 0};
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove', event => {
    if (!gesture || gesture.id !== event.pointerId) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    if (!gesture.direction && (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy) * 1.2)) return;
    const direction = dx < 0 ? 1 : -1;
    if (direction !== gesture.direction) {
      gesture.direction = direction;
      gesture.target = loop(selected + logical(direction));
      renderer.prepare(selected, gesture.target, direction);
      stage.classList.add('dragging');
    }
    gesture.progress = unit(Math.abs(dx) / Math.max(116, stage.clientWidth * .34));
    renderer.progress(gesture.progress, direction);
  });
  function endGesture(event) {
    if (!gesture || gesture.id !== event.pointerId) return;
    const swipe = gesture;
    gesture = null;
    stage.classList.remove('dragging');
    if (!swipe.direction) return;
    const commit = event.type === 'pointerup' && Math.abs(event.clientX - swipe.x) >= 34;
    animate(swipe.target, swipe.direction, swipe.progress, commit ? 1 : 0);
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(type, endGesture);
  stage.addEventListener('keydown', event => {
    if (!hasDialChoices() || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    const start = animation ? animation.target : selected;
    select(loop(start + logical(event.key === 'ArrowRight' ? 1 : -1)));
  });


  async function loadSource(watch) {
    const image = new Image();
    image.src = watch.image;
    await image.decode();
    const source = await renderer.load(watch, image);
    if (watch.photo) {
      const photo = new Image();
      photo.src = watch.photo;
      await photo.decode();
      applyPhotographedDial(source, photo, renderer);
      window.dispatchEvent(new CustomEvent('juste-ready', {
        detail: source.base.toDataURL('image/webp', .98)
      }));
    }
    if (watch.id === 'fleur') {
      const ctx = source.base.getContext('2d');
      const frame = ctx.getImageData(0,0,source.base.width,source.base.height);
      const row = Math.round(source.base.height*.66);
      for (let y=row;y<source.base.height;y++) {
        for (let x=0;x<source.base.width;x++) {
          const pixel=(y*source.base.width+x)*4;
          for (let channel=0;channel<3;channel++) frame.data[pixel+channel]=data.photographic.pinkStrap[channel][frame.data[pixel+channel]];
        }
      }
      ctx.putImageData(frame,0,0);
      source.pixels=frame;
      window.dispatchEvent(new CustomEvent('photo-ready',{detail:{id:'fleur',src:source.base.toDataURL('image/webp',.98)}}));
    }
    if (watch.id === 'timeme') {
      source.bezels = await Promise.all(watch.variants.map(async variant => {
        const photo = new Image();photo.src=variant.photo;await photo.decode();
        return warpBezelPhotograph(photo,variant.inverse,source.base.width,source.base.height);
      }));
    }
    const native = data.photographic.nativeDials[watch.id];
    if (native) {
      const original = new Image();
      original.src = native.photo;
      await original.decode();
      source.nativeBackground = warpBezelPhotograph(original,native.inverse,native.width,native.height);
      gradePhotograph(source.nativeBackground,data.photographic.grades[watch.id]);
    }
    return source;
  }

  function show(product, arabic, preferredIndex) {
    const next = models.get(product.id);
    language = Number(arabic);
    if (next === model) {
      if (Number.isInteger(preferredIndex) && preferredIndex >= 0 && preferredIndex < model.variants.length && preferredIndex !== selected && ready) select(preferredIndex);
      else update();
      return;
    }
    if (animation) selections.set(model.id, animation.target);
    animation = null;
    gesture = null;
    stage.classList.remove('dragging');
    model = next;
    let remembered = 0;
    try { remembered = Number(sessionStorage.getItem('dm-variant-'+model.id)); } catch {}
    selected = preferredIndex ?? selections.get(model.id) ?? remembered;
    if (!Number.isInteger(selected) || selected < 0 || selected >= model.variants.length) selected = 0;
    ready = false;
    renderer.clear();
    stage.dataset.ready = 'false';
    stage.hidden = false;
    const interactiveDial = hasDialChoices();
    options.hidden = !interactiveDial;
    stage.tabIndex = interactiveDial ? 0 : -1;
    stage.parentElement.classList.toggle('is-juste', interactiveDial);
    stage.parentElement.classList.toggle('bezeled', model.id === 'timeme');
    if (interactiveDial) buildSwatches();
    else swatches.replaceChildren();
    update();

    if (!sources.has(next.id)) sources.set(next.id, loadSource(next));
    const pending = sources.get(next.id);
    loaded = pending.then(source => {
      if (model !== next || sources.get(next.id) !== pending) return;
      renderer.use(source);
      renderer.show(selected);
      ready = true;
      stage.dataset.ready = 'true';
      background(selected);
      update();
    }).catch(error => {
      if (sources.get(next.id) === pending) sources.delete(next.id);
      if (model !== next) return;
      stage.hidden = true;
      options.hidden = true;
      console.error('Unable to load dial artwork.', error);
    });
  }

  sources.set('fleur', loadSource(models.get('fleur')));
  const portraits = new Map();
  return {
    show,
    selection() {
      const key=model.id+':'+selected;
      if (ready && !portraits.has(key)) portraits.set(key,renderer.variant(selected).toDataURL('image/webp',.96));
      return {index:selected,finish:model.variants[selected].dial,image:ready?portraits.get(key):model.image};
    },
    async portrait(productId, index) {
      const key = productId+':'+index;
      if (portraits.has(key)) return portraits.get(key);
      const watch = models.get(productId);
      if (!sources.has(productId)) sources.set(productId, loadSource(watch));
      const source = await sources.get(productId);
      const preview = new WatchRenderer({
        art:document.createElement('div'),current:document.createElement('canvas'),
        incoming:document.createElement('canvas'),incomingBand:document.createElement('canvas')
      });
      preview.use(source);
      const image = preview.variant(index).toDataURL('image/webp',.96);
      portraits.set(key,image);
      return image;
    },
    get loaded() { return loaded; }
  };
}
