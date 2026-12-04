import { criarServicoDemonstracao } from "./demonstracao";
import { criarServicoHttp } from "./http";

const urlApi = (import.meta.env.VITE_API_URL ?? "").trim().replace(/\/$/, "");

console.log("VITE_API_URL:", import.meta.env.VITE_API_URL);
console.log("URL processada:", urlApi);
console.log("Modo demonstração:", !urlApi);

export const servico = urlApi
  ? criarServicoHttp(urlApi)
  : criarServicoDemonstracao(window.localStorage);

export { ErroApi } from "./servico";
