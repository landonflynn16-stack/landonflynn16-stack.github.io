/* Lightweight, dependency-free STL/OBJ viewer. Data is rendered locally. */
(()=>{const v=(a,b,c)=>[a,b,c];const sub=(a,b)=>a.map((x,i)=>x-b[i]);const cross=(a,b)=>v(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]);const norm=a=>Math.hypot(...a)||1;
function gear(){let out=[],n=64;const ring=(i,r,z)=>[r*Math.cos(i*2*Math.PI/n),r*Math.sin(i*2*Math.PI/n),z];for(let i=0;i<n;i++){let j=i+1,r=k=>k%4<2?1:.84;let a=ring(i,r(i),.24),b=ring(j,r(j),.24),c=ring(i,.33,.24),d=ring(j,.33,.24),e=ring(i,r(i),-.24),f=ring(j,r(j),-.24),g=ring(i,.33,-.24),h=ring(j,.33,-.24);out.push([a,b,c],[b,d,c],[e,g,f],[f,g,h],[a,e,b],[b,e,f],[c,d,g],[d,h,g])}return out}
function parseSTL(buf){let d=new DataView(buf),n=buf.byteLength>=84?d.getUint32(80,true):0;if(n>0&&84+n*50===buf.byteLength){if(n>150000)throw Error('Model exceeds 150,000 triangles. Simplify it first.');return Array.from({length:n},(_,i)=>Array.from({length:3},(_,j)=>Array.from({length:3},(_,k)=>d.getFloat32(84+i*50+12+j*12+k*4,true))))}let t=new TextDecoder().decode(buf),m=[...t.matchAll(/vertex\s+([-+\d.eE]+)\s+([-+\d.eE]+)\s+([-+\d.eE]+)/g)].map(x=>x.slice(1).map(Number));if(m.length%3||m.length===0||m.length>450000)throw Error('Invalid or oversized STL.');return Array.from({length:m.length/3},(_,i)=>m.slice(i*3,i*3+3))}
function parseOBJ(buf){let verts=[],tris=[];for(let line of new TextDecoder().decode(buf).split(/\r?\n/)){let p=line.trim().split(/\s+/);if(p[0]==='v')verts.push(p.slice(1,4).map(Number));if(p[0]==='f'){let face=p.slice(1).map(s=>{let n=parseInt(s.split('/')[0],10);return verts[n<0?verts.length+n:n-1]});for(let i=1;i+1<face.length;i++)tris.push([face[0],face[i],face[i+1]])}if(tris.length>150000)throw Error('Model exceeds 150,000 triangles.')}return tris}
function mount(canvas,tri){if(!tri.length||tri.some(t=>t.some(p=>!p||p.length!==3||p.some(x=>!Number.isFinite(x)))))throw Error('Model contains invalid vertices.');let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let t of tri)for(let p of t)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i])}let center=lo.map((x,i)=>(x+hi[i])/2),s=Math.max(...hi.map((x,i)=>x-lo[i]))||1;tri=tri.map(t=>t.map(p=>p.map((x,i)=>(x-center[i])*2/s)));let ax=.65,ay=-.65,z=1,last=null,ctx=canvas.getContext('2d');function draw(){let w=canvas.clientWidth||360,h=canvas.clientHeight||270,dpr=Math.min(devicePixelRatio||1,2);canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);let scale=Math.min(w,h)*.34*z,rot=p=>{let x=p[0]*Math.cos(ay)+p[2]*Math.sin(ay),zz=-p[0]*Math.sin(ay)+p[2]*Math.cos(ay);return [x,p[1]*Math.cos(ax)-zz*Math.sin(ax),p[1]*Math.sin(ax)+zz*Math.cos(ax)]};let ts=tri.map(t=>{let p=t.map(rot),n=cross(sub(p[1],p[0]),sub(p[2],p[0]));return {p,z:p.reduce((a,b)=>a+b[2],0)/3,l:Math.abs((n[0]*-.2+n[1]*-.5+n[2]*.84)/norm(n))}}).sort((a,b)=>a.z-b.z);for(let t of ts){let col=Math.round(50+100*t.l);ctx.fillStyle='rgb('+col+','+(col+32)+','+(col+64)+')';ctx.strokeStyle='#17283b';ctx.lineWidth=.45;ctx.beginPath();t.p.forEach((p,i)=>{let x=w/2+p[0]*scale,y=h/2-p[1]*scale;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();ctx.fill();ctx.stroke()}}canvas.addEventListener('pointerdown',e=>{last=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(!last)return;ay+=(e.clientX-last[0])*.012;ax+=(e.clientY-last[1])*.012;last=[e.clientX,e.clientY];draw()});for(let ev of ['pointerup','pointercancel'])canvas.addEventListener(ev,()=>last=null);canvas.addEventListener('wheel',e=>{e.preventDefault();z=Math.min(3,Math.max(.4,z*Math.exp(-e.deltaY*.002)));draw()},{passive:false});let obs=new ResizeObserver(()=>{if(!canvas.isConnected){obs.disconnect();return}draw()});obs.observe(canvas);draw();return {zoom:d=>{z=Math.min(3,Math.max(.4,z*d));draw()},reset:()=>{ax=.65;ay=-.65;z=1;draw()}}}
window.MeshViewer={gear,mount,parseSTL,parseOBJ};})();

