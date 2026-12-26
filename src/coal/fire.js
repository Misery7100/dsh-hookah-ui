// Spec 0048 row 1: fire at the foot of the coal, licking up its sides: rays through the same skewed space the block is drawn in.
const BOX = [-20, 10, 128, 94], FS = `#version 300 es
precision highp float; out vec4 o; uniform vec2 R; uniform float T, A;
const vec2 S = vec2(.25, -.17857);
float hash(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float ns(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
// How far a point is outside the block. Its foot is worn away at both sides, so the walls lean in there.
float off(vec2 q, float y){
  float l = 9.*smoothstep(70., 84., y), r = 84.-8.*smoothstep(68., 83., y);
  vec2 d = max(vec2(l-q.x, -q.y), vec2(q.x-r, q.y-84.)); return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
// 0 in the middle of a side, 1 at the upright corners: the heat is there first, and the fire highest.
float corner(vec2 q){ vec2 c = clamp(abs(q-42.)/42., 0., 1.); float m = min(c.x, c.y); return 1.-exp(-m*m*2.2); }
float lick(vec2 q){ return smoothstep(.22, .78, ns(vec3(q*.1+3., T*.6))*.75 + ns(vec3(q*.2, T*1.))*.25); }
float high(vec2 q){ float c = corner(q); // soft from the low middle to the corners
  return mix(13., 29., c)*(.12+.88*A)*(.45+.75*lick(q)); }
vec3 ramp(float w){ // our tones, cold to hot
  vec3 a=vec3(.486,.208,.153), b=vec3(.867,.435,.263), c=vec3(.976,.741,.525), d=vec3(1.,.93,.78);
  return w<.34 ? mix(a,b,w/.34) : w<.72 ? mix(b,c,(w-.34)/.38) : mix(c,d,(w-.72)/.28); }
void main(){
  vec2 uv = gl_FragCoord.xy/R; vec2 p = vec2(${BOX[0]}., ${BOX[1]}.) + vec2(uv.x, 1.-uv.y)*vec2(${BOX[2] - BOX[0]}., ${BOX[3] - BOX[1]}.);
  float sum=0., skin=0.; const float dz=1.1; float jit=hash(vec3(gl_FragCoord.xy, 1.))*dz;
  for(float z=-9.+jit; z<94.; z+=dz){
    vec2 s = p - z*S; float h = 83. - s.y; if(h < 0.) break;
    vec2 q = vec2(s.x, z); float o1 = off(q, s.y);
    if(o1 < 0. && s.y > 0.){ // the ray has met the coal: here the flame lies on its skin
      float H = high(q)*1.15; skin = exp(-pow(max(h, 0.)/H, 2.)*1.6)*(.65+.35*lick(q+vec2(0., h*.3))); break; }
    if(h > 62. || o1 > 9.) continue;
    float H = high(q), up = h/H; if(up > 1.6) continue;
    // Hot air clings to the wall and pulls the tips inwards and about.
    float sway = (ns(vec3(q*.07, h*.06-T*.9).xzy)-.5)*7.*up; vec2 r = q + vec2(sway, sway*.4);
    float t = ns(vec3(r.x*.15, h*.06-T*1.15, r.y*.15))*.78 + ns(vec3(r.x*.26, h*.12-T*1.9, r.y*.26))*.22;
    float d = 1. - up + (t-.5)*1.25*smoothstep(.05, .7, up), near = exp(-pow((o1-1.6)/(3.3*(1.-.5*min(up, 1.))), 2.));
    sum += smoothstep(0., 1.25, d)*near*dz*mix(.21, .05, smoothstep(-2., 9., z))*(.6+.5*t)*smoothstep(0., .9, A);
  }
  float w = 1.-exp(-sum), a = smoothstep(0., .62, w)*.72; vec3 col = ramp(clamp(.26+w*.66, 0., skin > 0. ? .84 : .52));
  float g = skin*.34*smoothstep(0., 1., A);
  vec3 pre = col*a + ramp(.3+.3*skin)*g*(1.-a); o = vec4(pre, a+g*(1.-a));
}`
let gl, un, tries = 3
function start() {
  const c = document.createElement('canvas'); gl = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!gl) return false
  const pr = gl.createProgram(); for (const [k, src] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position=vec4(p*2.-1.,0,1); }'], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(pr, s) }
  gl.linkProgram(pr); gl.useProgram(pr); un = Object.fromEntries(['R', 'T', 'A'].map(n => [n, gl.getUniformLocation(pr, n)])); return true
}
// Lays the fire over one drawn figure.
export function burn(svg, { flame = 0, t = 0 }) {
  let c = svg.nextElementSibling; if (!c || c.tagName !== 'CANVAS') { c = document.createElement('canvas'); svg.after(c) }
  if (flame < .02) { c.hidden = true; return } 
  // The graphics may go away, as after a sleep of the computer: a new start then, a few times. Without them he has no flames.
  if (gl?.isContextLost()) gl = tries-- > 0 ? undefined : null
  if (gl === undefined) try { if (!start()) gl = null } catch { gl = null }
  if (!gl) { c.hidden = true; return }
  // Not laid out, as behind a question on a phone.
  if (!svg.getScreenCTM()) return
  const m = svg.getScreenCTM(), box = svg.parentElement.getBoundingClientRect(), k = m.a, dpr = Math.min(2, devicePixelRatio || 1)
  const w = (BOX[2] - BOX[0]) * k, h = (BOX[3] - BOX[1]) * k, W = Math.round(Math.min(420, w * dpr)), H = Math.round(W * h / w)
  c.hidden = false; c.style.cssText = `left:${(BOX[0] - 51) * k + m.e - box.left}px;top:${(BOX[1] - 82) * k + m.f - box.top}px;width:${w}px;height:${h}px`
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H }
  if (gl.canvas.width !== W || gl.canvas.height !== H) { gl.canvas.width = W; gl.canvas.height = H }
  gl.viewport(0, 0, W, H); gl.uniform2f(un.R, W, H); gl.uniform1f(un.T, t % 600); gl.uniform1f(un.A, flame); gl.drawArrays(gl.TRIANGLES, 0, 3)
  const g = c.getContext('2d'); g.clearRect(0, 0, W, H); g.drawImage(gl.canvas, 0, 0)
}
