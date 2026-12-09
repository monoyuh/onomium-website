(function () {
  var pool = document.getElementById('pool');
  var dvd = document.getElementById('dvd');
  if (!pool || !window.Matter) return;

  var M = window.Matter;
  var Engine = M.Engine, Render = M.Render, Runner = M.Runner, Bodies = M.Bodies,
      Body = M.Body, Composite = M.Composite, Mouse = M.Mouse,
      MouseConstraint = M.MouseConstraint, Events = M.Events;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var TW = 480, TH = 240;          // blahaj.png native size
  var MAX_SHARKS = 58;
  var sharks = [], balls = [], walls = [];

  function rand(a, b) { return a + Math.random() * (b - a); }

  var w = pool.clientWidth, h = pool.clientHeight;

  var engine = Engine.create({ gravity: { x: 0, y: 1 } });
  var world = engine.world;

  var render = Render.create({
    element: pool,
    engine: engine,
    options: {
      width: w, height: h, pixelRatio: 1,
      background: 'transparent',
      wireframes: false,
      showSleeping: false
    }
  });
  var canvas = render.canvas;

  var mouse = Mouse.create(canvas);
  var mouseConstraint = MouseConstraint.create(engine, {
    mouse: mouse,
    constraint: { stiffness: 0.2, damping: 0.12, render: { visible: false } }
  });
  Composite.add(world, mouseConstraint);

  Events.on(mouseConstraint, 'startdrag', function () { pool.classList.add('dragging'); });
  Events.on(mouseConstraint, 'enddrag', function () { pool.classList.remove('dragging'); });

  function wallOpt() {
    return { isStatic: true, friction: 0.6, restitution: 0.35, render: { visible: false } };
  }

  function buildWalls() {
    for (var i = 0; i < walls.length; i++) Composite.remove(world, walls[i]);
    walls = [
      Bodies.rectangle(w / 2, h + 50, w + 400, 100, wallOpt()),   // floor
      Bodies.rectangle(-40, h / 2, 80, h * 4, wallOpt()),         // left
      Bodies.rectangle(w + 40, h / 2, 80, h * 4, wallOpt()),      // right
      Bodies.rectangle(w / 2, -320, w + 400, 80, wallOpt())       // high ceiling
    ];
    Composite.add(world, walls);
  }

  function addShark(x, y, sw) {
    sw = sw || rand(74, 150);
    var sh = sw * 0.5;
    var b = Bodies.rectangle(x, y, sw, sh, {
      chamfer: { radius: Math.min(16, sh * 0.28) },
      restitution: 0.32, friction: 0.55, frictionStatic: 0.7,
      frictionAir: 0.0065, density: 0.0012,
      render: { sprite: { texture: 'blahaj.png', xScale: sw / TW, yScale: sh / TH, xOffset: 0.5, yOffset: 0.5 } }
    });
    Body.setAngle(b, rand(-0.6, 0.6));
    Body.setVelocity(b, { x: rand(-1.3, 1.3), y: rand(0, 2.2) });
    Body.setAngularVelocity(b, rand(-0.06, 0.06));
    Composite.add(world, b);
    sharks.push(b);
    return b;
  }

  function addBall(x, y, r) {
    r = r || rand(24, 40);
    var d = r * 2;
    var b = Bodies.circle(x, y, r, {
      restitution: 0.92, friction: 0.015, frictionAir: 0.0015, density: 0.001,
      render: { sprite: { texture: 'blahaj.png', xScale: d / TW, yScale: r / TH, xOffset: 0.5, yOffset: 0.5 } }
    });
    Body.setVelocity(b, { x: rand(-4, 4), y: rand(-2, 3) });
    Body.setAngularVelocity(b, rand(-0.25, 0.25));
    Composite.add(world, b);
    balls.push(b);
    return b;
  }

  function fit() {
    w = pool.clientWidth;
    h = pool.clientHeight;
    if (w === 0 || h === 0) return;
    canvas.width = w;
    canvas.height = h;
    render.options.width = w;
    render.options.height = h;
    if (!render.bounds) render.bounds = { min: { x: 0, y: 0 }, max: { x: w, y: h } };
    render.bounds.min.x = 0;
    render.bounds.min.y = 0;
    render.bounds.max.x = w;
    render.bounds.max.y = h;
    buildWalls();
  }

  function seed() {
    var ns = reduce ? 14 : 32;
    for (var i = 0; i < ns; i++) addShark(rand(40, w - 40), rand(-h * 1.4, -40), rand(72, 150));
    var nb = reduce ? 4 : 11;
    for (var j = 0; j < nb; j++) addBall(rand(40, w - 40), rand(-h, -40), rand(24, 40));
  }

  var rainTimer = null;
  function tickRain() {
    if (sharks.length >= MAX_SHARKS) {
      var old = sharks.shift();
      if (old) Composite.remove(world, old);
    }
    addShark(rand(30, w - 30), -70, rand(70, 150));
  }
  function startRain() {
    if (reduce || rainTimer) return;
    rainTimer = setInterval(tickRain, 780);
  }
  function stopRain() { if (rainTimer) { clearInterval(rainTimer); rainTimer = null; } }

  function dvdLoop() {
    if (!dvd) return;
    var x = rand(40, Math.max(60, w - 180));
    var y = rand(40, Math.max(60, h - 140));
    var dx = reduce ? 0 : 1.95, dy = reduce ? 0 : 1.4, hue = 0;
    dvd.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    function step() {
      var iw = dvd.offsetWidth || 118, ih = dvd.offsetHeight || 59;
      if (!reduce) {
        x += dx; y += dy;
        if (x <= 0) { x = 0; dx = Math.abs(dx); hue = (hue + 53) % 360; }
        else if (x + iw >= w) { x = w - iw; dx = -Math.abs(dx); hue = (hue + 53) % 360; }
        if (y <= 0) { y = 0; dy = Math.abs(dy); hue = (hue + 53) % 360; }
        else if (y + ih >= h) { y = h - ih; dy = -Math.abs(dy); hue = (hue + 53) % 360; }
        dvd.style.transform = 'translate(' + x + 'px,' + y + 'px)';
        dvd.style.filter = 'hue-rotate(' + hue + 'deg)';
      }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  canvas.addEventListener('dblclick', function (e) {
    var rect = canvas.getBoundingClientRect();
    addShark(e.clientX - rect.left, e.clientY - rect.top, rand(84, 144));
  });

  Render.run(render);
  var runner = Runner.create();
  Runner.run(runner, engine);

  fit();
  seed();
  startRain();
  dvdLoop();

  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function () { fit(); });
    ro.observe(pool);
  } else {
    window.addEventListener('resize', fit);
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopRain(); else startRain();
  });
})();
