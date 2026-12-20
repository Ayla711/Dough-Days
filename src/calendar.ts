export const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
export const skies = ['Sunny', 'Cloudy', 'Rainy', 'Snowy'] as const
export type Sky = (typeof skies)[number]
export type Settings = { month: number | null; sky: Sky }

// A null month keeps following the local calendar, even across New Year.
export function settings(saved: string | null): Settings {
  try {
    const data = JSON.parse(saved || '{}')
    return {
      month: Number.isInteger(data?.month) && data.month >= 1 && data.month <= 12 ? data.month : null,
      sky: skies.includes(data?.sky) ? data.sky : 'Sunny',
    }
  } catch {
    return { month: null, sky: 'Sunny' }
  }
}

const themes = [
  'winter', 'valentine', 'spring', 'easter', 'wisteria', 'summer',
  'lake', 'peach', 'autumn', 'halloween', 'thanksgiving', 'december',
] as const

export function theme(month: number) {
  return themes[month - 1] ?? 'spring'
}

export function background(month: number, portrait: boolean, baking: boolean) {
  if (baking) return 'oven'
  return theme(month)
}
export type Background = ReturnType<typeof background>
