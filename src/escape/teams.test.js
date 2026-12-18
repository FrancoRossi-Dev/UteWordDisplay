import { describe, it, expect } from 'vitest'
import { CONFIG } from './content.js'
import {
  teamCountOf,
  teamNumber,
  getTeams,
  cleanTeamName,
  canSetTeamCount,
  teamPresence,
  teamsWithoutRepresentative,
  gridColumns,
  sameTeamName,
  compactTeams,
  ownTeamId,
} from './teams.js'

describe('compactTeams (quitar equipos sin representante)', () => {
  const rep = (d) => ({ deviceId: d, online: true, currentIndex: 0 })

  it('renumera sin huecos y conserva el nombre que veía cada equipo', () => {
    const config = { teamCount: 4, teamNames: { team4: 'Los Tigres' } }
    const teams = { team1: rep('a'), team3: rep('c'), team4: rep('d'), team2: { online: false } }
    const r = compactTeams(config, teams)
    expect(r.teamCount).toBe(3)
    expect(r.moves).toEqual({ team1: 'team1', team3: 'team2', team4: 'team3' })
    expect(r.teams).toEqual({ team1: rep('a'), team2: rep('c'), team3: rep('d') })
    expect(r.teamNames).toEqual({ team2: 'Equipo 3', team3: 'Los Tigres' })
  })

  it('si los ausentes son los últimos, los números y nombres no cambian', () => {
    const r = compactTeams({ teamCount: 3 }, { team1: rep('a'), team2: rep('b') })
    expect(r.teamCount).toBe(2)
    expect(r.teamNames).toEqual({})
    expect(r.moves).toEqual({ team1: 'team1', team2: 'team2' })
  })

  it('no hace nada si todos tienen representante', () => {
    expect(compactTeams({ teamCount: 2 }, { team1: rep('a'), team2: rep('b') }).error).toMatch(/Todos/)
  })

  it('no baja del mínimo de equipos', () => {
    expect(compactTeams({ teamCount: 3 }, { team2: rep('b') }).error).toMatch(/al menos 2/)
    expect(compactTeams({ teamCount: 3 }, undefined).error).toMatch(/al menos 2/)
  })
})

describe('ownTeamId (el celular encuentra su equipo renumerado)', () => {
  const teams = { team1: { deviceId: 'a' }, team2: { deviceId: 'c' } }
  it('mantiene el equipo guardado si sigue siendo suyo', () => {
    expect(ownTeamId(teams, 'team1', 'a')).toBe('team1')
  })
  it('si el equipo guardado ya no es suyo, busca dónde quedó este celular', () => {
    expect(ownTeamId(teams, 'team3', 'c')).toBe('team2')
  })
  it('si no aparece en ningún equipo, deja el guardado (otro lo reemplazó o lo liberaron)', () => {
    expect(ownTeamId(teams, 'team1', 'z')).toBe('team1')
    expect(ownTeamId(undefined, 'team1', 'z')).toBe('team1')
  })
  it('sin equipo guardado o sin celular no busca nada', () => {
    expect(ownTeamId(teams, null, 'a')).toBe(null)
    expect(ownTeamId(teams, undefined, 'a')).toBe(null)
    expect(ownTeamId(teams, 'team1', null)).toBe('team1')
  })
})

describe('sameTeamName (tomar un equipo con el representante conectado)', () => {
  it('compara sin mayúsculas, tildes ni espacios de más', () => {
    expect(sameTeamName('equipo 1', 'Equipo 1')).toBe(true)
    expect(sameTeamName('  EQUIPO   1 ', 'Equipo 1')).toBe(true)
    expect(sameTeamName('los leones', 'Los Leónes')).toBe(true)
  })
  it('rechaza otro nombre, vacío o nulo', () => {
    expect(sameTeamName('Equipo 2', 'Equipo 1')).toBe(false)
    expect(sameTeamName('Equipo', 'Equipo 1')).toBe(false)
    expect(sameTeamName('', '')).toBe(false)
    expect(sameTeamName('   ', 'Equipo 1')).toBe(false)
    expect(sameTeamName(null, 'Equipo 1')).toBe(false)
    expect(sameTeamName('Equipo 1', undefined)).toBe(false)
  })
})

const { min, max, maxNameLength } = CONFIG.teams

