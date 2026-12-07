import type { Look } from '../assets/procedural/rig/Sheet';

/**
 * Aspecto visual de cada personaje (identidad propia del juego).
 * La clave es el nombre de la hoja de sprites generada.
 */
export const LOOKS: Record<string, { spec: Look; scale?: number }> = {
  // ---------- Clases jugables ----------
  warrior: {
    spec: {
      rig: 'humanoid',
      look: { body: 'armored', skin: '#d0a080', primary: '#7a141a', secondary: '#c9a25a', metal: '#9a9cab', helm: 'greathelm', weapon: 'sword', offhand: 'shield', cape: '#5e0e12' },
    },
  },
  sorcerer: {
    spec: {
      rig: 'humanoid',
      look: { body: 'robed', skin: '#d9b08c', primary: '#26305e', secondary: '#c9a25a', metal: '#b0b4c0', helm: 'hood', weapon: 'staff', offhand: 'none', aura: '#7fb6ff', eyes: '#9fd4ff' },
    },
  },
  hunter: {
    spec: {
      rig: 'humanoid',
      look: { body: 'leather', skin: '#c99a76', primary: '#3e4a2a', secondary: '#6a4a2a', metal: '#b8bcc8', helm: 'cowl', weapon: 'bow', offhand: 'none', cape: '#2a3320', eyes: '#d8ff9a' },
    },
  },

  // ---------- Enemigos ----------
  skeleton: {
    spec: { rig: 'humanoid', look: { body: 'skeleton', skin: '#d6ccb4', primary: '#4a3a2a', secondary: '#5a4030', metal: '#9a7050', helm: 'none', weapon: 'sword', offhand: 'none', eyes: '#ff4a2a' } },
  },
  skeleton_archer: {
    spec: { rig: 'humanoid', look: { body: 'skeleton', skin: '#d6ccb4', primary: '#2e3a4a', secondary: '#5a4030', metal: '#9a9a9a', helm: 'none', weapon: 'bow', offhand: 'none', eyes: '#7fd0ff' } },
  },
  zombie: {
    spec: { rig: 'humanoid', look: { body: 'zombie', skin: '#7d8f6a', primary: '#4a4038', secondary: '#3a3028', metal: '#666', helm: 'none', weapon: 'claws', offhand: 'none', eyes: '#e0ff70', hunch: 0.28, bulk: 1.1 } },
  },
  ghoul: {
    spec: { rig: 'humanoid', look: { body: 'zombie', skin: '#8e8e9e', primary: '#2a2a34', secondary: '#3a3028', metal: '#666', helm: 'none', weapon: 'claws', offhand: 'none', eyes: '#b070ff', hunch: 0.35, bulk: 0.95 } },
  },
  imp: {
    spec: { rig: 'humanoid', look: { body: 'demon', skin: '#9a2a1a', primary: '#2a0a08', secondary: '#401010', metal: '#333', helm: 'none', weapon: 'claws', offhand: 'none', eyes: '#ffd040', horns: true, bulk: 0.85 } },
  },
  cultist: {
    spec: { rig: 'humanoid', look: { body: 'cultist', skin: '#b08070', primary: '#3a0a1a', secondary: '#9a7a30', metal: '#888', helm: 'hood', weapon: 'staff', offhand: 'none', aura: '#c040ff', eyes: '#ff3a3a' } },
  },
  ash_demon: {
    spec: { rig: 'humanoid', look: { body: 'demon', skin: '#4a1610', primary: '#1a0606', secondary: '#ff7a2a', metal: '#2a2a2a', helm: 'none', weapon: 'staff', offhand: 'none', aura: '#ff7a2a', eyes: '#ffb030', horns: true, wings: true } },
  },
  brute_demon: {
    spec: { rig: 'humanoid', look: { body: 'demon', skin: '#6a1e14', primary: '#200808', secondary: '#401010', metal: '#3a3a3a', helm: 'none', weapon: 'axe', offhand: 'none', eyes: '#ffd040', horns: true, bulk: 1.35 } },
  },
  death_knight: {
    spec: { rig: 'humanoid', look: { body: 'armored', skin: '#888', primary: '#1a1a22', secondary: '#5a6a8a', metal: '#4a4a56', helm: 'horned', weapon: 'greatsword', offhand: 'none', cape: '#14141c', eyes: '#7fd0ff' } },
  },
  wolf: { spec: { rig: 'beast', look: { kind: 'wolf', fur: '#4a4440', belly: '#7a7068', eyes: '#ffcc33', accent: '#ddd' } } },
  spider: { spec: { rig: 'beast', look: { kind: 'spider', fur: '#2a2228', belly: '#4a2a3a', eyes: '#ff3030', accent: '#b02a2a' } } },
  boar: { spec: { rig: 'beast', look: { kind: 'boar', fur: '#5a3a2a', belly: '#7a5a40', eyes: '#ff6a30', accent: '#efe2c8' } } },
  hellhound: { spec: { rig: 'beast', look: { kind: 'hound', fur: '#2a1410', belly: '#4a2418', eyes: '#ffd040', accent: '#ff6a20' } } },

  looter: {
    spec: { rig: 'humanoid', look: { body: 'leather', skin: '#c09070', primary: '#5a4a20', secondary: '#d4a640', metal: '#ccc', helm: 'hood', weapon: 'dagger', offhand: 'dagger', eyes: '#ffd040', bulk: 0.9 } },
  },

  // ---------- Personajes del campamento ----------
  maelis: {
    spec: { rig: 'humanoid', look: { body: 'robed', skin: '#c8a890', primary: '#3a2a4a', secondary: '#a08a60', metal: '#999', helm: 'hood', weapon: 'staff', offhand: 'none', aura: '#c0a0ff', hunch: 0.15 } },
  },
  brann: {
    spec: { rig: 'humanoid', look: { body: 'armored', skin: '#b08060', primary: '#4a3020', secondary: '#806040', metal: '#8a8a90', helm: 'none', weapon: 'mace', offhand: 'none', bulk: 1.25 } },
  },
  oswin: {
    spec: { rig: 'humanoid', look: { body: 'leather', skin: '#d0a888', primary: '#2a4a5a', secondary: '#c9a25a', metal: '#aaa', helm: 'cowl', weapon: 'none', offhand: 'none' } },
  },

  // ---------- Jefes ----------
  boss_morvhal: { spec: { rig: 'beast', look: { kind: 'stag', fur: '#3a3a2a', belly: '#5a5440', eyes: '#9aff6a', accent: '#d8ceb6' } }, scale: 2.1 },
  boss_velkhar: {
    spec: { rig: 'humanoid', look: { body: 'skeleton', skin: '#d6ccb4', primary: '#2a1a3a', secondary: '#c9a25a', metal: '#7a6a8a', helm: 'crown', weapon: 'greatsword', offhand: 'none', eyes: '#c070ff', cape: '#2a1438' } },
    scale: 1.9,
  },
  boss_ysmera: {
    spec: { rig: 'humanoid', look: { body: 'cultist', skin: '#c0a090', primary: '#4a0a2a', secondary: '#d4a640', metal: '#aaa', helm: 'crown', weapon: 'staff', offhand: 'orb', aura: '#d050ff', eyes: '#ff70d0' } },
    scale: 1.7,
  },
  boss_gorrath: {
    spec: { rig: 'humanoid', look: { body: 'demon', skin: '#3a1410', primary: '#120404', secondary: '#ff7a2a', metal: '#2a2a2a', helm: 'none', weapon: 'mace', offhand: 'none', eyes: '#ffb030', horns: true, wings: true, bulk: 1.5 } },
    scale: 2.2,
  },
  boss_aldren: {
    spec: { rig: 'humanoid', look: { body: 'armored', skin: '#999', primary: '#2a0a30', secondary: '#d4a640', metal: '#5a5a66', helm: 'crown', weapon: 'greatsword', offhand: 'none', cape: '#2a0a30', eyes: '#7fd0ff' } },
    scale: 2,
  },
};
