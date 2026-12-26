/* Glow pass for the 3D views: render to an HDR buffer, pull out the bright parts,
   blur them at three sizes and add them back. Tone mapping happens in the last step. */
import * as THREE from './vendor/three.module.min.js';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const BRIGHT = `uniform sampler2D t; uniform vec2 px; uniform float cut; varying vec2 vUv;
void main(){
  vec3 c = (texture2D(t, vUv + px*vec2(-1.,-1.)).rgb + texture2D(t, vUv + px*vec2(1.,-1.)).rgb +
            texture2D(t, vUv + px*vec2(-1.,1.)).rgb + texture2D(t, vUv + px*vec2(1.,1.)).rgb) * 0.25;
  float l = max(c.r, max(c.g, c.b));
  float k = smoothstep(cut, cut + 0.6, l);
  gl_FragColor = vec4(min(c, vec3(6.0)) * k, 1.0);
}`;
const BLUR = `uniform sampler2D t; uniform vec2 dir; varying vec2 vUv;
void main(){
  vec3 s = texture2D(t, vUv).rgb * 0.227027;
  s += (texture2D(t, vUv + dir*1.3846).rgb + texture2D(t, vUv - dir*1.3846).rgb) * 0.316216;
  s += (texture2D(t, vUv + dir*3.2308).rgb + texture2D(t, vUv - dir*3.2308).rgb) * 0.070270;
  gl_FragColor = vec4(s, 1.0);
}`;
const MIX = `uniform sampler2D t, b1, b2, b3; uniform float str; varying vec2 vUv;
void main(){
  vec3 c = texture2D(t, vUv).rgb;
  c += (texture2D(b1, vUv).rgb * 0.55 + texture2D(b2, vUv).rgb * 0.35 + texture2D(b3, vUv).rgb * 0.3) * str;
  vec2 d = vUv - 0.5;
  c *= 1.0 - dot(d, d) * 0.32;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function createBloom(renderer, { strength = 0.75, cut = 1.0 } = {}) {
  if (!renderer.capabilities.isWebGL2) return { render: (s, c) => renderer.render(s, c), dispose() {} };
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false;
  const qs = new THREE.Scene(); qs.add(quad);
  const mat = (fs, uniforms) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, toneMapped: fs === MIX });
  const bright = mat(BRIGHT, { t: { value: null }, px: { value: new THREE.Vector2() }, cut: { value: cut } });
  const blur = mat(BLUR, { t: { value: null }, dir: { value: new THREE.Vector2() } });
  const mix = mat(MIX, { t: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, str: { value: strength } });
  const rt = (w, h, extra) => new THREE.WebGLRenderTarget(w, h, Object.assign({ type: THREE.HalfFloatType, depthBuffer: false }, extra));
  const main = rt(2, 2, { depthBuffer: true, samples: 4 });
  const lv = [0, 1, 2].map(() => ({ a: rt(2, 2), b: rt(2, 2) }));
  const size = new THREE.Vector2(); let W = 0, H = 0;
  const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(qs, cam); };
  function fit() {
    renderer.getDrawingBufferSize(size);
    if (size.x === W && size.y === H) return;
    W = size.x; H = size.y; main.setSize(W, H);
    lv.forEach((l, i) => { const w = Math.max(2, W >> (i + 1)), h = Math.max(2, H >> (i + 1)); l.a.setSize(w, h); l.b.setSize(w, h); });
  }
  return {
    render(scene, camera) {
      fit();
      renderer.setRenderTarget(main); renderer.render(scene, camera);
      let src = main.texture, sw = W, sh = H;
      lv.forEach((l, i) => {
        bright.uniforms.t.value = src; bright.uniforms.px.value.set(0.5 / sw, 0.5 / sh); bright.uniforms.cut.value = i ? 0 : cut; pass(bright, l.a);
        const w = l.a.width, h = l.a.height;
        blur.uniforms.t.value = l.a.texture; blur.uniforms.dir.value.set(1 / w, 0); pass(blur, l.b);
        blur.uniforms.t.value = l.b.texture; blur.uniforms.dir.value.set(0, 1 / h); pass(blur, l.a);
        src = l.a.texture; sw = w; sh = h;
      });
      mix.uniforms.t.value = main.texture; mix.uniforms.b1.value = lv[0].a.texture; mix.uniforms.b2.value = lv[1].a.texture; mix.uniforms.b3.value = lv[2].a.texture;
      pass(mix, null);
    },
    dispose() { [main, ...lv.flatMap(l => [l.a, l.b])].forEach(t => t.dispose()); [bright, blur, mix].forEach(m => m.dispose()); quad.geometry.dispose(); }
  };
}
