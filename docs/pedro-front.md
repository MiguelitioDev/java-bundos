# Pedro: Front-end

Pasta: `frontend/`. Branches: `front/...`. Dados: [contrato da API](contrato-api.md). Referência de telas: [estrutura da demo](estrutura-da-demo.md).

## Feito

- [x] Projeto Vite, React (JavaScript) e Tailwind
- [x] Início, mapa, linhas e horários, favoritos, cadastro e login, sobre, privacidade
- [x] Chamar o carrinho, painel do motorista e avaliação
- [x] Localização opcional e parada mais próxima
- [x] Modo demonstração e cliente da API (`VITE_API_URL`)
- [x] Compilação e testes dos serviços (`npm run build`, `npm test`)
- [x] Revisão das 13 telas em celular (390 px), tablet (820 px) e computador (1440 px): sem rolagem lateral nem erros no console
- [x] Fluxo completo testado no modo demonstração: cadastro, favoritar, chamar o carrinho, painel do motorista e avaliação
- [x] Acessibilidade conferida com axe-core em todas as telas (nenhum problema encontrado) e navegação por teclado
- [x] Cliente da API tolerante à API atual: linha sem `horarios`, campos em snake_case e filtro `?modulo=` ignorado não quebram mais as telas

## Falta

- [x] Hospedado na Vercel: https://java-bundos.vercel.app (enviar ao Ricardo para o `FRONT_URL` do CORS)
- [ ] Ligar à API publicada e testar o fluxo completo

## Integração com a API

Todas as rotas do [contrato](contrato-api.md) já existem no back: favoritos, chamados do carrinho, painel do motorista, avaliações e horários das linhas. Falta testar o fluxo completo com o Supabase do projeto e a API publicada.
