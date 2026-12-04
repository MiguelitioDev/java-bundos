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

- [ ] Hospedar (sugestão: Vercel, com a pasta raiz `frontend`) e enviar a URL ao Ricardo para o CORS
- [ ] Ligar à API publicada e testar o fluxo completo

## Testado contra a API atual (back/backend-mvp)

Com um servidor que imita as respostas do back de hoje, mapa, linhas, detalhe da linha, login e painel do motorista funcionam. Ainda falta no back (Ricardo), e o front mostra "Esta função ainda não está disponível no servidor":

- `GET/POST/DELETE /favoritos`
- `GET/POST /corridas`, `PATCH /corridas/:id` e `GET /motorista/corridas`
- `POST /avaliacoes`
- `horarios` em `GET /linhas/:id` (sem eles o quadro de horários fica vazio)
- `proximaParada` e `etaMin` em `GET /veiculos` (hoje vêm sempre `null`)
