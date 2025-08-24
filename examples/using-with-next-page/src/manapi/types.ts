export interface IStorage {
  setItem(key: string, value: unknown): void;
  getItem(key: string): string | null;
  removeItem(key: string): void;
}

export type Primitive = string | number | boolean | null;

export interface ApiError<E = unknown> {
  success: false;
  data: null;
  status: number;
  error: E;
}

export interface ApiSuccess<Data> {
  success: true;
  data: Data;
  status: number;
  error: null;
}

export type ApiResponse<Data, Err = unknown> = ApiError<Err> | ApiSuccess<Data>;
