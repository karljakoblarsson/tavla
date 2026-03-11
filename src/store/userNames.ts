// Positive English adjectives
const ADJECTIVES = [
  'Happy',
  'Brave',
  'Calm',
  'Clever',
  'Eager',
  'Friendly',
  'Gentle',
  'Helpful',
  'Kind',
  'Lively',
  'Merry',
  'Noble',
  'Patient',
  'Quick',
  'Radiant',
  'Sincere',
  'Thoughtful',
  'Vibrant',
  'Wise',
  'Zealous',
] as const;

// English animals
const ANIMALS = [
  'Fox',
  'Badger',
  'Beaver',
  'Otter',
  'Hare',
  'Hedgehog',
  'Squirrel',
  'Marten',
  'Rabbit',
  'Raccoon',
  'Penguin',
  'Owl',
  'Eagle',
  'Falcon',
  'Wolf',
  'Bear',
  'Deer',
  'Swan',
  'Hawk',
  'Lynx',
] as const;

// Simple hash function to get consistent number from string
function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash);
}

// Generate a deterministic name from user ID
export function generateUserName(userId: string): string {
  const hash = hashString(userId);

  const adjectiveIndex = hash % ADJECTIVES.length;
  const animalIndex = Math.floor(hash / ADJECTIVES.length) % ANIMALS.length;

  const adjective = ADJECTIVES[adjectiveIndex];
  const animal = ANIMALS[animalIndex];

  return `${adjective} ${animal}`;
}
