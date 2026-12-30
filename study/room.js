import {THREE} from './kit.js';
// Pegasus studio probes are generated on the active WebGL context only.
export function softboxes(renderer){
 const pm=new THREE.PMREMGenerator(renderer),envs={},targets=[];
    const soft = (x, y, z, w, hh, i, t = 1, e = .3) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.ShaderMaterial({ side: 2, transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Vector3(i * (2 - t), i * (1.5 - .5 * t), i * t) }, e: { value: new THREE.Vector2(Math.min(.5, e * hh / w * 2 + .04), e) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform vec2 e;varying vec2 u;void main(){vec2 k=smoothstep(vec2(0.),e,u)*smoothstep(vec2(0.),e,1.-u);gl_FragColor=vec4(c*k.x*k.y,k.x*k.y);}' })); q.position.set(x, y, z); q.lookAt(0, 0, 0); return q; };
    const room = (top, hor, flr, side) => { const s = new THREE.Scene(), g = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { a: { value: new THREE.Vector3(...top) }, b: { value: new THREE.Vector3(...hor) }, c: { value: new THREE.Vector3(...flr) } }, vertexShader: 'varying vec3 d;void main(){d=position/30.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 a,b,c;varying vec3 d;void main(){gl_FragColor=vec4(d.y>0.?mix(b,a,smoothstep(0.,.75,d.y)):mix(b,c,smoothstep(0.,.14,-d.y)),1.);}' })); s.add(g); for (const q of side) s.add(soft(...q)); const target=pm.fromScene(s,0,.1,100,{size:512});
     targets.push(target);
     for(const mesh of s.children){mesh.geometry.dispose();mesh.material.dispose()}
     return target.texture; };
    envs.night = room([.012, .016, .024], [.07, .085, .115], [.01, .012, .016], [[0, 10, .4, 22, 3.4, 8, 1, .42], [0, 7.2, 9.5, 24, .5, 26, 1.04, .4], [0, 7.2, -9.5, 24, .5, 26, 1.04, .4], [1, 2.1, 15, 25, 1.5, 1.7, 1.12, .5], [1, 2.1, -15, 25, 1.5, 1.7, 1.12, .5], [17, 5, 0, 7, 2.2, 6, 1, .4], [-17, 4.5, 0, 9, 2.2, 5, 1.1, .4]]);
    envs.day = room([1.15, 1.17, 1.2], [.66, .68, .71], [.34, .35, .37], [[0, 10, .4, 22, 3.4, 7, 1, .4], [0, 6.6, 10, 25, 1.1, 10, 1, .4], [0, 6.6, -10, 25, 1.1, 10, 1, .4], [0, 1, 14, 26, 1, .1, 1, .3], [0, 1, -14, 26, 1, .1, 1, .3], [17, 5, 0, 8, 3, 4, 1, .4], [-17, 5, 0, 8, 3, 4, 1, .4]]);
 pm.dispose();
 return {night:envs.night,day:envs.day,dispose(){for(const t of targets)t.dispose()}}
}
