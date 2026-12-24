/**
 * Turnos de "Nosotros". Primero el ser, luego su mundo; después, en fila, la mano, los retratos y el fondo líquido.
 * Cada cosa se prepara sola y mientras nadie baja por la página, para no frenar lo que se está viendo.
 */
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

let open = () => {}
let line: Promise<unknown> = Promise.resolve()
let hurry = false
let moved = 0
const onScroll = () => { moved = performance.now() }

/** Espera a que la página lleve un momento quieta (o a que ya haga falta lo que sigue). */
async function calm() {
  await sleep(120)
  while (!hurry && performance.now() - moved < 350) await sleep(120)
}

export const stage = {
  /** La entrada tapa la pantalla: lo que hay debajo no necesita dibujarse. */
  covered: false,
  /** Empieza la entrada: los demás hacen fila. */
  begin() {
    hurry = false
    line = new Promise<void>((r) => { open = r })
    stage.covered = true
    window.addEventListener('scroll', onScroll, { passive: true })
  },
  /** La entrada ya no necesita la máquina para ella sola. */
  release() { open() },
  /** Se acerca el final del recorrido: que nadie espere más. */
  rush() { hurry = true; open() },
  end() {
    stage.covered = false
    window.removeEventListener('scroll', onScroll)
    stage.rush()
  },
  /** Pone un trabajo en la fila; empieza cuando terminan los anteriores. */
  next<T>(job: () => T | Promise<T>): Promise<T> {
    const done = line.then(calm).then(job)
    line = done.catch(() => {})
    return done
  },
}
