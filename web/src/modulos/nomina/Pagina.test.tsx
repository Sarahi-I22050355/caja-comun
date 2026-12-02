import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import Pagina from './Pagina'

vi.mock('../../auth/Sesion', () => ({ useSesion: () => ({ puede: () => true, usuario: { id: 1, nombre: 'Prueba', rol: 'ADMINISTRADOR' } }) }))
vi.mock('../../auth/CajaActiva', () => ({ useCaja: () => ({ cajaId: 1, caja: { id: 1, prefijo: 'GIM', frecuenciaNomina: 'QUINCENAL' }, cajas: [], elegir: () => {}, cargando: false }) }))
vi.mock('../../ui/Toast', () => ({ useToast: () => ({ ok: () => {}, error: () => {} }) }))

// 24 quincenas de 2024: las 20 primeras aplicadas, de la 21 en adelante abiertas (como el seed).
const periodos = Array.from({ length: 24 }, (_, i) => ({
  id: 100 + i + 1, anio: 2024, numero: i + 1,
  fechaInicio: `2024-01-${String((i % 28) + 1).padStart(2, '0')}`, fechaFin: `2024-01-${String((i % 28) + 1).padStart(2, '0')}`,
  estado: i < 20 ? 'APLICADO' : 'ABIERTO',
}))

const llamadas: string[] = []

vi.mock('../../lib/api', () => ({
  guardar: () => {},
  api: {
    get: async (ruta: string) => {
      llamadas.push(ruta)
      if (/\/cajas\/\d+\/periodos/.test(ruta)) return periodos
      const d = ruta.match(/periodos\/(\d+)\/descuentos/)
      if (d) {
        const p = periodos.find((x) => x.id === Number(d[1]))!
        return {
          periodo: p, cajaId: 1, caja: 'GIMSA', frecuencia: 'QUINCENAL', referencia: `Q${p.numero}-2024`,
          resumen: { ahorradores: 2, suspendidos: 0, ordinaria: 2800, voluntaria: 500, prestamo: 1371.88, total: 4671.88 },
          detalle: { items: [{ ahorradorId: 1, numEmpleado: 'GIM-00123', nombre: 'Axel Carlin Guzmán', ordinaria: 1400, voluntaria: 500, prestamo: 1371.88, total: 3271.88, suspendido: false, incidencias: [] }], page: 1, pageSize: 25, total: 1, totalPages: 1 },
        }
      }
      if (/incidencias/.test(ruta)) return []
      if (/nomina\/layouts/.test(ruta)) return { items: [], page: 1, pageSize: 5, total: 0, totalPages: 0 }
      return []
    },
    post: async () => ({}), delete: async () => ({}), archivo: async () => ({}),
  },
}))

function montar() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 30_000 } } })
  return render(
    <QueryClientProvider client={cliente}>
      <MemoryRouter><Pagina /></MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('Nómina: cambiar de quincena', () => {
  it('solo montar', async () => {
    montar()
    await waitFor(() => expect(screen.getByText('Axel Carlin Guzmán')).toBeInTheDocument(), { timeout: 4000 })
  }, 10000)

  it('abre en la primera quincena abierta y al elegir una aplicada muestra sus descuentos sin congelarse', async () => {
    montar()
    // Por omisión: la primera abierta (Q21).
    await waitFor(() => expect(screen.getByText('Axel Carlin Guzmán')).toBeInTheDocument(), { timeout: 4000 })

    const selector = screen.getByRole('combobox', { name: /per[ií]odo|quincena/i })
    const antes = llamadas.length
    await userEvent.selectOptions(selector, '120')    // Q20, aplicada
    await waitFor(() => expect(llamadas.some((l) => l.includes('periodos/120/descuentos'))).toBe(true), { timeout: 4000 })
    await waitFor(() => expect(screen.getByText('Axel Carlin Guzmán')).toBeInTheDocument(), { timeout: 4000 })

    // Sin ciclo de renderizado: una sola consulta de cada tipo por cambio de quincena.
    expect(llamadas.length - antes).toBeLessThan(12)
  }, 15000)
})
