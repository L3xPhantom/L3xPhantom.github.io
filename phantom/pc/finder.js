// The logic of the page "Find my PC", without the page: launcher/tests/site-pc.test.mjs tries it.

/** Cards to pick from before anybody has sent a result for them. Phantom is made for NVIDIA RTX. */
export const CARDS = [
  'RTX 5090', 'RTX 5080', 'RTX 5070 Ti', 'RTX 5070', 'RTX 5060 Ti 16 GB', 'RTX 5060 Ti 8 GB', 'RTX 5060', 'RTX 5050',
  'RTX 4090', 'RTX 4080 SUPER', 'RTX 4080', 'RTX 4070 Ti SUPER', 'RTX 4070 Ti', 'RTX 4070 SUPER', 'RTX 4070', 'RTX 4060 Ti 16 GB', 'RTX 4060 Ti 8 GB', 'RTX 4060',
  'RTX 3090 Ti', 'RTX 3090', 'RTX 3080 Ti', 'RTX 3080', 'RTX 3070 Ti', 'RTX 3070', 'RTX 3060 Ti', 'RTX 3060 12 GB', 'RTX 3060 8 GB', 'RTX 3050',
  'RTX 2080 Ti', 'RTX 2080 SUPER', 'RTX 2080', 'RTX 2070 SUPER', 'RTX 2070', 'RTX 2060 SUPER', 'RTX 2060',
]
export const PROCESSORS = [
  'Ryzen 9 9950X3D', 'Ryzen 9 9950X', 'Ryzen 9 9900X', 'Ryzen 7 9800X3D', 'Ryzen 7 9700X', 'Ryzen 5 9600X',
  'Ryzen 5 8400F', 'Ryzen 9 7950X3D', 'Ryzen 9 7950X', 'Ryzen 9 7900X', 'Ryzen 7 7800X3D', 'Ryzen 7 7700X', 'Ryzen 7 7700', 'Ryzen 5 7600X', 'Ryzen 5 7600', 'Ryzen 5 7500F',
  'Ryzen 9 5950X', 'Ryzen 9 5900X', 'Ryzen 7 5800X3D', 'Ryzen 7 5800X', 'Ryzen 7 5700X3D', 'Ryzen 7 5700X', 'Ryzen 5 5600X3D', 'Ryzen 5 5600X', 'Ryzen 5 5600',
  'Ryzen 7 3700X', 'Ryzen 5 3600',
  'Core Ultra 9 285K', 'Core Ultra 7 265K', 'Core Ultra 5 245K',
  'Core i9-14900K', 'Core i7-14700K', 'Core i5-14600K', 'Core i5-14400F', 'Core i9-13900K', 'Core i7-13700K', 'Core i5-13600K', 'Core i5-13400F',
  'Core i9-12900K', 'Core i7-12700K', 'Core i5-12600K', 'Core i5-12400F', 'Core i7-11700K', 'Core i5-11400F', 'Core i7-10700K', 'Core i5-10400F',
]

const number = (v, most) => typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= most
const words = (v) => typeof v === 'string' && v.trim() !== '' && v.length <= 60

/** Only whole results: a row with something missing is left out, not guessed. */
export function usable(rows) {
  return (Array.isArray(rows) ? rows : []).filter((r) => r && ['gpu', 'cpu', 'version', 'screen', 'upscaler', 'console'].every((k) => words(r[k]))
    && number(r.fps, 1000) && number(r.low1, 1000) && r.low1 <= r.fps && number(r.ram, 1024))
}

/** What has to be the same before two results may stand side by side. */
export const picture = (r) => [r.screen, r.upscaler, r.console].join(' · ')

const versionNumber = (v) => v.replace(/^v/, '').split('.').reduce((n, part) => n * 1000 + (parseInt(part, 10) || 0), 0)
const mean = (list) => list.reduce((sum, v) => sum + v, 0) / list.length

/** Results of the same card, processor, version and picture become one, the average of them all. Newest version first, then the fastest. */
export function grouped(rows) {
  const groups = new Map()
  for (const r of rows) {
    const key = [r.gpu, r.cpu, r.version, picture(r)].join('|')
    groups.set(key, [...(groups.get(key) ?? []), r])
  }
  return [...groups.values()]
    .map((of) => ({ ...of[0], ram: [...new Set(of.map((r) => r.ram))].sort((a, b) => a - b), fps: mean(of.map((r) => r.fps)), low1: mean(of.map((r) => r.low1)), count: of.length }))
    .sort((a, b) => versionNumber(b.version) - versionNumber(a.version) || b.fps - a.fps)
}

/** What is known of a PC: its own results, or those of the same card beside other processors. Never an estimate. */
export function find(rows, gpu, cpu) {
  const same = rows.filter((r) => r.gpu === gpu)
  const own = same.filter((r) => r.cpu === cpu)
  return { own: grouped(own), near: own.length ? [] : grouped(same) }
}

/** The names for a list: those somebody measured first, then the others. */
export function names(rows, key, known) {
  const measured = [...new Set(rows.map((r) => r[key]))].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
  return { measured, others: known.filter((name) => !measured.includes(name)) }
}
