/* Shared playback and model finishing for the Cashio Arms Atlas. */
(() => {
  'use strict';
  const W = window, D = document, ss = W.speechSynthesis;
  const supported = !!(ss && W.SpeechSynthesisUtterance);
  const gap = 350;
  let enabled = false, activated = false, failed = false, voice;
  let guided = '', current = null, timer = 0, paused = false, queue = [];
  let tap, strip, holdButton, held=false, nativePause=false, parked=false;
  const suspended=()=>held||D.documentElement?.classList?.contains('as-show')||false;
  try { enabled = supported && localStorage.getItem('argusVoice') === '1'; } catch {}
  const clean = t => String(t || '').replace(/\s+/g, ' ').replace(/\s*·\s*/g, ', ').trim();
  const busy = () => !!current;
  const ready = () => enabled && activated && !failed;
  function pick() {
    const all = ss.getVoices();
    const english = all.filter(v => /^en\b|^en_/i.test(v.lang) && !/eleven[\s-]*labs/i.test(v.name + ' ' + v.voiceURI));
    const gb = v => /^en[-_]GB/i.test(v.lang);
    const score = v => (v.localService ? 16 : 0) + (gb(v) ? 8 : 0) +
      (/hazel/i.test(v.name) ? 4 : /susan|libby|sonia|maisie|female/i.test(v.name) ? 2 : 0) + Number(!!v.default);
    voice = english.sort((a,b) => score(b)-score(a))[0];
    // A browser may not have populated its voice list at the first gesture.
    return voice;
  }

  function reflect() {
    const b = D.querySelector('.chr-voice');
    if (!b) return;
    b.setAttribute('aria-pressed', String(enabled));
    const name = voice?.name?.replace(/^Microsoft\s+/, '').split(/[-(]/)[0].trim();
    b.title = !enabled ? 'Spoken captions are off' : failed ? 'Voice unavailable. Captions only.' :
      'Spoken captions are on' + (name ? ', voice ' + name : '');
    b.setAttribute('aria-label', b.title);
  }

  // Short utterances avoid speech engines dropping the ends of long paragraphs.
  function parts(text) {
    const out = [];
    while (text.length > 145) {
      let split = text.slice(0,145).search(/[.!?](?=\s)[^.!?]*$/) + 1;
      if (split < 44) split = text.slice(0,145).search(/[,;:](?=\s)[^,;:]*$/) + 1;
      if (split < 44) split = text.lastIndexOf(' ',145);
      if (split <= 0) break;
      out.push(text.slice(0,split).trim());
      text = text.slice(split).trim();
    }
    if (text) out.push(text);
    return out;
  }

  function release() {
    clearTimeout(timer);
    const utterance = current?.utterance;
    if (current) current.utterance = null; // invalidate callbacks before cancel(), even synchronous ones
    if (utterance) { try { ss.cancel(); } catch {} }
    if (nativePause) { nativePause=false; try { ss.resume(); } catch {} }
  }
  function reset() {
    release();
    current?.element?.classList.remove('atlas-reading');
    current = null;
    queue.length = 0;
    paused = false;
  }
  function unavailable() {
    failed = true;
    reset();
    reflect();
  }
  function speak() {
    const job = current;
    if (!job || paused || held || parked || D.hidden || job.utterance || !ready()) return;
    if (!job.lines.length) {
      timer = setTimeout(() => {
        if (job !== current) return;
        job.element?.classList.remove('atlas-reading');
        current = queue.shift() || null;
        if (current) start();
      },gap);
      return;
    }
    try {
      if (!voice && !pick()) {
        // A silent, bounded wait for the browser's voice list. Never select an
        // unidentified default while a preferred voice provider is excluded.
        job.polls=(job.polls||0)+1;
        if (job.polls<=12) { timer=setTimeout(speak,200);return; }
        return unavailable();
      }
      const u = job.utterance = new SpeechSynthesisUtterance(job.lines[0]);
      if (voice) u.voice = voice;
      u.lang = voice?.lang || 'en-GB';
      u.rate = .94;
      const live = () => current === job && job.utterance === u;
      u.onend = () => {
        if (!live()) return;
        clearTimeout(timer);
        job.utterance = null;
        job.lines.shift();
        job.retried=false;job.idle=false;
        if (job.lines.length) timer = setTimeout(speak,70);
        else speak();
      };
      u.onerror = e => {
        if (!live()) return;
        clearTimeout(timer);
        job.utterance=null;
        if ((e?.error==='interrupted'||e?.error==='canceled') && !job.retried) {
          job.retried=true;
          timer=setTimeout(speak,240);
        } else unavailable();
      };
      // Recover a missing end event only after the engine has actually gone idle.
      const check = () => {
        if (!live()) return;
        if (paused || held || parked || D.hidden || ss.speaking || ss.pending || ss.paused) {
          job.idle=false; timer=setTimeout(check,1000);
        } else if (!job.idle) {
          job.idle=true; timer=setTimeout(check,500);
        } else u.onend();
      };
      timer = setTimeout(check, Math.max(6000, u.text.length * 115));
      ss.speak(u);
    } catch { unavailable(); }
  }
  function start() {
    const el = current.element;
    if (el) {
      if (clean(el.textContent) !== current.text) el.textContent = current.raw;
      el.classList.add('in','atlas-reading');
    }
    speak();
  }
  function line(raw, element) {
    const text = clean(raw);
    if (!ready() || !text) return;
    const job = {raw, text, element, lines:parts(text)};
    if (current) {
      if ((queue.at(-1) || current).text !== text) queue.push(job);
      return;
    }
    current = job;
    start();
  }
  function hint() {
    if (tap) tap.hidden = true;
    if (!enabled || !guided || activated || failed) return;
    const stage = D.getElementById('v3dStage');
    if (!stage) return;
    if (!tap) {
      tap = D.createElement('button');
      tap.type = 'button';
      tap.textContent = 'Hear narration';
      tap.className = 'atlas-hear';
      tap.style.cssText = 'position:absolute;left:50%;bottom:12px;transform:translateX(-50%);padding:8px 14px;border:1px solid #82b8d3;background:#071725;color:white;font:600 14px system-ui;border-radius:20px;z-index:12;cursor:pointer';
      tap.onclick = () => { if (!activated) set(true); };
      stage.append(tap);
    }
    tap.hidden = false;
  }
  function guide(text) {
    reset(); // a new chapter, explicit seek, stop, or replay
    held=false;
    guided = clean(text);
    controls();
    hint();
    if (guided) line(guided);
  }
  function replay(text, el) {
    if (!guided && !W.W71?.on) line(text,el);
  }
  function pause(value) {
    if (guided || W.W71?.on) return;
    paused = !!value;
    freeze(paused);
  }
  function freeze(value) {
    if (value) {
      if (current?.utterance && ss.pause && ss.resume) {
        try { ss.pause(); nativePause=true; return; } catch {}
      }
      release();
    } else if (current && !D.hidden && !parked && !paused && !held) {
      if (nativePause) {
        try { ss.resume(); nativePause=false; return; } catch { release(); }
      }
      speak();
    }
  }
  function hold(value) {
    if (!guided || held===!!value) return;
    held=!!value;
    freeze(held);
    controls();
  }
  function controls() {
    if (!D.getElementById) return;
    const stage=D.getElementById('v3dStage');
    if (!stage) return;
    if (!strip && guided) {
      strip=D.createElement('div'); strip.className='atlas-transport';
      const add=(label,action)=>{
        const b=D.createElement('button'); b.type='button'; b.textContent=label;
        b.onclick=e=>{e.stopPropagation();action()}; strip.append(b); return b;
      };
      holdButton=add('Pause',()=>hold(!held));
      add('Replay',()=>{
        const t=W.W71 || W.AtlasSubTour;
        t?.replay?.();
      }).title='Replay this chapter';
      (stage.querySelector('.w71bar')||stage).append(strip);
    }
    if (strip) {
      strip.hidden=!guided;
      holdButton.textContent=held?'Resume':'Pause';
      holdButton.setAttribute('aria-label',held?'Resume chapter':'Pause chapter');
    }
  }
  // Run the animation up to its next cue. Hold there if the preceding line is still playing.
  function advance(t, next, cues, end = Infinity, scale = 1) {
    if (held || paused || parked) return t;
    if (W.W71?.on) return W.W71.waiting ? t : next;
    if (!current) return next;
    if (next >= end) return t;
    for (const e of cues || []) {
      const at = (e[0] ?? e.t ?? e.k ?? e) * scale;
      if (at > t && at <= next) return t;
    }
    return next;
  }
  function visibleReplay() {
    return D.querySelector('#v3dStage .cap.in, #cineCap.in');
  }
  function set(value) {
    if (!supported) return;
    enabled = !!value;
    try { localStorage.setItem('argusVoice',enabled ? '1' : '0'); } catch {}
    reset();
    failed = false;
    if (enabled) {
      activated = true;
      const el = visibleReplay();
      if (guided) line(guided);
      else if (el) replay(el.textContent,el);
    }
    hint();
    reflect();
  }
  W.AtlasReader = {guide,replay,advance,busy,pause,hold,
    get speaking(){return ready()},
    get suspended(){return suspended()},
    get held(){return held},
    stopReplay() { if (!guided && !W.W71?.on) reset(); },
    get waiting() { return held || (!!guided && busy()); }
  };
  if (D.getElementById) {
    const style=D.createElement('style');
    style.textContent=`
    #v3dStage .atlas-transport{position:absolute;top:20px;left:50%;transform:translateX(-50%);display:flex;gap:3px;z-index:12;pointer-events:auto;padding:3px;background:#071524ed;border:1px solid #68899c;border-radius:6px}
    #v3dStage .atlas-transport[hidden]{display:none}
    #v3dStage .atlas-transport button{font:600 13px/1.15 system-ui;border:none;border-radius:3px;color:#d3ebff;background:#183147;min-height:34px;min-width:70px;cursor:pointer}
    #v3dStage .atlas-transport button:first-child{background:#f3ce79;color:#092131}
    #v3dStage .atlas-transport button:focus-visible{outline:2px solid white;outline-offset:2px}
    #v3dStage .w71bar:has(.atlas-transport:not([hidden])) .w71chap{margin-top:52px!important}
    #v3dStage .w71cap{overflow:auto;overscroll-behavior:contain}
    #v3dStage .w71pip[data-preparing]::after{content:'Preparing second view…';position:absolute;inset:0;display:grid;place-items:center;color:#bfe2fa;background:linear-gradient(150deg,#112f45,#0a1722);font:600 13px system-ui}
    @media(max-width:640px){#v3dStage .atlas-transport{left:8px;transform:none;top:19px}#v3dStage .atlas-transport button{min-width:63px}}
    html.atlas-warming #v3dLoading.done{visibility:visible!important;opacity:1!important;transition:none!important}`;
    D.head.append(style);
  }
  if (!supported) return;
  W.argusVoice = v => set(v == null ? !enabled : v);
  W.__agVoiceName = () => voice?.name || '';
  function activate(e) {
    if (activated || e.target?.closest?.('.chr-voice,[data-k="cap"]')) return;
    activated = true;
    hint();
    if (guided) line(guided);
    else {
      const el = visibleReplay();
      if (el) replay(el.textContent,el);
    }
  }
  for (const type of ['pointerdown','keydown','click']) W.addEventListener(type,e => {
    if (e.isTrusted) activate(e);
  },true);
  D.addEventListener('visibilitychange',() => {
    if (D.hidden) release();
    else if (!paused && current) speak();
  });
  W.addEventListener('pagehide',e => {
    parked=!!e.persisted;
    if(parked)release();else reset();
  });
  W.addEventListener('pageshow',e => {
    if(!e.persisted)return;
    parked=false;
    if(current&&!paused&&!held)speak();
  });
  D.addEventListener('click',e => {
    if (!e.isTrusted || guided) return;
    if (e.target.closest?.('#phaseList button,#misSeg button,#sceneSeg button,#mTrack,[data-phase],[data-scene]')) reset();
  },true);
  D.addEventListener('pointerdown',e => {
    if (!guided && e.target.closest?.('#mTrack,#mScrub')) reset();
  },true);
  const refresh = () => {
    try {
      if (pick() && voice && failed) failed = false;
      reflect();
    } catch {}
  };
  ss.addEventListener?.('voiceschanged',refresh);
  refresh();
  const css = D.createElement('style');
  css.textContent = '#v3dStage .cap.atlas-reading{opacity:1!important;visibility:visible}'+
    '#v3dStage .w71cap{font:500 clamp(13px,1.2vw,17px)/1.4 var(--f-body,system-ui);text-transform:none;letter-spacing:.01em;text-wrap:pretty;max-width:min(740px,88%);background:rgba(4,14,25,.9)}'+
    '@media(max-width:640px){#v3dStage .w71cap{font-size:12.5px;line-height:1.27;max-width:94%;max-height:55%;padding:5px 8px}}';
  D.head.append(css);
  function button() {
    const bar = D.querySelector('nav.chr-bar');
    const ref = bar?.querySelector('.chr-snd') || bar?.querySelector('.chr-brand');
    if (!ref) return false;
    if (!bar.querySelector('.chr-voice')) {
      const b = D.createElement('button');
      b.type = 'button';
      b.className = 'chr-btn chr-voice';
      b.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 4.5h14v8.5H9.2L5.4 16v-3H3z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M6.4 7.9h7.2M6.4 10.4h4.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
      b.onclick = e => { e.stopPropagation(); set(!enabled); };
      ref.classList.contains('chr-snd') ? ref.after(b) : ref.before(b);
      reflect();
    }
    return true;
  }
  let tries = 0;
  if (!button()) {
    const id = setInterval(() => { if (button() || ++tries === 36) clearInterval(id); },250);
  }
})();

/* Use the existing vertex budget. Move intermediate rows onto planform
   corners so a uniformly sampled wing doesn't round off a kink or a tip. */
window.AtlasFinish = (() => {
  const seen = new WeakSet(), materials = new WeakSet(), textures = new WeakSet();
  let grain;
  function stations(outline, start, end, count, bunch) {
    const z = Array.from({length:count+1},(_,i) =>
      start + (end-start) * (bunch ? 1-(1-i/count)**1.4 : i/count));
    const knots = [...new Set(outline.map(p=>p[1]).filter(v=>v>start && v<end))].sort((a,b)=>a-b);
    if (knots.length >= count) return z;
    let last = 0;
    for (const [i,v] of knots.entries()) {
      let j = last + 1, limit = count - knots.length + i;
      while (j < limit && Math.abs(v-z[j+1]) < Math.abs(v-z[j])) ++j;
      // Two closely spaced corners can otherwise create a reversed triangle strip.
      for (let h=last+1; h<j; ++h) {
        if (z[h]<=z[h-1] || z[h]>=v) z[h]=z[h-1]+(v-z[h-1])/(j-h+1);
      }
      z[j] = v;
      last = j;
    }
    for (let j=last+1; j<count; ++j) if (z[j]<=z[j-1]) z[j]=z[j-1]+(end-z[j-1])/(count-j+1);
    return z;
  }

  // Blend the two normals along a UV seam, without welding UVs or rounding hard edges.
  function seam(g) {
    const a=g.attributes, n=a.normal, p=a.position, q=g.parameters;
    if (!n || !p || !q || !g.index || seen.has(g) || p.count>24000) return;
    seen.add(g);
    let rows=0, stride=0, step=1;
    switch(g.type) {
      case 'LatheGeometry':
        if (Math.abs(q.phiLength-2*Math.PI)>.0001) return;
        rows=q.points.length; step=rows; stride=1; break;
      case 'SphereGeometry':
        if (Math.abs(q.phiLength-2*Math.PI)>.0001) return;
        rows=q.heightSegments+1; stride=q.widthSegments+1; break;
      case 'CylinderGeometry': case 'ConeGeometry':
        if (Math.abs(q.thetaLength-2*Math.PI)>.0001 || q.radialSegments<10) return;
        rows=q.heightSegments+1; stride=q.radialSegments+1; break;
      case 'TorusGeometry':
        if (Math.abs(q.arc-2*Math.PI)>.0001) return;
        rows=q.radialSegments+1; stride=q.tubularSegments+1; break;
      case 'TubeGeometry': rows=q.tubularSegments+1; stride=q.radialSegments+1; break;
      default: return;
    }
    const offset = step===1 ? stride-1 : q.segments*step;
    if (!Number.isInteger(rows) || !Number.isInteger(stride) || !Number.isInteger(offset)) return;
    if ((rows-1)*stride+offset>=p.count) return;
    for (let i=0;i<rows;++i) {
      const j=i*stride, k=j+offset;
      if (Math.abs(p.getX(j)-p.getX(k))+Math.abs(p.getY(j)-p.getY(k))+Math.abs(p.getZ(j)-p.getZ(k))>1e-5) continue;
      const x=n.getX(j)+n.getX(k), y=n.getY(j)+n.getY(k), z=n.getZ(j)+n.getZ(k);
      const len=Math.hypot(x,y,z);
      if (len<1.94 || len>2.001) continue;
      n.setXYZ(j,x/len,y/len,z/len); n.setXYZ(k,x/len,y/len,z/len);
    }
    n.needsUpdate=true;
  }

  // A single mipmapped finish for plain paint. No external texture downloads.
  function paint(T) {
    if (grain) return grain;
    const N=64, bytes=new Uint8Array(N*N*4);
    let seed=902;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>16)/65536;
    for(let y=0;y<N;y++){
      const row=rand()*3;
      for(let x=0;x<N;x++) {
        const i=(y*N+x)*4, shade=233+row+rand()*18;
        bytes[i]=bytes[i+1]=bytes[i+2]=shade; bytes[i+3]=255;
      }
    }
    grain=new T.DataTexture(bytes,N,N);
    grain.wrapS=grain.wrapT=T.RepeatWrapping;
    grain.repeat.set(3,3);
    grain.magFilter=T.LinearFilter;
    grain.minFilter=T.LinearMipmapLinearFilter;
    grain.generateMipmaps=true;
    grain.needsUpdate=true;
    return grain;
  }

  function apply(T,scenes,renderer) {
    const light = window.W108?.on || window.__ARGUS_SOFT ||
      matchMedia('(pointer:coarse), (max-width:700px)').matches;
    const af=Math.min(light?2:4,renderer.capabilities.getMaxAnisotropy());
    for (const scene of [scenes].flat()) scene?.traverse(o=>{
      if (!o.isMesh || o.userData.noMeasure || !o.geometry?.attributes.position) return;
      const g=o.geometry;
      if (!o.isSkinnedMesh && !o.material?.flatShading) seam(g);
      const finish = m => {
        if (!m || materials.has(m)) return;
        materials.add(m);
        const map=m.map;
        if (map?.isTexture && !map.isVideoTexture && !map.isRenderTargetTexture &&
            !textures.has(map) && map.generateMipmaps && map.magFilter===T.LinearFilter) {
          textures.add(map);
          if (map.anisotropy<af) { map.anisotropy=af; map.needsUpdate=true; }
        }
        if (!m.isMeshStandardMaterial || m.transparent || m.wireframe || m.vertexColors ||
            m.emissive?.getHex() || m.flatShading || m.onBeforeCompile!==T.MeshStandardMaterial.prototype.onBeforeCompile) return;
        if (!map && !light && !m.userData.noGrime && T.MeshStandardMaterial.prototype.onBeforeCompile===T.Material.prototype.onBeforeCompile && g.attributes.uv && !m.bumpMap && !m.normalMap &&
            !m.roughnessMap && m.roughness>=.38 && m.metalness<.65 && m.color.g>.025) {
          m.map=paint(T);
          m.needsUpdate=true;
        }
        // Keep dark rubber diffuse. Preserve polished metal, cockpit glass and markings.
        if (!map && m.roughness>=.68 && Math.max(m.color.r,m.color.g,m.color.b)<.024 && m.metalness<.3) {
          m.metalness=.025;
          m.roughness=Math.max(.78,m.roughness);
        }
      };
      if (Array.isArray(o.material)) o.material.forEach(finish);
      else finish(o.material);
    });
  }
  return {stations,apply};
})();