/* Illustrative three-spur-gear train. The common pitch and tooth-count ratios
   synchronize rotation; this is a visual model, not a manufacturing profile. */
(() => {
  const TAU = Math.PI * 2;
  const DRIVER_SPEED = TAU * 4 / 60; // four revolutions per minute
  const DEFAULT_VIEW = {ax: .37, ay: -.22, zoom: 1};
  const palette = [[145,180,216], [178,201,224], [112,155,201]];
  const teeth = [22, 14, 18];
  const radii = teeth.map(n => n / 2);
  const a = .34, b = -1.08;
  const positions = [
    [0, 0],
    [(radii[0] + radii[1]) * Math.cos(a), (radii[0] + radii[1]) * Math.sin(a)]
  ];
  positions.push([
    positions[1][0] + (radii[1] + radii[2]) * Math.cos(b),
    positions[1][1] + (radii[1] + radii[2]) * Math.sin(b)
  ]);
  // Adjacent gears are aligned tooth-to-gap at their pitch contacts.
  const phase = [a, a + Math.PI - Math.PI / teeth[1]];
  phase.push(b + Math.PI - (Math.PI - teeth[1] * (b - phase[1])) / teeth[2]);
  const gears = positions.map((center, i) => ({
    center, teeth: teeth[i], pitch: radii[i], phase: phase[i],
    ratio: (i % 2 ? -1 : 1) * teeth[0] / teeth[i], color: palette[i]
  }));
  const bounds = [0, 1].map(axis => [
    Math.min(...gears.map(g => g.center[axis] - g.pitch - 1)),
    Math.max(...gears.map(g => g.center[axis] + g.pitch + 1))
  ]);
  const center = bounds.map(([lo, hi]) => (lo + hi) / 2);
  const span = bounds.map(([lo, hi]) => hi - lo);
  gears.forEach(g => {
    g.center = g.center.map((x, i) => x - center[i]);
    g.bore = g.pitch * .32;
    const root = g.pitch - 1.16, tip = g.pitch + .94;
    // Rounded-looking, approximate spur-tooth flank: root, pitch, tip, pitch.
    const samples = [[-.5, root], [-.34, root], [-.25, g.pitch],
                     [-.16, tip], [.16, tip], [.25, g.pitch], [.34, root]];
    g.profile = Array.from({length:g.teeth}, (_, i) =>
      samples.map(([fraction, radius]) => ({
        angle: TAU * (i + fraction) / g.teeth, radius
      }))).flat();
  });

  const rgb = (c, f) => 'rgb(' + c.map(x => Math.min(255, Math.round(x * f))).join(',') + ')';

  function mount(canvas, {interactive = true} = {}) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is unavailable.');
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let ax = DEFAULT_VIEW.ax, ay = DEFAULT_VIEW.ay, zoom = DEFAULT_VIEW.zoom;
    let angle = 0, last = 0, frame = null, drag = null;
    let playing = !motionPreference.matches, destroyed = false;

    function draw() {
      if (destroyed) return;
      const w = canvas.clientWidth || 400, h = canvas.clientHeight || 280;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pxW = Math.round(w * dpr), pxH = Math.round(h * dpr);
      if (canvas.width !== pxW || canvas.height !== pxH) {
        canvas.width = pxW; canvas.height = pxH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const scale = Math.min(w / (span[0] + 7), h / (span[1] + 6)) * zoom;
      const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay);
      const view = (x, y, z) => {
        const vx = x * cy + z * sy, tz = -x * sy + z * cy;
        return [w / 2 + vx * scale, h / 2 - (y * cx - tz * sx) * scale, y * sx + tz * cx];
      };
      const faces = [], rims = [];
      const face = (points, color) => faces.push({
        points, color, depth: points.reduce((sum, p) => sum + p[2], 0) / points.length
      });
      const path = points => {
        ctx.beginPath();
        points.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
        ctx.closePath();
      };

      for (const g of gears) {
        const spin = g.phase + angle * g.ratio;
        const depth = 1.12;
        const ring = (radius, t, z) => view(g.center[0] + radius * Math.cos(t),
                                         g.center[1] + radius * Math.sin(t), z);
        const insideTop = [], outsideTop = [], insideBottom = [], outsideBottom = [];
        g.profile.forEach(p => {
          const t = p.angle + spin;
          outsideTop.push(ring(p.radius, t, depth));
          outsideBottom.push(ring(p.radius, t, -depth));
          insideTop.push(ring(g.bore, t, depth));
          insideBottom.push(ring(g.bore, t, -depth));
        });
        for (let i = 0; i < g.profile.length; i++) {
          const j = (i + 1) % g.profile.length;
          const t = g.profile[i].angle + spin;
          const outerShade = .51 + .26 * Math.max(0, Math.cos(t - 2.25));
          const innerShade = .41 + .20 * Math.max(0, Math.cos(t + .9));
          face([outsideBottom[i], insideBottom[i], insideBottom[j], outsideBottom[j]], rgb(g.color, .58));
          face([outsideBottom[i], outsideBottom[j], outsideTop[j], outsideTop[i]], rgb(g.color, outerShade));
          face([insideBottom[i], insideTop[i], insideTop[j], insideBottom[j]], rgb(g.color, innerShade));
          face([outsideTop[i], outsideTop[j], insideTop[j], insideTop[i]], rgb(g.color, 1));
        }
        rims.push([outsideTop, insideTop]);
      }

      faces.sort((a, b) => a.depth - b.depth);
      ctx.lineJoin = 'round';
      for (const f of faces) {
        path(f.points);
        ctx.fillStyle = f.color; ctx.strokeStyle = f.color; ctx.lineWidth = .7;
        ctx.fill(); ctx.stroke();
      }
      // A fine continuous rim gives the faces definition without a busy mesh grid.
      ctx.strokeStyle = 'rgba(18,35,55,.68)';
      ctx.lineWidth = .8;
      rims.forEach(([outer, inner]) => { path(outer); ctx.stroke(); path(inner); ctx.stroke(); });
    }

    function tick(now) {
      frame = null;
      if (destroyed || !canvas.isConnected || !playing || document.hidden) return;
      const dt = last ? Math.min(.055, (now - last) / 1000) : 0;
      last = now;
      angle = (angle + DRIVER_SPEED * dt) % (TAU * 63);
      draw();
      frame = requestAnimationFrame(tick);
    }

    function schedule() {
      if (!destroyed && playing && !document.hidden && frame === null) {
        last = 0;
        frame = requestAnimationFrame(tick);
      }
    }

    function setPlaying(next) {
      playing = !!next;
      if (!playing && frame !== null) { cancelAnimationFrame(frame); frame = null; }
      if (playing) schedule();
      draw();
      return playing;
    }
    const startDrag = e => {
      drag = [e.clientX, e.clientY];
      canvas.setPointerCapture(e.pointerId);
    };
    const moveDrag = e => {
      if (!drag) return;
      ay = Math.max(-.85, Math.min(.85, ay + (e.clientX - drag[0]) * .008));
      ax = Math.max(-.85, Math.min(.85, ax + (e.clientY - drag[1]) * .008));
      drag = [e.clientX, e.clientY]; draw();
    };
    const endDrag = () => { drag = null; };
    const wheel = e => {
      e.preventDefault();
      zoom = Math.max(.65, Math.min(1.7, zoom * Math.exp(-e.deltaY * .0015)));
      draw();
    };
    const visibility = () => {
      if (document.hidden && frame !== null) { cancelAnimationFrame(frame); frame = null; }
      else schedule();
    };
    if (interactive) {
      canvas.addEventListener('pointerdown', startDrag);
      canvas.addEventListener('pointermove', moveDrag);
      canvas.addEventListener('pointerup', endDrag);
      canvas.addEventListener('pointercancel', endDrag);
      canvas.addEventListener('wheel', wheel, {passive:false});
    }
    document.addEventListener('visibilitychange', visibility);
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    draw(); schedule();
    return {
      isPlaying: () => playing,
      toggle: () => setPlaying(!playing),
      reset: () => { ax = DEFAULT_VIEW.ax; ay = DEFAULT_VIEW.ay; zoom = DEFAULT_VIEW.zoom; draw(); },
      zoom: factor => { zoom = Math.max(.65, Math.min(1.7, zoom * factor)); draw(); },
      destroy: () => {
        destroyed = true; playing = false;
        if (frame !== null) cancelAnimationFrame(frame);
        observer.disconnect();
        document.removeEventListener('visibilitychange', visibility);
        if (interactive) {
          canvas.removeEventListener('pointerdown', startDrag);
          canvas.removeEventListener('pointermove', moveDrag);
          canvas.removeEventListener('pointerup', endDrag);
          canvas.removeEventListener('pointercancel', endDrag);
          canvas.removeEventListener('wheel', wheel);
        }
      }
    };
  }
  window.GearTrain = {mount};
})();
