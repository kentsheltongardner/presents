export function pick<T>(items: readonly T[]): T {
    const item = items[Math.floor(Math.random() * items.length)]
    if (item === undefined) throw new Error('empty pick')
    return item
}

export function shuffle<T>(items: T[]): T[] {
    for (let i = items.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        const a = items[i]
        const b = items[j]
        if (a === undefined || b === undefined) continue
        items[i] = b
        items[j] = a
    }
    return items
}
