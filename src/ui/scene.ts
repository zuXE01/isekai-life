/** Smooth full-screen WebGL scenes, shared by the tarot pulls and the higher callings. */
export interface Events {
  reveal: () => void
  /** The device cannot draw the effect. Show the result without it. */
  fail: () => void
}

export interface Scene {
  fragment: string
  /** Bound in order to uF and uB. */
  textures: TexImageSource[]
  /** Hex colour for uniform A. */
  accent: string
  /** Seconds until the result is shown. */
  length: number
  /** Uniform H for a screen of this width over height. */
  half: (aspect: number) => [number, number]
}

export const loadImage = async (url: string) => {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}

/** Compiles a scene and returns a function that paints one moment of it. */
export function prepareScene(gl: WebGLRenderingContext, scene: Scene) {
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'],
    [gl.FRAGMENT_SHADER, scene.fragment],
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.bindAttribLocation(program, 0, 'a')
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const logs = (gl.getAttachedShaders(program) ?? []).map((shader) => gl.getShaderInfoLog(shader))
    throw Error([gl.getProgramInfoLog(program), ...logs].filter(Boolean).join(' ') || 'link failed')
  }
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
  const at = (name: string) => gl.getUniformLocation(program, name)
  scene.textures.forEach((source, slot) => {
    gl.activeTexture(gl.TEXTURE0 + slot)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source)
    gl.uniform1i(at(['uF', 'uB'][slot]), slot)
  })
  const [red, green, blue] = [1, 3, 5].map((i) => parseInt(scene.accent.slice(i, i + 2), 16) / 255)
  gl.uniform3f(at('A'), red, green, blue)
  const uR = at('R'), uH = at('H'), uT = at('T')
  return (time: number, w: number, h: number) => {
    gl.viewport(0, 0, w, h)
    gl.uniform2f(uR, w, h)
    gl.uniform2f(uH, ...scene.half(w / h))
    gl.uniform1f(uT, time)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}

/** Plays a scene on a canvas and keeps it alive until stop(). Returns null without WebGL. */
export function playScene(canvas: HTMLCanvasElement, load: () => Promise<Scene>, on: Events) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false })
  if (!gl) return null
  let frame = 0, stopped = false, failed = false, revealed = false, time = 0, skipped = false, last = 0, slow = 0, scale = 1
  const fail = () => {
    if (stopped || failed) return
    failed = true
    cancelAnimationFrame(frame)
    on.fail()
  }
  const start = async () => {
    const scene = await load()
    if (stopped) return
    const draw = prepareScene(gl, scene)
    const tick = (now: number) => {
      if (stopped || failed) return
      // A weak phone gets a softer picture instead of a jerky one.
      if (last && time > .3 && now - last > 26) {
        if (++slow > 7 && scale > .5) { scale *= .85; slow = 0 }
      } else slow = Math.max(0, slow - .5)
      time += last ? Math.min((now - last) / 1000, .05) : 0
      if (skipped) time = Math.max(time, scene.length)
      last = now
      const ratio = Math.min(devicePixelRatio || 1, 1.75) * scale
      const w = Math.max(1, Math.round(canvas.clientWidth * ratio)), h = Math.max(1, Math.round(canvas.clientHeight * ratio))
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
      draw(time, w, h)
      if (time >= scene.length && !revealed) { revealed = true; on.reveal() }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  }
  canvas.addEventListener('webglcontextlost', fail)
  start().catch(fail)
  return {
    skip() { skipped = true },
    stop() {
      stopped = true
      cancelAnimationFrame(frame)
      canvas.removeEventListener('webglcontextlost', fail)
    },
  }
}
