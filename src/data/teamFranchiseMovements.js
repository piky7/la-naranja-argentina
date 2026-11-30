/**
 * Transferencias y cesiones de plazas/franquicias documentadas.
 * No son títulos ni descensos deportivos y nunca modifican esos contadores.
 * Solo se registran operaciones concretadas y documentadas.
 */
export const teamFranchiseMovements = {
  atenas: {
    purchases: [
      { season: "2026/27", category: "Liga Nacional", from: "Obras Basket", detail: "Adquirió la plaza tras descender deportivamente en 2025/26; la operación le permitió continuar en primera división." },
    ],
  },
  ferro: {
    purchases: [
      { season: "2015/16", category: "Liga Nacional", from: "Ciclista Juninense", detail: "Compró la plaza para regresar a la máxima categoría después de 11 temporadas; el acuerdo se concretó en julio de 2015." },
    ],
    sales: [
      { season: "2006", category: "TNA", to: "Olímpico de La Banda", detail: "Vendió su plaza luego de dos temporadas en el TNA, por dificultades económicas." },
    ],
  },
  "la-union": {
    purchases: [
      { season: "2004/05", category: "TNA", from: "La Unión de Colón", detail: "La plaza fue transferida a Estudiantes de Formosa; la operación dio origen al proyecto de La Unión de Formosa." },
    ],
  },
  lanus: {
    sales: [
      { season: "2016/17", category: "Liga Nacional", to: "Plaza ofrecida a la AdC", detail: "Confirmó la venta y dejó la máxima categoría tras ocho temporadas. La AdC oficializó la plaza a disposición; no se consigna comprador porque las fuentes consultadas no identifican una transferencia directa." },
    ],
  },
  olimpico: {
    purchases: [
      { season: "2006/07", category: "TNA", from: "Ferro Carril Oeste", detail: "Adquirió la plaza del TNA que Ferro debió vender por dificultades económicas." },
    ],
  },
  regatas: {
    purchases: [
      { season: "2000/01", category: "TNA", from: "AdC (plaza vacante de Newell’s Old Boys)", detail: "Adquirió una plaza vacante del TNA por medio de una operación con la AdC." },
    ],
  },
  "san-lorenzo": {
    purchases: [
      { season: "2015/16", category: "Liga Nacional", from: "Sportivo 9 de Julio (Río Tercero)", detail: "Accedió a la plaza mediante una operación de alianza/transferencia con el club que había logrado el ascenso deportivo." },
    ],
  },
};
