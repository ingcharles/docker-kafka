/** Un paso de la saga tal como lo devuelve el orquestador (PasoSagaResponse). */
export interface PasoSaga {
  readonly stepName: string;
  readonly status: string;
  readonly createdAt: string;
}
