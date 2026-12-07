/* Before / after RL viewer (the card #rollouts on index.html).
   Benchmark tabs -> task tabs -> object thumbnails -> the two rollouts side by side, base policy left, after RL right.
   The longest visible clip plays natively and is the clock; the others follow it, so both rollouts start from the same frame
   and stay in step; each clip stops on its last frame when its episode ends, then the pair starts again.

   ADDING VIDEOS. A scene is a folder under resources/videos/ holding, for every camera `c` of its benchmark:
       base_<c>.mp4   rl_<c>.mp4   <c>.jpg (first frame)      and one   thumb.jpg (square, about 192 px)
   then list it in the task's `scenes` below: { obj: 'Can', dir: 'robocasa/cts_s196e10' }. Durations are read from the files.
   A task with no scenes shows placeholders. Encode: H.264, yuv420p, -movflags +faststart, no audio, ~1 MB per clip. */
(function () {
    var V = 'resources/videos/';
    var BENCH = [
        { id: 'robocasa', name: 'RoboCasa', speedup: 1, speed: 2, cams: [['left', 'Left'], ['right', 'Right'], ['wrist', 'Wrist']], aspect: '1 / 1',
          labels: ['Base policy', 'After RL'],
          note: 'Cosmos Policy on RoboCasa test scenes not seen in training. Both rollouts start from the same state; a rollout stops when the task is solved or the time limit is reached.',
          tasks: [
            { name: 'Counter → Microwave', note: 'The policy after RL in this task: an adapter trained on the two microwave tasks.', scenes: [
                { obj: 'Steak',   dir: 'robocasa/s01' }, { obj: 'Hot dog', dir: 'robocasa/s02' },
                { obj: 'Hot dog', dir: 'robocasa/s03' }, { obj: 'Steak',   dir: 'robocasa/s04' } ] },
            { name: 'Microwave → Counter', note: 'The policy after RL in this task: an adapter trained on the two microwave tasks.', scenes: [
                { obj: 'Hot dog', dir: 'robocasa/s05' }, { obj: 'Hot dog', dir: 'robocasa/s06' },
                { obj: 'Squash',  dir: 'robocasa/s07' }, { obj: 'Steak',   dir: 'robocasa/s08' },
                { obj: 'Steak',   dir: 'robocasa/s09' } ] },
            { name: 'Counter → Sink', note: 'The policy after RL: one adapter trained on all 24 RoboCasa tasks.', scenes: [
                { obj: 'Can',      dir: 'robocasa/cts_s196e10' }, { obj: 'Broccoli', dir: 'robocasa/cts_s196e11' },
                { obj: 'Cucumber', dir: 'robocasa/cts_s196e36' },
                { obj: 'Bar soap', dir: 'robocasa/cts_s195e24' } ] },
            { name: 'Sink → Counter', note: 'The policy after RL: one adapter trained on all 24 RoboCasa tasks.', scenes: [
                { obj: 'Milk',   dir: 'robocasa/stc_s197e15' }, { obj: 'Pear',   dir: 'robocasa/stc_s196e33' },
                { obj: 'Potato', dir: 'robocasa/stc_s195e34' }, { obj: 'Garlic', dir: 'robocasa/stc_s197e03' } ] } ] },
        { id: 'libero', name: 'LIBERO‑Plus', speedup: 1, speed: 2, cams: [['main', '']], aspect: '1 / 1', labels: ['Base policy', 'After RL'],
          note: 'LIBERO-Plus perturbs the scene (camera, robot start, layout, background); both rollouts run the same perturbed episode and stop at success or at the suite\'s step limit.',
          tasks: [
            { name: 'Long', scenes: [
                { obj: 'π0.5 · Camera', dir: 'libero/long_p_cam355', pol: 'pi05', desc: 'Put the yellow and white mug in the microwave and close it · camera moved' },
                { obj: 'Cosmos · Camera', dir: 'libero/long_c_cam351', pol: 'cosmos', desc: 'Put the yellow and white mug in the microwave and close it · camera moved' },
                { obj: 'π0.5 · Layout', dir: 'libero/long_p_add14', pol: 'pi05', desc: 'Turn on the stove and put the moka pot on it · objects added' },
                { obj: 'Cosmos · Background', dir: 'libero/long_c_tb20', pol: 'cosmos', desc: 'Put both moka pots on the stove · new background' },
                { obj: 'π0.5 · Camera ', dir: 'libero/long_p_book', pol: 'pi05', desc: 'Pick up the book and place it in the back compartment of the caddy · camera moved' } ] },
            { name: 'Goal', scenes: [
                { obj: 'Cosmos · Camera', dir: 'libero/goal_c_cam69', pol: 'cosmos', desc: 'Put the bowl on top of the cabinet · camera moved' },
                { obj: 'π0.5 · Camera', dir: 'libero/goal_p_cam65', pol: 'pi05', desc: 'Put the bowl on top of the cabinet · camera moved' },
                { obj: 'Cosmos · Background', dir: 'libero/goal_c_bg3', pol: 'cosmos', desc: 'Turn on the stove · new background' },
                { obj: 'π0.5 · Robot start', dir: 'libero/goal_p_rob488', pol: 'pi05', desc: 'Turn on the stove · different robot start' },
                { obj: 'Cosmos · Robot start', dir: 'libero/goal_c_rob211', pol: 'cosmos', desc: 'Open the middle drawer of the cabinet · different robot start' } ] },
            { name: 'Object', scenes: [
                { obj: 'π0.5 · Camera', dir: 'libero/object_p_cam53', pol: 'pi05', desc: 'Pick up the bbq sauce and place it in the basket · camera moved' },
                { obj: 'Cosmos · Layout', dir: 'libero/object_c_lay31', pol: 'cosmos', desc: 'Pick up the cream cheese and place it in the basket · objects moved' },
                { obj: 'π0.5 · Layout', dir: 'libero/object_p_lay53', pol: 'pi05', desc: 'Pick up the ketchup and place it in the basket · objects moved' } ] },
            { name: 'Spatial', scenes: [
                { obj: 'Cosmos · Background', dir: 'libero/spatial_c_bg15', pol: 'cosmos', desc: 'Pick up the black bowl from the table center and place it on the plate · new background' },
                { obj: 'π0.5 · Background', dir: 'libero/spatial_p_tb3', pol: 'pi05', desc: 'Pick up the black bowl next to the ramekin and place it on the plate · new background' },
                { obj: 'Cosmos · Layout', dir: 'libero/spatial_c_lay34', pol: 'cosmos', desc: 'Pick up the black bowl next to the ramekin and place it on the plate · objects moved' } ] } ] },
        { id: 'dexsuite', name: 'DexSuite', speedup: 1, speed: 2, cams: [['main', '']], aspect: '16 / 9', labels: ['Base policy', 'After RL'],
          note: 'DexSuite: a Franka arm with an Allegro hand. Both rollouts start from the same scene and stop at success or at the step limit.',
          tasks: [
            { name: 'Stack cubes', scenes: [
                { obj: 'Cosmos · A', dir: 'dexsuite/stack_c_s0e34', pol: 'cosmos', desc: 'Stack the three cubes' },
                { obj: 'Cosmos · B', dir: 'dexsuite/stack_c_s1e26', pol: 'cosmos', desc: 'Stack the three cubes' } ] },
            { name: 'Mug in rack', scenes: [
                { obj: 'Cosmos · A', dir: 'dexsuite/mug_c_s0e48', pol: 'cosmos', desc: 'Put the mug in the dish rack' },
                { obj: 'π0.5 · A', dir: 'dexsuite/mug_p_s2e35', pol: 'pi05', desc: 'Put the mug in the dish rack' },
                { obj: 'Cosmos · B', dir: 'dexsuite/mug_c_s2e39', pol: 'cosmos', desc: 'Put the mug in the dish rack' },
                { obj: 'π0.5 · B', dir: 'dexsuite/mug_p_s2e02', pol: 'pi05', desc: 'Put the mug in the dish rack' } ] },
            { name: 'Fruits in bowl', scenes: [
                { obj: 'Cosmos · A', dir: 'dexsuite/fruit_c_s0e03', pol: 'cosmos', desc: 'Put both fruits in the bowl' },
                { obj: 'π0.5 · A', dir: 'dexsuite/fruit_p_s0e25', pol: 'pi05', desc: 'Put both fruits in the bowl' },
                { obj: 'Cosmos · B', dir: 'dexsuite/fruit_c_s2e21', pol: 'cosmos', desc: 'Put both fruits in the bowl' },
                { obj: 'π0.5 · B', dir: 'dexsuite/fruit_p_s1e44', pol: 'pi05', desc: 'Put both fruits in the bowl' } ] },
            { name: 'Pan off the stove', scenes: [
                { obj: 'π0.5', dir: 'dexsuite/pan_p_s1e15', pol: 'pi05', desc: 'Lift the pan off the hot plate and put it on the mat' },
                { obj: 'Cosmos', dir: 'dexsuite/pan_c_s2e42', pol: 'cosmos', desc: 'Lift the pan off the hot plate and put it on the mat' } ] },
            { name: 'Lift cube', scenes: [
                { obj: 'π0.5 · A', dir: 'dexsuite/lift_p_s1e03', pol: 'pi05', desc: 'Lift the cube to the red sphere' },
                { obj: 'π0.5 · B', dir: 'dexsuite/lift_p_s2e02', pol: 'pi05', desc: 'Lift the cube to the red sphere' } ] } ] },
        { id: 'real', name: 'Real UR5', cams: [['main', '']], aspect: '16 / 9', labels: ['Imitation policy', 'After PACE‑GRPO'],
          speedup: 2, speed: 4,
          note: 'Real UR5, same object layout for both rollouts, recorded minutes apart; RL ran only in the simulation twin. A, B, C are object layouts.',
          tasks: [
            { name: 'Banana in box', scenes: [
                { obj: 'Cosmos · A', dir: 'real/banana_cosmos_p1', pol: 'cosmos' }, { obj: 'Cosmos · B', dir: 'real/banana_cosmos_p2', pol: 'cosmos' },
                { obj: 'π0.5 · A', dir: 'real/banana_pi05_p2', pol: 'pi05' },
                { obj: 'π0.5 · B', dir: 'real/banana_pi05_p1', pol: 'pi05' } ] },
            { name: 'Stack three cubes', scenes: [
                { obj: 'Cosmos · A', dir: 'real/cubes_cosmos_p1', pol: 'cosmos' }, { obj: 'Cosmos · B', dir: 'real/cubes_cosmos_p2', pol: 'cosmos' },
                { obj: 'π0.5 · A', dir: 'real/cubes_pi05_p1', pol: 'pi05' } ] },
            { name: 'Fruits on plates', scenes: [
                { obj: 'Cosmos · A', dir: 'real/fruits_cosmos_p1', pol: 'cosmos' }, { obj: 'Cosmos · B', dir: 'real/fruits_cosmos_p2', pol: 'cosmos' },
                { obj: 'Cosmos · C', dir: 'real/fruits_cosmos_p3', pol: 'cosmos' }, { obj: 'π0.5 · A', dir: 'real/fruits_pi05_p1', pol: 'pi05' } ] } ] }
    ];

    var POLICY = { cosmos: ['Cosmos Policy', 'Cosmos Policy + PACE‑GRPO'], pi05: ['π<sub>0.5</sub>', 'π<sub>0.5</sub> + PACE‑GRPO'] };
    var root = document.getElementById('rollouts');
    if (!root) return;
    var $ = function (s, r) { return (r || root).querySelector(s); };
    var benchSeg = $('.rv-bench'), taskRow = $('.rv-tasks'), picker = $('.rv-picker'), stage = $('.rv-stage'),
        camSeg = $('.rv-cams'), track = $('.rv-track'), scrub = $('.rv-scrub'), playBtn = $('.rv-play'),
        timeEl = $('.rv-time'), speedSeg = $('.rv-speed'), noteEl = $('.rv-note');
    function narrow() { return window.matchMedia('(max-width: 700px)').matches; }
    var state = { b: BENCH[0], task: BENCH[0].tasks[0], scene: null, cam: narrow() ? 'left' : 'all', speed: BENCH[0].speed, bench: null, playing: true,
                  t: 0, last: null, hold: 0, visible: false, near: false, dragging: false, narrow: narrow() };
    state.scene = state.task.scenes[0];
    var vids = [];                                  // [{el, side, wrap, dur}]

    function fmt(s) { s = Math.max(0, s); var m = Math.floor(s / 60), r = Math.floor(s % 60); return m + ':' + (r < 10 ? '0' : '') + r; }
    function multi() { return state.b.cams.length > 1; }
    function rate() { return state.speed / (state.b.speedup || 1); }        // playbackRate of the clips
    function real(x) { return x * (state.b.speedup || 1); }                  // clip seconds -> real seconds
    function setSpeed(v) {
        state.speed = v;
        if (speedSeg) speedSeg.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', +x.dataset.speed === v ? 'true' : 'false'); });
    }

    /* ---------- benchmark tabs, task tabs, object thumbnails ---------- */
    function filled(b) { return b.tasks.reduce(function (s, t) { return s + t.scenes.length; }, 0); }
    function firstFilled(b) { for (var i = 0; i < b.tasks.length; i++) if (b.tasks[i].scenes.length) return b.tasks[i]; return b.tasks[0]; }
    function buildBench() {
        benchSeg.innerHTML = '';
        BENCH.forEach(function (b) {
            var x = document.createElement('button'); x.type = 'button'; x.setAttribute('role', 'tab');
            x.setAttribute('aria-selected', b === state.b ? 'true' : 'false');
            x.innerHTML = b.name + (filled(b) ? '' : '<span class="rv-soon">soon</span>');
            x.addEventListener('click', function () { if (b !== state.b) { state.b = b; pickTask(firstFilled(b)); } });
            benchSeg.appendChild(x);
        });
    }
    function buildTasks() {
        taskRow.innerHTML = '';
        state.b.tasks.forEach(function (t) {
            var x = document.createElement('button'); x.type = 'button'; x.className = 'rv-task'; x.setAttribute('role', 'tab');
            x.setAttribute('aria-selected', t === state.task ? 'true' : 'false');
            x.innerHTML = '<span>' + t.name + '</span>' + (t.scenes.length ? '' : '<span class="rv-soon">soon</span>');
            x.addEventListener('click', function () { if (t !== state.task) pickTask(t); });
            taskRow.appendChild(x);
        });
    }
    function buildPicker() {
        picker.innerHTML = ''; picker.setAttribute('role', 'tablist');
        var sc = state.task.scenes;
        if (!sc.length) {
            for (var i = 0; i < (state.task.slots || 3); i++) picker.insertAdjacentHTML('beforeend',
                '<div class="rv-chip ph" aria-hidden="true"><span class="rv-thumb-ph"></span><span>&nbsp;</span></div>');
            return;
        }
        sc.forEach(function (s, k) {
            var b = document.createElement('button'); b.type = 'button'; b.className = 'rv-chip'; b.setAttribute('role', 'tab');
            b.setAttribute('aria-selected', s === state.scene ? 'true' : 'false'); b.tabIndex = s === state.scene ? 0 : -1;
            b.innerHTML = '<img src="' + V + s.dir + '/thumb.jpg" alt="" loading="lazy"><span>' + s.obj + '</span>';
            b.addEventListener('click', function () { pickScene(s); });
            b.addEventListener('keydown', function (e) {          // arrow keys move between objects
                var n = sc.length, j = k;
                if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (k + 1) % n;
                else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (k + n - 1) % n;
                else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = n - 1; else return;
                e.preventDefault(); pickScene(sc[j]); picker.querySelectorAll('.rv-chip')[j].focus();
            });
            picker.appendChild(b);
        });
    }
    function pickTask(t) {
        state.task = t; state.scene = t.scenes[0] || null; state.playing = true;
        if (state.bench !== state.b) { state.bench = state.b; setSpeed(state.b.speed || 4); }
        root.dataset.bench = state.b.id; root.style.setProperty('--rv-aspect', state.b.aspect);
        root.classList.toggle('one-cam', !multi());
        note();
        buildBench(); buildTasks(); buildPicker(); buildStage();
    }
    function note() {
        var s = state.scene, t = state.task;
        noteEl.innerHTML = (s && s.desc ? '<b>' + s.desc + '.</b> ' : '') + state.b.note + (t.note ? ' ' + t.note : '');
    }
    function pickScene(s) {
        state.scene = s; state.playing = true; note();
        picker.querySelectorAll('.rv-chip').forEach(function (b, i) {
            var on = state.task.scenes[i] === s; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1;
        });
        buildStage();
    }

    /* ---------- the two panes ---------- */
    function pane(side, label, cams) {
        var p = document.createElement('figure'); p.className = 'rv-pane ' + side;
        p.innerHTML = '<figcaption class="rv-head"><span class="rv-name">' + label + '</span><span class="rv-outcome" hidden></span></figcaption>' +
                      '<div class="rv-views' + (cams.length > 1 ? ' three' : '') + '"></div>';
        var box = p.querySelector('.rv-views');
        cams.forEach(function (c) {
            var w = document.createElement('div'); w.className = 'rv-view' + (c.ph ? ' ph' : '');
            if (c.ph) {
                w.innerHTML = '<div class="rv-ph"><span>Videos coming soon</span></div>';
            } else {
                var v = document.createElement('video');
                v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
                v.preload = 'auto'; v.disableRemotePlayback = true; v.setAttribute('disableremoteplayback', '');
                v.dataset.src = c.src; if (state.near) v.src = c.src;          // clips load only near the screen
                v.poster = c.poster;
                v.setAttribute('aria-label', label.replace(/<[^>]+>/g, '') + (c.name ? ', ' + c.name + ' camera' : ''));
                w.appendChild(v);
                if (c.name) w.insertAdjacentHTML('beforeend', '<span class="rv-cam">' + c.name + '</span>');
                w.insertAdjacentHTML('beforeend', '<span class="rv-speedtag"></span>');
                w.insertAdjacentHTML('beforeend', '<span class="rv-end" hidden></span>');
                vids.push({ el: v, side: side, wrap: w });
            }
            box.appendChild(w);
        });
        return p;
    }
    function buildStage() {
        vids.forEach(function (o) { o.el.pause(); o.el.removeAttribute('src'); o.el.load(); });
        vids = []; stage.innerHTML = '';
        var b = state.b, s = state.scene, all = multi() && state.cam === 'all' && !narrow();
        state.narrow = narrow();
        var one = state.cam === 'all' ? b.cams[0][0] : state.cam;
        var cams = (!multi() || all) ? b.cams : b.cams.filter(function (c) { return c[0] === one; });
        var mk = function (side) {
            if (!s) return [{ ph: true }];
            return cams.map(function (c) { return { src: V + s.dir + '/' + side + '_' + c[0] + '.mp4', poster: V + s.dir + '/' + c[0] + '.jpg', name: c[1] }; });
        };
        var lab = (s && s.pol && POLICY[s.pol]) || b.labels;
        stage.appendChild(pane('base', lab[0], mk('base')));
        stage.appendChild(pane('rl', lab[1], mk('rl')));
        stage.classList.toggle('all', all);
        vids.forEach(function (o) { o.el.addEventListener('loadedmetadata', function () { o.dur = o.el.duration; layoutTrack(); }); });
        state.t = 0; state.hold = 0; state.last = null;
        layoutTrack(); paint(true);
    }

    /* ---------- timeline: one bar per rollout, ending where its episode ends ---------- */
    function durs() {
        var b = 0, r = 0;
        vids.forEach(function (o) { if (o.dur) { if (o.side === 'base') b = Math.max(b, o.dur); else r = Math.max(r, o.dur); } });
        return { base: b, rl: r };
    }
    function maxDur() { var d = durs(); return Math.max(d.base, d.rl); }
    function layoutTrack() {
        var d = durs(), T = Math.max(d.base, d.rl), live = vids.length > 0, ready = live && d.base > 0 && d.rl > 0;
        var w = function (x) { return 'calc((100% - var(--lane-x)) * ' + (x / T).toFixed(4) + ')'; };
        var at = function (x) { return 'calc(var(--lane-x) + (100% - var(--lane-x)) * ' + (x / T).toFixed(4) + ')'; };
        var names = state.b.id === 'real' ? ['Imitation', '+ RL'] : ['Base', 'After RL'];
        root.classList.toggle('rv-empty', !live);
        track.innerHTML = ready ?
            '<div class="rv-lane base"><span class="rv-lname">' + names[0] + '</span><span class="rv-fill" style="width:' + w(d.base) + '"></span>' +
            '<span class="rv-mark fail" style="left:' + at(d.base) + '" title="' + (state.b.id === 'real' ? 'Task not completed' : 'Not solved within the time limit') + '">✕</span></div>' +
            '<div class="rv-lane rl"><span class="rv-lname">' + names[1] + '</span><span class="rv-fill" style="width:' + w(d.rl) + '"></span>' +
            '<span class="rv-mark ok" style="left:' + at(d.rl) + '" title="Task solved">✓</span></div>' +
            '<div class="rv-head-line"></div>' : '';
        scrub.max = T || 1; scrub.disabled = !ready; playBtn.disabled = !live;
    }

    /* ---------- the clock ---------- */
    function master() {
        var d = durs(), m = null, best = -1;
        vids.forEach(function (o) { var dur = o.side === 'base' ? d.base : d.rl; if (dur > best) { best = dur; m = o; } });
        return m;
    }
    function paint(force) {
        var d = durs(), T = Math.max(d.base, d.rl) || 1, M = master();
        vids.forEach(function (o) {
            var dur = o.side === 'base' ? d.base : d.rl;
            var end = $('.rv-end', o.wrap), done = dur > 0 && state.t >= dur - 0.02;
            if (done) {
                if (!o.el.paused) o.el.pause();
                var last = Math.max(0, (o.el.duration || dur) - 0.04);
                if (Math.abs(o.el.currentTime - last) > 0.05) o.el.currentTime = last;
            } else {
                if (o.el.playbackRate !== rate()) o.el.playbackRate = rate();
                var drift = Math.abs(o.el.currentTime - state.t);
                if (force || (o !== M && drift > 0.15 * Math.max(1, rate()))) { try { o.el.currentTime = state.t; } catch (e) {} }
                var run = state.playing && state.visible && !state.dragging;
                if (run && o.el.paused) { var p = o.el.play(); if (p && p.catch) p.catch(function () {}); }
                if (!run && !o.el.paused) o.el.pause();
            }
            if (end) {
                end.hidden = !done; o.wrap.classList.toggle('done', done);
                if (done) end.textContent = o.side === 'rl' ? '✓ Solved' : (state.b.id === 'real' ? '✕ Failed' : '✕ Time limit');
            }
        });
        ['base', 'rl'].forEach(function (side) {
            var dur = d[side], out = $('.rv-pane.' + side + ' .rv-outcome');
            if (!out) return;
            var done = dur > 0 && state.t >= dur - 0.02;
            out.hidden = !done;
            if (done) {
                out.className = 'rv-outcome ' + (side === 'rl' ? 'ok' : 'fail');
                out.textContent = side === 'rl' ? '✓ Solved at ' + fmt(real(dur)) : '✕ Not solved';
            }
        });
        if (!state.dragging) scrub.value = Math.min(state.t, T);
        var hl = $('.rv-head-line'); if (hl) hl.style.left = 'calc(var(--lane-x) + (100% - var(--lane-x)) * ' + Math.min(1, state.t / T) + ')';
        timeEl.textContent = fmt(real(Math.min(state.t, T))) + ' / ' + fmt(d.base || d.rl ? real(T) : 0);
        root.querySelectorAll('.rv-speedtag').forEach(function (e) { e.textContent = state.speed + '×'; });
        playBtn.setAttribute('aria-label', state.playing ? 'Pause' : 'Play');
        playBtn.classList.toggle('paused', !state.playing);
    }
    function tick(now) {
        if (state.last !== null && state.playing && state.visible && !state.dragging && vids.length) {
            var dt = Math.min(0.1, (now - state.last) / 1000), T = maxDur(), M = master();
            if (T > 0 && state.t >= T - 0.03) {                 // hold the last frames, then start again
                state.hold += dt;
                if (state.hold > 1.6) { state.t = 0; state.hold = 0; paint(true); }
            } else if (M && !M.el.paused && !M.el.seeking) {
                state.t = M.el.ended ? T : Math.min(T || Infinity, M.el.currentTime);
            }
            paint(false);
        }
        state.last = now;
        requestAnimationFrame(tick);
    }

    /* ---------- controls ---------- */
    camSeg.querySelectorAll('button').forEach(function (b) {
        b.setAttribute('aria-pressed', b.dataset.cam === state.cam ? 'true' : 'false');
        b.addEventListener('click', function () {
            camSeg.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
            var t = state.t; state.cam = b.dataset.cam; buildStage(); state.t = t; paint(true);
        });
    });
    if (speedSeg) speedSeg.querySelectorAll('button').forEach(function (b) {
        b.addEventListener('click', function () {
            speedSeg.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
            setSpeed(parseFloat(b.dataset.speed)); paint(true);
        });
    });
    function toggle() {
        if (state.t >= (maxDur() || Infinity)) { state.t = 0; state.hold = 0; }
        state.playing = !state.playing; paint(true);
    }
    playBtn.addEventListener('click', toggle);
    stage.addEventListener('click', function (e) { if (e.target.closest('video')) toggle(); });
    scrub.addEventListener('input', function () { state.dragging = true; state.t = parseFloat(scrub.value); state.hold = 0; paint(true); });
    scrub.addEventListener('change', function () { state.dragging = false; paint(true); });
    window.addEventListener('resize', function () {
        if (multi() && state.cam === 'all' && narrow() !== state.narrow) { var t = state.t; buildStage(); state.t = t; paint(true); }
    });
    if ('IntersectionObserver' in window) {                 // play only on screen; load only near the screen
        new IntersectionObserver(function (es) { es.forEach(function (e) { state.visible = e.isIntersecting; }); paint(false); },
                                 { threshold: 0.25 }).observe(root);
        new IntersectionObserver(function (es, obs) {
            if (!es.some(function (e) { return e.isIntersecting; })) return;
            state.near = true; obs.disconnect();
            vids.forEach(function (o) { if (!o.el.getAttribute('src')) o.el.src = o.el.dataset.src; });
        }, { rootMargin: '600px 0px' }).observe(root);
    } else { state.visible = true; state.near = true; }

    pickTask(state.task); requestAnimationFrame(tick);
})();