describe('getTeams', () => {
  it('una partida nueva tiene 3 equipos, del "Equipo 1" al "Equipo 3" (HU-13 CA1)', () => {
    expect(getTeams({ teamCount: CONFIG.teams.default })).toEqual([
      { id: 'team1', number: 1, name: 'Equipo 1' },
      { id: 'team2', number: 2, name: 'Equipo 2' },
      { id: 'team3', number: 3, name: 'Equipo 3' },
    ])
  })

  it('usa los nombres propios y vuelve a "Equipo N" si el nombre está vacío', () => {
    const teams = getTeams({ teamCount: 4, teamNames: { team2: '  Los Escuchas ', team3: '   ', team9: 'X' } })
    expect(teams.map((t) => t.name)).toEqual(['Equipo 1', 'Los Escuchas', 'Equipo 3', 'Equipo 4'])
  })

  it('sin configuración o con una cantidad inválida usa la de por defecto', () => {
    expect(getTeams(undefined)).toHaveLength(CONFIG.teams.default)
    expect(getTeams({ teamCount: 99 })).toHaveLength(CONFIG.teams.default)
    expect(getTeams({ teamCount: 2.5 })).toHaveLength(CONFIG.teams.default)
    expect(teamCountOf({ teamCount: max })).toBe(max)
    expect(teamCountOf({ teamCount: min })).toBe(min)
  })
})

describe('teamNumber y cleanTeamName', () => {
  it('teamNumber saca el número del id', () => {
    expect(teamNumber('team5')).toBe(5)
  })

  it('cleanTeamName recorta espacios y el largo; vacío → null', () => {
    expect(cleanTeamName('  Los Escuchas  ')).toBe('Los Escuchas')
    expect(cleanTeamName('x'.repeat(maxNameLength + 10))).toHaveLength(maxNameLength)
    expect(cleanTeamName('   ')).toBeNull()
    expect(cleanTeamName(undefined)).toBeNull()
  })
})

describe('canSetTeamCount (bajar equipos)', () => {
  const teams = {
    team1: { deviceId: 'a', online: true },
    team3: { deviceId: 'c', online: false },
    team5: { deviceId: 'e', online: true },
    team6: { online: false }, // nodo sin representante (lo dejó un onDisconnect)
  }

  it('subir o mantener siempre se puede', () => {
    expect(canSetTeamCount(6, teams)).toEqual({ ok: true })
    expect(canSetTeamCount(5, teams)).toEqual({ ok: true })
  })

  it('no se puede quitar un equipo con representante (HU-13 CA3), con el mensaje de la spec', () => {
    expect(canSetTeamCount(4, teams)).toEqual({
      ok: false,
      error: 'El Equipo 5 ya tiene un representante conectado. Desconectalo antes de quitar el equipo.',
    })
  })

  it('avisa por el primero que quedaría afuera, aunque su celular esté cerrado', () => {
    expect(canSetTeamCount(2, teams).error).toMatch(/^El Equipo 3 /)
  })

  it('con nombre propio lo nombra entre comillas', () => {
    expect(canSetTeamCount(4, teams, { teamNames: { team5: 'Los Escuchas' } }).error).toMatch(
      /^El equipo «Los Escuchas» \(equipo 5\) ya tiene/,
    )
  })

  it('un equipo sin deviceId no bloquea', () => {
    expect(canSetTeamCount(5, { team6: { online: false } })).toEqual({ ok: true })
    expect(canSetTeamCount(2, undefined)).toEqual({ ok: true })
  })

  it('fuera de rango o no entero → error', () => {
    expect(canSetTeamCount(min - 1, {}).error).toBe(`La cantidad de equipos va de ${min} a ${max}.`)
    expect(canSetTeamCount(max + 1, {}).ok).toBe(false)
    expect(canSetTeamCount(3.5, {}).ok).toBe(false)
  })
})

describe('presencia', () => {
  it('teamPresence: sin representante / conectado / desconectado', () => {
    expect(teamPresence(undefined)).toBe('sin-representante')
    expect(teamPresence({ online: false })).toBe('sin-representante')
    expect(teamPresence({ deviceId: 'a', online: true })).toBe('conectado')
    expect(teamPresence({ deviceId: 'a', online: false })).toBe('desconectado')
    expect(teamPresence({ deviceId: 'a' })).toBe('desconectado')
  })

  it('teamsWithoutRepresentative cuenta solo los equipos configurados sin celular conectado', () => {
    const teams = { team1: { deviceId: 'a', online: true }, team2: { deviceId: 'b', online: false }, team5: { deviceId: 'x', online: true } }
    expect(teamsWithoutRepresentative({ teamCount: 3 }, teams).map((t) => t.id)).toEqual(['team2', 'team3'])
  })
})

describe('gridColumns (grilla de la presentación)', () => {
  it('2 → 2, 3 → 3, 4 → 2×2, 5 y 6 → 3×2', () => {
    expect([2, 3, 4, 5, 6].map(gridColumns)).toEqual([2, 3, 2, 3, 3])
  })
})
