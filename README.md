# Sistema de Assistência Técnica

Aplicação React + Vite + TypeScript para cadastro de clientes e ordens de serviço de conserto de celulares.

## Banco de dados

Os dados são armazenados no IndexedDB do navegador, em banco persistente com as coleções `clientes` e `ordens_servico`. O arquivo `banco_dados/schema.sql` representa a estrutura das entidades.

## Como executar

1. Instale as dependências: `npm install`
2. Inicie o projeto: `npm run dev`
3. Abra o endereço mostrado pelo terminal.

## Recursos

- CRUD completo de clientes
- CRUD completo de ordens de serviço
- Proteção contra exclusão de cliente com ordens vinculadas
- Busca por nome do cliente ou aparelho
- Contador de ordens com status Pronta
- Ordenação por nome ou valor
- Validação de campos obrigatórios e valor negativo
