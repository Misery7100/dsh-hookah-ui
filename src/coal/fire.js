import { lung } from './figure.js'
// Spec 0048 row 1: fire at the foot of the coal, licking up its sides: rays through the same skewed space the block is drawn in.
const BOX = [-20, 10, 128, 94], FS = `#version 300 es
precision highp float; out vec4 o; uniform vec2 R; uniform float T, A, O; uniform vec4 M; uniform vec3 C[4]; // M: soot, blue, how white the core gets, how tall. C: edge, outer, middle, core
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
// The way round the coal's foot, 0 to 336, from the front's left corner to the right.
float way(vec2 q){ vec2 c = clamp(q, 0., 84.); float f = c.y, r = 84.-c.x, b = 84.-c.y, l = c.x, m = min(min(f, r), min(b, l));
  return m == f ? c.x : m == r ? 84.+c.y : m == b ? 252.-c.x : 336.-c.y; }
float n1(float x, float y){ return ns(vec3(x*7.3, y, x*3.1)); }
// Flames like a candle's, one beside the other and joined at the foot. x: how deep inside, y: how far up its own flame.
vec2 flames(float s, float h, float most){
  const float L = 14.; float at = floor(s/L), sum = 0., v = 0., all = 0.;
  for(float i=-1.; i<=1.; i++){
    float k = mod(at+i, 24.), seed = hash(vec3(k, 3., 7.));
    float H = most*(.2+.8*pow(smoothstep(.15, .8, n1(k+1., T*(.38+.2*seed)+seed*40.)), 1.4))*(.93+.07*sin(T*(5.+3.*seed)+seed*30.)), u = h/H;
    float c = (at+i+.5+(seed-.5)*.8)*L + (n1(k+31., T*.7-h*.035)-.5)*17.*u*min(u, 1.3), wide = L*(.54+.3*seed)*(.72+.4*min(H/most, 1.));
    float e = u < 1. ? pow(1.-u, .62)*(.82+.75*u) : 1.-u, d = e-abs(s-c)/wide, g = exp(d*6.);
    sum += g; v += u*g; all += g; }
  float low = .34-h/(most*.34), g = exp(low*6.); sum += g; v += min(h/(most*.5), 1.)*g; all += g; // a low layer that joins them
  return vec2(log(sum)/6.-.06, v/all); }
void main(){
  vec2 uv = gl_FragCoord.xy/R; vec2 p = vec2(${BOX[0]}., ${BOX[1]}.) + vec2(uv.x, 1.-uv.y)*vec2(${BOX[2] - BOX[0]}., ${BOX[3] - BOX[1]}.);
  vec3 em = vec3(0.); const float dz=1.1; float jit=hash(vec3(gl_FragCoord.xy, 1.))*dz, on = smoothstep(0., .9, A);
  for(float z=-13.+jit; z<94.; z+=dz){
    vec2 s = p - z*S; float h = 83. - s.y; if(h < 0.) break;
    vec2 q = vec2(s.x, z); float o1 = off(q, s.y), most = mix(31., 45., corner(q))*(.12+.88*A)*M.w;
    if(o1 < 0. && s.y > 0.){ // the coal: the fire's light falls on it, warm above, blue at the foot
      float l = h/most; em += (C[1]*M.x*.26*exp(-l*l*1.1) + C[0]*M.y*.13*exp(-l*l*5.))*on; break; }
    if(h > most*1.35+6. || o1 > 13.) continue;
    vec2 fl = flames(way(q), h, most); float d = fl.x, u = fl.y;
    float to = (o1-1.8)/(3.6*(1.-.45*min(u, 1.))), near = exp(-to*to), w = near*dz*mix(.2, .05, smoothstep(-2., 9., z));
    // Halo: light in the air around the flame.
    em += mix(C[0]*M.y, C[1]*M.x, smoothstep(.1, .5, u))*exp(-max(-d, 0.)*3.2)*exp(-max(o1, 0.)*.24)*dz*.004*on;
    if(d <= 0.) continue;
    // Blue: gas that burns clean, a thin skin low on the outside and the foot itself.
    float skin = smoothstep(0., .24, d)*(1.-smoothstep(.16, .72, d))*(1.-smoothstep(.3, .92, u)), foot = smoothstep(0., .2, d)*(1.-smoothstep(.03, .3, u)) + .42*smoothstep(0., .4, d)*(1.-smoothstep(.3, 1., u));
    // Soot: glows above the clear zone at the foot; hottest in the middle, orange where it cools.
    float soot = smoothstep(.0, .42, d)*smoothstep(.06, .4, u), hot = smoothstep(.1, .85, d)*smoothstep(.1, .45, u);
    vec3 c = mix(mix(C[1], C[2], smoothstep(0., .5, hot)), C[3], smoothstep(.4, .95, hot)*M.z);
    em += (C[0]*M.y*(skin*1.7*(1.-.8*soot*M.x)+foot*.7*(1.-soot*M.x)) + c*M.x*soot*(.8+1.4*hot*M.z))*w*on;
  }
  vec3 col = 1.-exp(-em*1.6); float a = max(col.r, max(col.g, col.b)); o = vec4(col, a)*O;
}`
let gl, un, tries = 3
function start() {
  const c = document.createElement('canvas'); gl = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!gl) return false
  const pr = gl.createProgram(); for (const [k, src] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position=vec4(p*2.-1.,0,1); }'], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(pr, s) }
  gl.linkProgram(pr); gl.useProgram(pr); un = Object.fromEntries(['R', 'T', 'A', 'O', 'M', 'C'].map(n => [n, gl.getUniformLocation(pr, n)])); return true
}
// Its colours: the edge that burns clean, then soot from the outside to the middle. A failure burns red.
const rgb = colours => colours.flatMap(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255))
const CALM = rgb(['#2f63e0', '#d8743f', '#f3a763', '#ffdcae']), RED = rgb(['#7a1a20', '#d23a30', '#f0745c', '#ffc0a8'])
const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u)
/** What the fire looks like for a pose: clear and low along his foot; on a draw it rises, with a trace of orange. */
export const look = ({ heat = 0, red = 0 }) => {
  const u = lung(heat), [soot, blue, core, tall, clear] = mix([.05 + .22 * u, .8 + .15 * u, .1, .5 + .32 * u, .55 + .3 * u], [.7, .8, .3, .9, .8], red)
  return { mix: [soot, blue, core, tall], clear, tones: mix(CALM, RED, red) }
}
/** Lays the fire over one drawn figure. It moves, tilts and shakes with him. @returns {false | undefined} false: there can be no fire here. */
export function burn(svg, pose, t) {
  const { flame = 0, x = 0, y = 0, rot = 0, squash = 0, pivot = [0, 0] } = pose
  let c = svg.nextElementSibling; if (!c || c.tagName !== 'CANVAS') { c = document.createElement('canvas'); svg.after(c) }
  if (flame < .02) { c.hidden = true; return } 
  // The graphics may go away, as after a sleep of the computer: a new start then, a few times. Without them he has no flames.
  if (gl?.isContextLost()) gl = tries-- > 0 ? undefined : null
  if (gl === undefined) try { if (!start()) gl = null } catch { gl = null }
  if (!gl) { c.hidden = true; return false }
  // Not laid out, as behind a question on a phone.
  if (!svg.getScreenCTM()) return
  const m = svg.getScreenCTM(), box = svg.parentElement.getBoundingClientRect(), k = m.a, dpr = Math.min(2, devicePixelRatio || 1)
  const { mix: how, tones, clear } = look(pose), w = (BOX[2] - BOX[0]) * k, h = (BOX[3] - BOX[1]) * k, W = Math.round(Math.min(420, w * dpr)), H = Math.round(W * h / w)
  const left = (BOX[0] - 51) * k, top = (BOX[1] - 82) * k, px = v => `${v * k}px`
  c.hidden = false; c.style.cssText = `left:${left + m.e - box.left}px;top:${top + m.f - box.top}px;width:${w}px;height:${h}px;transform-origin:${-left}px ${-top}px;transform:translate(${px(x + pivot[0])},${px(y + pivot[1])}) rotate(${rot}deg) translate(${px(-pivot[0])},${px(-pivot[1])}) scale(${1 + squash * .5},${1 - squash})`
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H }
  if (gl.canvas.width !== W || gl.canvas.height !== H) { gl.canvas.width = W; gl.canvas.height = H }
  gl.viewport(0, 0, W, H); gl.uniform2f(un.R, W, H); 
  // ponytail: after 100 minutes of one fire it jumps once; more seconds would cost the shader's precision.
  gl.uniform1f(un.T, t * .6 % 3600); gl.uniform1f(un.O, clear); gl.uniform1f(un.A, flame); gl.uniform4fv(un.M, how); gl.uniform3fv(un.C, tones); gl.drawArrays(gl.TRIANGLES, 0, 3)
  const g = c.getContext('2d'); g.clearRect(0, 0, W, H); g.drawImage(gl.canvas, 0, 0)
}
