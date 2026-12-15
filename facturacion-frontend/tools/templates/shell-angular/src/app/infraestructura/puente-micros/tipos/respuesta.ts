export type Respuesta<T> = CustomEvent<{ respond?: (valor: T) => void }>;
