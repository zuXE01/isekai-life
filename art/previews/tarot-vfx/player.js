import { LENGTH, common, effects, main } from './effects.js'

const ACCENTS = __ACCENTS__

function drawBack() {
  const c = Object.assign(document.createElement('canvas'), { width: 580, height: 1000 }), g = c.getContext('2d')
  const bg = g.createRadialGradient(290, 500, 20, 290, 500, 620)
  bg.addColorStop(0, '#23212b'); bg.addColorStop(1, '#0a090d'); g.fillStyle = bg; g.fillRect(0, 0, 580, 1000)
  g.strokeStyle = '#b9b4a8'; g.lineWidth = 3; g.strokeRect(21, 21, 538, 958); g.lineWidth = 1; g.strokeRect(30, 30, 520, 940)
  g.save(); g.translate(290, 500)
  for (let i = 0; i < 48; i++) { g.rotate(Math.PI / 24); g.globalAlpha = i % 2 ? .22 : .5; g.beginPath(); g.moveTo(0, i % 2 ? 150 : 135); g.lineTo(0, i % 6 ? 200 : 232); g.stroke() }
  g.globalAlpha = .75; g.lineWidth = 2
  for (const r of [126, 206, 214]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke() }
  g.globalAlpha = .55
  for (let k = 0; k < 2; k++) for (const s of [1, -1]) { g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI * 2 / 3 + (s > 0 ? 0 : Math.PI) + k * Math.PI / 6; g.lineTo(Math.sin(a) * 124, Math.cos(a) * 124) } g.stroke() }
  g.globalAlpha = 1; g.fillStyle = '#d9d4c7'
  for (let i = 0; i < 8; i++) { const l = i % 2 ? 44 : 104; g.save(); g.rotate(i * Math.PI / 4); g.beginPath(); g.moveTo(0, -l); g.lineTo(9, -9); g.lineTo(0, 0); g.lineTo(-9, -9); g.fill(); g.restore() }
  g.restore(); g.lineWidth = 2; g.globalAlpha = .7
  for (const [x, y] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { g.save(); g.translate(290 + x * 260, 500 + y * 470); g.scale(-x, -y); g.beginPath(); g.moveTo(0, 90); g.quadraticCurveTo(8, 8, 90, 0); g.moveTo(14, 60); g.quadraticCurveTo(20, 20, 60, 14); g.stroke(); g.beginPath(); g.moveTo(20, 20); g.lineTo(62, 78); g.lineTo(78, 62); g.closePath(); g.stroke(); g.restore() }
  g.globalAlpha = .4; g.lineWidth = 1
  for (const y of [-1, 1]) for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(290, 500 + y * (300 + i * 26), 34 - i * 6, 0, 7); g.stroke() }
  return c
}

export function createPlayer(canvas, cards) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: true })
  if (!gl) return null
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
  const tex = (src) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t)
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); return t
  }
  const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s }
  const vs = compile(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')
  const back = tex(drawBack()), ready = {}
  async function prepare(id) {
    if (ready[id]) return ready[id]
    const pr = gl.createProgram(); gl.attachShader(pr, vs)
    gl.attachShader(pr, compile(gl.FRAGMENT_SHADER, common + effects[id][2] + main))
    gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr)
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr))
    const img = new Image(); img.src = cards[id]; await img.decode()
    return ready[id] = { pr, front: tex(img), u: Object.fromEntries(['R', 'H', 'T', 'uF', 'uB', 'A'].map((n) => [n, gl.getUniformLocation(pr, n)])) }
  }
  function draw({ pr, front, u }, id, t) {
    const dpr = Math.min(devicePixelRatio || 1, 1.75) * scale, w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr)
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    gl.viewport(0, 0, w, h); gl.useProgram(pr); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    const hy = Math.min(.70, (w / h) * .84 / .58)
    gl.uniform2f(u.R, w, h); gl.uniform2f(u.H, hy * .58, hy); gl.uniform1f(u.T, t); gl.uniform3fv(u.A, ACCENTS[id])
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, front); gl.uniform1i(u.uF, 0)
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, back); gl.uniform1i(u.uB, 1)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  let run = 0, scale = 1
  return {
    prepare, length: LENGTH,
    async still(id, t) { run++; draw(await prepare(id), id, t) },
    async play(id, { speed = () => 1, onEnd, onTime } = {}) {
      const mine = ++run, item = await prepare(id); let t = 0, last = 0, ended = false, slow = 0
      const tick = (now) => {
        if (mine !== run) return
        // a weak phone gets a softer picture instead of a jerky one
        if (last && t > .3 && now - last > 26) { if (++slow > 7 && scale > .5) { scale *= .85; slow = 0 } } else slow = Math.max(0, slow - .5)
        t += last ? Math.min((now - last) / 1000, .05) * speed() : 0; last = now
        draw(item, id, t); onTime?.(t)
        if (t > LENGTH && !ended) { ended = true; onEnd?.() }
        requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    },
  }
}
