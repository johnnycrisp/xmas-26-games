// The games on the home page, one coin each
export type GameLink = { to: string; name: string; picture: string; label: string }

export const GAMES: GameLink[] = [
  { to: '/rory', name: 'Rory', picture: '🏂', label: "Play Rory's game: Marmotte Mountain" },
  { to: '/edie', name: 'Edie', picture: '🐔', label: "Play Edie's game: Chicken Catcher" },
  { to: '/lyra', name: 'Lyra', picture: '🦌', label: "Play Lyra's game: A Winter Forest Walk" },
]
