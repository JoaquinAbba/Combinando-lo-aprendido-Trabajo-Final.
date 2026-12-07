/**
 * Compone funciones de izquierda a derecha (pipe).
 * Ejemplo de Función de Orden Superior.
 */
export const pipe =
  <T>(...fns: Array<(arg: T) => T>) =>
  (valorInicial: T): T =>
    fns.reduce((acumulado, fn) => fn(acumulado), valorInicial);